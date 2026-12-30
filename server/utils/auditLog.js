const fs = require('fs');
const path = require('path');

const AUDIT_DIR = path.join(__dirname, '..', '..', 'logs');
const AUDIT_FILE = path.join(AUDIT_DIR, 'audit.log');

function enregistrerEvenementAudit(evenement, details = {}) {
  try {
    fs.mkdirSync(AUDIT_DIR, { recursive: true });
    const entree = {
      timestamp: new Date().toISOString(),
      evenement,
      ...details
    };
    fs.appendFileSync(AUDIT_FILE, JSON.stringify(entree) + '\n', { encoding: 'utf8' });
  } catch (err) {
    console.error('Erreur écriture audit log :', err.message);
  }
}

module.exports = { enregistrerEvenementAudit };
