require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const helmet = require('helmet');
const session = require('express-session');

const authRoutes = require('./routes/auth');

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

io.on('connection', (socket) => {
  console.log('Nouveau client connecté :', socket.id);

  socket.on('message_test', (data) => {
    io.emit('message_test', data);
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
