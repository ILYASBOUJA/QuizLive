const crypto = require('crypto');

const MOTS_INTERDITS = [
  'admin',
  'prof',
  'professeur',
  'null',
  'undefined',
  'con',
  'connard',
  'salope',
  'merde',
  'pute',
  'fdp',
  'ntm'
];

const SEuil_ECHECS_CODE = 10;
const DUREE_BLOCAGE_CODE_MS = 10 * 60 * 1000; // 10 minutes
const DUREE_EXPIRATION_SESSION_MS = 24 * 60 * 60 * 1000;

const tentativesCodeParAppareil = new Map(); // appareilId -> { echecs, bloqueJusqua, vuLe }
const sessionsActives = new Map(); // code -> { statut: 'ouverte'|'verrouillee'|'terminee', professeurId, creeLe, expireLe }

function genererCode(codesExistants = new Set()) {
  const ensemble = codesExistants instanceof Set ? new Set(codesExistants) : new Set(codesExistants);
  for (const codeActif of sessionsActives.keys()) {
    ensemble.add(codeActif);
  }

  for (let tentative = 0; tentative < 50; tentative += 1) {
    const code = String(crypto.randomInt(100000, 1000000));
    if (!ensemble.has(code)) {
      return code;
    }
  }
  throw new Error('Impossible de générer un code de session unique');
}

function normaliserTexte(texte) {
  return String(texte || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/[^a-z0-9]/g, '');
}

function verifierPseudo(pseudo, pseudosUtilises = []) {
  if (typeof pseudo !== 'string') {
    return { valide: false, raison: 'Pseudonyme invalide' };
  }

  const nettoye = pseudo.trim().replace(/\s+/g, ' ');
  if (nettoye.length < 2) {
    return { valide: false, raison: 'Le pseudonyme doit contenir au moins 2 caractères' };
  }
  if (nettoye.length > 20) {
    return { valide: false, raison: 'Le pseudonyme ne doit pas dépasser 20 caractères' };
  }

  const normalise = normaliserTexte(nettoye);
  if (!normalise) {
    return { valide: false, raison: 'Le pseudonyme contient uniquement des caractères non autorisés' };
  }

  if (MOTS_INTERDITS.some((mot) => normalise.includes(mot))) {
    return { valide: false, raison: 'Ce pseudonyme est interdit' };
  }

  const dejaPris = Array.from(pseudosUtilises).some(
    (p) => normaliserTexte(p) === normalise
  );
  if (dejaPris) {
    return { valide: false, raison: 'Ce pseudonyme est déjà utilisé dans la session' };
  }

  return { valide: true, pseudo: nettoye };
}

function verifierAppareilExclu(appareilId, appareilsExclus = new Set()) {
  if (!appareilId) return false;
  const ensemble = appareilsExclus instanceof Set ? appareilsExclus : new Set(appareilsExclus);
  return ensemble.has(String(appareilId));
}

function enregistrerSession(code, professeurId = null, maintenant = Date.now()) {
  sessionsActives.set(String(code), {
    statut: 'ouverte',
    professeurId: professeurId ? String(professeurId) : null,
    creeLe: maintenant,
    expireLe: maintenant + DUREE_EXPIRATION_SESSION_MS
  });
}

function definirStatutSession(code, statut) {
  const session = sessionsActives.get(String(code));
  if (!session) return false;
  session.statut = statut;
  return true;
}

function verifierAccesSession(code, maintenant = Date.now()) {
  const session = sessionsActives.get(String(code));
  if (!session) {
    return { autorise: false, raison: 'Code de session introuvable' };
  }
  if (session.statut === 'terminee' || session.expireLe <= maintenant) {
    return { autorise: false, raison: 'Cette session est terminée' };
  }
  if (session.statut === 'verrouillee') {
    return { autorise: false, raison: 'Cette session est verrouillée' };
  }
  return { autorise: true, session };
}

function verifierTentativeCode(appareilId, maintenant = Date.now()) {
  const cle = String(appareilId || 'inconnu');
  const entree = tentativesCodeParAppareil.get(cle);
  if (!entree) return { autorise: true };

  if (entree.bloqueJusqua > maintenant) {
    return {
      autorise: false,
      statut: 429,
      resteSecondes: Math.ceil((entree.bloqueJusqua - maintenant) / 1000),
      raison: 'Trop de codes invalides. Réessayez plus tard.'
    };
  }

  if (entree.bloqueJusqua && entree.bloqueJusqua <= maintenant) {
    tentativesCodeParAppareil.delete(cle);
  }
  return { autorise: true };
}

function enregistrerEchecCode(appareilId, maintenant = Date.now()) {
  const cle = String(appareilId || 'inconnu');
  const courante = tentativesCodeParAppareil.get(cle) || {
    echecs: 0,
    bloqueJusqua: 0,
    vuLe: maintenant
  };

  courante.echecs += 1;
  courante.vuLe = maintenant;

  if (courante.echecs >= SEuil_ECHECS_CODE) {
    courante.bloqueJusqua = maintenant + DUREE_BLOCAGE_CODE_MS;
    courante.echecs = 0;
  }

  tentativesCodeParAppareil.set(cle, courante);
  return courante;
}

function reinitialiserTentativesCode(appareilId) {
  if (!appareilId) return;
  tentativesCodeParAppareil.delete(String(appareilId));
}

function calculerPointsServeur({ estCorrecte, tempsRestantMs, tempsTotalMs }) {
  if (!estCorrecte) return 0;
  const total = Math.max(1, Number(tempsTotalMs) || 1);
  const restant = Math.max(0, Math.min(total, Number(tempsRestantMs) || 0));
  const bonusVitesse = Math.round(500 * (restant / total));
  return 500 + bonusVitesse;
}

function construirePayloadQuestionAffichee(question, numero) {
  return {
    numero,
    texte: question.texte,
    reponses: Array.isArray(question.reponses) ? question.reponses : [],
    temps: question.temps
  };
}

function verifierProprietaireSession(code, professeurId) {
  const session = sessionsActives.get(String(code));
  if (!session) {
    return { autorise: false, raison: 'Session introuvable' };
  }
  if (!professeurId || String(session.professeurId) !== String(professeurId)) {
    return { autorise: false, raison: 'Action réservée au professeur propriétaire de la session' };
  }
  return { autorise: true };
}

module.exports = {
  genererCode,
  verifierPseudo,
  verifierAppareilExclu,
  enregistrerSession,
  definirStatutSession,
  verifierAccesSession,
  verifierTentativeCode,
  enregistrerEchecCode,
  reinitialiserTentativesCode,
  calculerPointsServeur,
  construirePayloadQuestionAffichee,
  verifierProprietaireSession
};