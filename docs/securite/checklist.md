# Checklist de securite - QuizLive (Module 4)

- [x] Hachage des mots de passe avec bcrypt (cost 12) et exclusion de motDePasseHash en JSON (server/models/Professeur.js, server/routes/auth.js).
- [x] Authentification par session express-session (inscription, connexion, deconnexion, moi).
- [x] Protection anti-brute-force via express-rate-limit (5 tentatives / 15 min sur /api/auth/connexion).
- [x] Regeneration de session (req.session.regenerate) apres connexion.
- [x] Cookie de session strict (quizlive.sid, httpOnly, sameSite: lax, secure en production).
- [x] En-tetes HTTP securises via helmet et CORS avec credentials: true (server/index.js).
- [x] Middleware de protection verifierProfesseur (server/middleware/auth.js).
- [x] Generation de code session unique a 6 chiffres (genererCode) dans server/utils/securiteSession.js.
- [x] Validation des pseudonymes (verifierPseudo) et blocage des appareils exclus (verifierAppareilExclu).
- [ ] Verification manuelle des reponses API (401, 409, 429) et captures d ecran de preuve.
