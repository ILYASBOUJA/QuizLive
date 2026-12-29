
# Checklist de sécurité — QuizLive (Module 4)



[x] 1. Les mots de passe des professeurs sont chiffrés avec bcrypt et jamais renvoyés par l'API. (`preuves/01-bcrypt-no-hash.txt`)
[x] 2. Les tentatives de connexion et les essais de code de session sont limités. (`preuves/02-05-session-controls.txt`)
[x] 3. Un code de session terminée ne permet plus de rejoindre. (`preuves/02-05-session-controls.txt`)
[x] 4. Aucune donnée personnelle n'est demandée aux élèves. (`preuves/04-no-pii-eleves.md`)
[x] 5. Les pseudonymes interdits ou trop longs sont refusés par le serveur. (`preuves/02-05-session-controls.txt`)
[ ] 6. La bonne réponse n'est jamais présente dans les données reçues par un téléphone avant la fin de la question. (`preuves/06-socket-no-answer-before-end.png`)
[ ] 7. Les points sont calculés uniquement par le serveur. (`preuves/07-server-scoring.txt`)
[ ] 8. Seul le professeur de la session peut la démarrer, la faire avancer, la verrouiller ou exclure un joueur. (`preuves/08-owner-only-controls.txt`)
[x] 9. Aucun secret ne figure dans le code ou sur GitHub. (`preuves/09-no-secrets.txt`)
[x] 10. Les dépendances ont été vérifiées avec npm audit, sans faille critique restante. (`preuves/10-npm-audit-server.txt`, `preuves/10-npm-audit-client.txt`)
