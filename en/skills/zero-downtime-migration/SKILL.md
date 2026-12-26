---
name: zero-downtime-migration
description: Splits a PostgreSQL schema change into steps that can be deployed without downtime (add, write twice, backfill, switch, stop writing, remove) and spots the dangerous locks in the SQL. Use before running a migration on a live database, to rename, retype, constrain, index or drop a column, or when a migration has blocked production. Do not use for an empty database, a local prototype or a change of database engine.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-e1da97052b1c"
---

# Migration without downtime

Two things break production: a **lock** that makes every query wait, and a **version of the code** that does not know the schema of the moment. During a deployment, the old code and the new run together. Each step must therefore suit both.

## When to use it

- A migration to review or write for a table that is read or written continuously.
- Renaming, changing a type, making a column required, adding a foreign key, an index, dropping something.
- “The migration froze the site.”

## When not to use it

- Empty database, table created in the same migration, project without users: a single step is enough, say so.
- Announced and accepted downtime: simpler and often safer. Suggest it if it costs less than five deployments.

## Procedure

### 1. Survey the ground

PostgreSQL version, size of the table, writes per second, replicas, longest acceptable lock, means of going back. Without the size or the version, write the plan for the cautious case and **mark the assumption**.

### 2. Analyze the SQL

```bash
node scripts/lint-migration.mjs migrations/0042.sql
```

The script recognizes the common dangerous forms. It knows neither the size of the tables nor the version: sort its findings, do not copy them out.

### 3. Translate each operation

| Wanted | Risk | Safe form |
|---|---|---|
| Rename a column | The old code fails at once | New column, double writing, switch, removal |
| Change a type | Rewrite under an exclusive lock | As for a rename. Exceptions: enlarged `varchar(n)`, `varchar` to `text` |
| Make required | Full scan under a lock | `CHECK (c IS NOT NULL) NOT VALID`, `VALIDATE`, `SET NOT NULL`, remove the `CHECK`. Since PostgreSQL 12, the validated `CHECK` avoids the second scan |
| Foreign key | Scan, and a lock on **both** tables | `NOT VALID`, then `VALIDATE CONSTRAINT` separately |
| Index | Writes blocked | `CREATE INDEX CONCURRENTLY`, outside a transaction |
| Volatile default (`gen_random_uuid()`) | Full rewrite | Empty column, default afterward, filling in batches |
| Drop a column | The old code still reads or writes it | Stop reading **and writing** it one deployment earlier |

A **constant** default no longer rewrites the table since PostgreSQL 11: do not weigh the plan down for it.

### 4. Split into steps

A step begins when the previous one is everywhere. For each: the SQL, the state of the code before and after, the condition for moving on to the next, the way back.

1. **Add**: optional column. The old code ignores it.
2. **Write to both**: the code writes both and reads the old one.
3. **Fill** in batches of 1,000 to 10,000, in key order, one transaction per batch, with a pause. Touch only the empty rows, so that you can resume and do not overwrite a recent write.
4. **Check**: a query counts the differences. Move on only at zero, twice, one day apart.
5. **Switch reading**, reversible with a setting. Keep writing to both.
6. **Stop writing the old one**, after a full business cycle (payroll, monthly closing). If it is `NOT NULL`, lift that constraint first: otherwise every inserted row fails. From here on, going back to the old code requires filling it again.
7. **Remove** the column, when no version in service names it anymore. This is the point of no return.

The order 2 then 3 is not negotiable: filling before writing to both leaves a gap. Nor is skipping 6: the code in place would write to a column that is gone.

### 5. Bound the locks

```sql
SET lock_timeout = '2s';
```

At the top of every change of structure. Even an instant operation waits behind a long read, and **everyone waits behind it**. Better to fail and try again than to form a queue.

### 6. Deliver

A table of the steps, the SQL of each, the query for the differences, the point of no return in plain words, and what could not be checked. Try it on a copy of real size first.

## Examples

### Good: renaming `client` to `account_id`

> 7 steps. Point of no return: 7, removal of `client`. From 6 on, going back requires filling `client` again.
> Condition for moving from 4 to 5: `SELECT count(*) FROM orders WHERE account_id IS DISTINCT FROM client` returns 0 on Monday and on Tuesday.
> Assumption: PostgreSQL 15, 40 million rows, estimated and not checked.

The condition is a query, not an impression. The point of no return is named.

### Good: simplifying

> Request: a five-step plan to add `is_archived boolean NOT NULL DEFAULT false`. PostgreSQL 14, constant value: the table is not rewritten. **One step**, with `lock_timeout`.

The method also serves to remove steps.

### Counterexample: the migration that passes in test

> ```sql
> BEGIN;
> ALTER TABLE orders RENAME COLUMN client TO account_id;
> ALTER TABLE orders ALTER COLUMN account_id SET NOT NULL;
> CREATE INDEX ON orders (account_id);
> COMMIT;
> ```
> “To be run preferably at night.”

All three locks are held until the `COMMIT`. The old code fails from the first line. Night reduces the number of victims, not the length of the block.

## Limits and failure modes

- Written for PostgreSQL. MySQL and SQL Server have other locks; the steps remain valid, not the table.
- An interrupted `CREATE INDEX CONCURRENTLY` leaves an invalid index: look for it in `pg_index` (`indisvalid = false`) and drop it before trying again.
- Double writing in the code misses what goes around it: scripts, nightly jobs, another service. List them, or use a trigger.
- Filling too fast saturates the replicas. Watch their lag and slow down.
