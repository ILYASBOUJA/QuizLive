const { io } = require('socket.io-client');

const URL = process.env.QUIZLIVE_URL || 'http://localhost:3000';
const CODE_SESSION = process.env.SESSION_CODE || 'TEST01';
const NB_JOUEURS = 50;

async function lancerSimulation() {
  const clients = [];
  let fuitesBonneReponse = 0;
  let connectes = 0;

  for (let i = 1; i <= NB_JOUEURS; i++) {
    const pseudo = `Joueur_${String(i).padStart(2, '0')}`;
    const socket = io(URL, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false
    });

    socket.on('connect', () => {
      connectes++;
      socket.emit('session:rejoindre', { code: CODE_SESSION, pseudo });
    });

    socket.on('question:affichee', (payload) => {
      if (payload && Object.prototype.hasOwnProperty.call(payload, 'bonneReponse')) {
        fuitesBonneReponse++;
      }
      const delaiMs = 150 + Math.floor(Math.random() * 850);
      setTimeout(() => {
        socket.emit('reponse:soumettre', {
          code: CODE_SESSION,
          indexReponse: Math.floor(Math.random() * 4)
        });
      }, delaiMs);
    });

    clients.push(socket);
  }

  await new Promise((r) => setTimeout(r, 8000));

  console.log({
    nbJoueursDemandes: NB_JOUEURS,
    connectes,
    fuitesBonneReponse
  });

  clients.forEach((s) => s.disconnect());
}

lancerSimulation().catch((err) => {
  console.error(err);
  process.exit(1);
});
