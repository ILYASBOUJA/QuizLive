const express = require('express');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const Professeur = require('../models/Professeur');

const router = express.Router();

function logAudit(req, evenement, details = {}) {
  const auditLog = req.app?.locals?.auditLog;
  if (typeof auditLog === 'function') {
    auditLog(evenement, details);
  }
}

function ipHint(req) {
  return req.ip ? String(req.ip).slice(0, 12) : 'inconnu';
}

const connexionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, _next, options) => {
    logAudit(req, 'AUTH_RATE_LIMITED', {
      route: '/api/auth/connexion',
      ipHint: ipHint(req)
    });
    return res.status(options.statusCode).json(options.message);
  },
  message: {
    erreur: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.'
  }
});

router.post('/inscription', async (req, res) => {
  try {
    const { nom, email, motDePasse } = req.body || {};
    if (!nom || !email || !motDePasse) {
      return res.status(400).json({ erreur: 'Nom, email et mot de passe requis' });
    }
    if (String(motDePasse).length < 8) {
      return res.status(400).json({ erreur: 'Mot de passe trop court (8 caractères minimum)' });
    }

    const emailNormalise = String(email).trim().toLowerCase();
    const existant = await Professeur.findOne({ email: emailNormalise });
    if (existant) {
      return res.status(409).json({ erreur: 'Cet email est déjà utilisé' });
    }

    const motDePasseHash = await bcrypt.hash(String(motDePasse), 12);
    const professeur = await Professeur.create({
      nom: String(nom).trim(),
      email: emailNormalise,
      motDePasseHash
    });

    req.session.professeurId = professeur._id.toString();
    req.session.professeurNom = professeur.nom;

    return res.status(201).json({
      professeur: { id: professeur._id, nom: professeur.nom, email: professeur.email }
    });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ erreur: 'Cet email est déjà utilisé' });
    }
    return res.status(500).json({ erreur: "Erreur lors de l'inscription" });
  }
});

router.post('/connexion', connexionLimiter, async (req, res) => {
  try {
    const { email, motDePasse } = req.body || {};
    if (!email || !motDePasse) {
      logAudit(req, 'AUTH_LOGIN_FAILED', {
        raison: 'champs_manquants',
        ipHint: ipHint(req)
      });
      return res.status(400).json({ erreur: 'Email et mot de passe requis' });
    }

    const emailNormalise = String(email).trim().toLowerCase();
    const professeur = await Professeur.findOne({ email: emailNormalise });
    if (!professeur) {
      logAudit(req, 'AUTH_LOGIN_FAILED', {
        raison: 'compte_introuvable',
        ipHint: ipHint(req)
      });
      return res.status(401).json({ erreur: 'Identifiants invalides' });
    }

    const valide = await bcrypt.compare(String(motDePasse), professeur.motDePasseHash);
    if (!valide) {
      logAudit(req, 'AUTH_LOGIN_FAILED', {
        raison: 'mot_de_passe_invalide',
        professeurId: professeur._id.toString(),
        ipHint: ipHint(req)
      });
      return res.status(401).json({ erreur: 'Identifiants invalides' });
    }

    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({ erreur: 'Erreur de session' });
      }
      req.session.professeurId = professeur._id.toString();
      req.session.professeurNom = professeur.nom;

      logAudit(req, 'AUTH_LOGIN_SUCCESS', {
        professeurId: professeur._id.toString(),
        ipHint: ipHint(req)
      });

      return res.json({
        professeur: { id: professeur._id, nom: professeur.nom, email: professeur.email }
      });
    });
  } catch (_err) {
    return res.status(500).json({ erreur: 'Erreur lors de la connexion' });
  }
});

router.post('/deconnexion', (req, res) => {
  const professeurId = req.session?.professeurId;
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ erreur: 'Erreur lors de la déconnexion' });
    }
    res.clearCookie('quizlive.sid');
    if (professeurId) {
      logAudit(req, 'AUTH_LOGOUT', { professeurId: String(professeurId) });
    }
    return res.json({ statut: 'deconnecte' });
  });
});

router.get('/moi', async (req, res) => {
  try {
    if (!req.session || !req.session.professeurId) {
      return res.status(401).json({ authentifie: false });
    }
    const professeur = await Professeur.findById(req.session.professeurId).select('nom email creeLe');
    if (!professeur) {
      return res.status(401).json({ authentifie: false });
    }
    return res.json({ authentifie: true, professeur });
  } catch (_err) {
    return res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;
