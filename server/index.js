require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const helmet = require('helmet');
const session = require('express-session');

const authRoutes = require('./routes/auth');
const { enregistrerEvenementAudit } = require('./utils/auditLog');
const { verifierProprietaireSession } = require('./utils/securiteSession');

const app = express();
const server = http.createServer(app);

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const estProduction = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET;

if (estProduction && !sessionSecret) {
  throw new Error('SESSION_SECRET obligatoire en production');
}

const secretEffectif = sessionSecret || 'dev-local-only-secret';

const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

app.set('trust proxy', 1);
app.locals.auditLog = enregistrerEvenementAudit;

app.use(helmet());
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true
  })
);
app.use(express.json({ limit: '100kb' }));

app.use(
  session({
    name: 'quizlive.sid',
    secret: secretEffectif,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: estProduction,
      maxAge: 1000 * 60 * 60 * 8
    }
  })
);

app.get('/api/sante', (req, res) => {
  res.json({ statut: 'ok' });
});

app.use('/api/auth', authRoutes);

// Registre léger en mémoire pour les sessions actives (à remplacer/synchroniser avec la base si besoin)
const sessionsActives = new Map();

io.on('connection', (socket) => {
  console.log('Nouveau client connecté :', socket.id);

  socket.on('message_test', (data) => {
    io.emit('message_test', data);
  });

  socket.on('session:creer', ({ codeSession, proprietaireId } = {}) => {
    if (!codeSession || !proprietaireId) return;
    sessionsActives.set(codeSession, { proprietaireId });
    socket.join(codeSession);

    enregistrerEvenementAudit('SESSION_CREATED', {
      codeSession,
      proprietaireId,
      socketId: socket.id
    });
  });

  socket.on('session:terminer', ({ codeSession, demandeurId, motif = 'fin_normale' } = {}) => {
    const sessionCourante = sessionsActives.get(codeSession);
    const estAutorise = verifierProprietaireSession
      ? verifierProprietaireSession(sessionCourante, demandeurId)
      : sessionCourante && sessionCourante.proprietaireId === demandeurId;

    if (!estAutorise) {
      enregistrerEvenementAudit('SOCKET_OWNER_ACTION_DENIED', {
        socketId: socket.id,
        codeSession: codeSession || 'inconnu',
        action: 'session:terminer'
      });
      return;
    }

    sessionsActives.delete(codeSession);
    io.to(codeSession).emit('session:terminee', { codeSession, motif });

    enregistrerEvenementAudit('SESSION_ENDED', {
      codeSession,
      motif,
      socketId: socket.id
    });
  });

  socket.on('question:demarrer', ({ codeSession, demandeurId, questionPublique } = {}) => {
    const sessionCourante = sessionsActives.get(codeSession);
    const estAutorise = verifierProprietaireSession
      ? verifierProprietaireSession(sessionCourante, demandeurId)
      : sessionCourante && sessionCourante.proprietaireId === demandeurId;

    if (!estAutorise) {
      enregistrerEvenementAudit('SOCKET_OWNER_ACTION_DENIED', {
        socketId: socket.id,
        codeSession: codeSession || 'inconnu',
        action: 'question:demarrer'
      });
      return;
    }

    // Sécurité : exclure explicitement bonneReponse avant diffusion
    const payloadSansReponse = questionPublique
      ? (() => {
          const copie = { ...questionPublique };
          delete copie.bonneReponse;
          return copie;
        })()
      : {};

    io.to(codeSession).emit('question:affichee', payloadSansReponse);
  });
});

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

async function demarrer() {
  if (MONGO_URI) {
    await mongoose.connect(MONGO_URI);
    console.log('Connecté à MongoDB');
  }
  server.listen(PORT, () => {
    console.log(`Serveur QuizLive démarré sur le port ${PORT}`);
  });
}

demarrer().catch((err) => {
  console.error('Erreur démarrage serveur :', err);
  process.exit(1);
});
