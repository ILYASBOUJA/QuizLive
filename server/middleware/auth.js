function verifierProfesseur(req, res, next) {
  if (req.session && req.session.professeurId) {
    return next();
  }
  return res.status(401).json({ erreur: 'Authentification requise' });
}

module.exports = { verifierProfesseur };
