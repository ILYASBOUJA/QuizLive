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

function genererCode(codesExistants = new Set()) {
  const ensemble = codesExistants instanceof Set ? codesExistants : new Set(codesExistants);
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
    (p) => String(p || '').trim().toLowerCase() === nettoye.toLowerCase()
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

module.exports = {
  genererCode,
  verifierPseudo,
  verifierAppareilExclu
};
