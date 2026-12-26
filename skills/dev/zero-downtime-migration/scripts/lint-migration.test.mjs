import assert from "node:assert/strict";
import { test } from "node:test";
import { lint, statements } from "./lint-migration.mjs";

const ids = (sql) => lint(`SET lock_timeout='2s';${sql}`).map((f) => f.id);

test("découpe malgré chaînes, blocs $$ et commentaires", () => {
  const s = statements("-- a;b\nSELECT ';';\nDO $x$ BEGIN; END; $x$;\n/* ; */ SELECT 2");
  assert.deepEqual(s.map((x) => x.line), [2, 3, 4]);
});
test("le contre-exemple du SKILL.md est refusé", () => {
  assert.deepEqual(
    lint("BEGIN;\nALTER TABLE orders RENAME COLUMN client TO account_id;\nALTER TABLE orders ALTER COLUMN account_id SET NOT NULL;\nCREATE INDEX ON orders (account_id);\nCOMMIT;").map((f) => f.id).sort(),
    ["blocking-index", "no-lock-timeout", "not-null", "rename"],
  );
});
test("les formes sûres passent", () => {
  assert.deepEqual(ids("ALTER TABLE t ADD COLUMN archived boolean NOT NULL DEFAULT false;"), []);
  assert.deepEqual(ids("CREATE INDEX CONCURRENTLY i ON t (a);"), []);
  assert.deepEqual(ids("ALTER TABLE t ADD CONSTRAINT f FOREIGN KEY (a) REFERENCES u (id) NOT VALID;"), []);
  assert.deepEqual(ids("ALTER TABLE t VALIDATE CONSTRAINT f;"), []);
  assert.deepEqual(ids("ALTER TABLE t ADD CONSTRAINT k PRIMARY KEY USING INDEX i;"), []);
  assert.deepEqual(ids("ALTER TABLE t RENAME CONSTRAINT a TO b;"), []);
});
test("les formes dangereuses sont vues", () => {
  assert.deepEqual(ids("ALTER TABLE t ADD COLUMN k uuid DEFAULT gen_random_uuid();"), ["volatile-default"]);
  assert.deepEqual(ids("ALTER TABLE t ADD COLUMN k int NOT NULL;"), ["not-null-without-default"]);
  assert.deepEqual(ids("ALTER TABLE t ALTER COLUMN a TYPE bigint;"), ["type-change"]);
  assert.deepEqual(ids("ALTER TABLE t ADD FOREIGN KEY (a) REFERENCES u (id);"), ["validated-constraint"]);
  assert.deepEqual(ids("UPDATE t SET a = 1;"), ["mass-update"]);
  assert.deepEqual(ids("BEGIN; CREATE INDEX CONCURRENTLY i ON t (a); COMMIT;"), ["concurrently-in-transaction"]);
});
test("une table créée dans la même migration est vide", () => {
  assert.deepEqual(ids("CREATE TABLE t (id int); CREATE INDEX ON t (id); ALTER TABLE t ADD CHECK (id > 0);"), []);
});
