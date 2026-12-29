# QuizLive

Application de quiz interactif en temps réel (client et serveur Node.js / Socket.IO).

## Sécurité des sessions (Module 4)

La branche `module-securite` intègre les contrôles **C2–C8** côté serveur (`server/utils/securiteSession.js`), la validation stricte de `SESSION_SECRET` en production (`server/index.js`), la normalisation UTF-8 sans BOM via `.gitattributes` et le dossier de preuves complet :

- [Rapport de clôture du Module 4](docs/securite/RAPPORT-MODULE-4.md)
- [Checklist de sécurité (10/10)](docs/securite/checklist.md)
- [Dossier de preuves](docs/securite/preuves/)

## Structure du dépôt

- `client/` — Interface utilisateur
- `server/` — API, gestion de session et événements Socket.IO
- `docs/securite/` — Rapport, checklist et preuves de validation
