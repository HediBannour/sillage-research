# Sécurité

[English](SECURITY.en.md)

## Signaler une faille

Onglet **Security** de ce dépôt, puis « Report a vulnerability ». Le message reste privé, entre vous et les mainteneurs. Ne décrivez pas la faille dans une discussion publique avant qu'elle soit corrigée.

Dites ce qui est touché, comment le refaire, et ce que quelqu'un pourrait en faire. Une idée de correction est la bienvenue, jamais obligatoire. Français ou anglais.

## Ce qui est concerné

| Partie | Ce qui nous intéresse d'abord |
|---|---|
| `packages/ui`, `packages/saas-kits` | Un texte venu d'un modèle ou d'une personne qui s'exécute, un lien qui mène où il ne devrait pas |
| `apps/showcase` | Le site publié et les en-têtes qui le protègent |
| `packages/telemetry` | Le compteur : une adresse conservée, une limite contournée, une personne reconnue |
| `packages/mcp` | Un fichier lu hors du catalogue, une réponse qui ferait agir l'agent |
| `skills/` | Un script ou une consigne qui ferait plus que ce que sa fiche annonce |
| `registry/` | Un fichier installé chez quelqu'un qui n'est pas celui du dépôt |

## Versions suivies

Seule la branche `main` reçoit des corrections.

**Une pièce copiée ne se met pas à jour toute seule.** Quand une correction de sécurité touche une pièce, [CHANGELOG.md](CHANGELOG.md) la nomme sous « Sécurité » : reprenez-la, par « Copy Code » ou par la commande shadcn avec `--overwrite`.
