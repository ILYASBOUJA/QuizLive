const mongoose = require('mongoose');

const professeurSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  motDePasseHash: { type: String, required: true },
  creeLe: { type: Date, default: Date.now }
});

professeurSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.motDePasseHash;
    return ret;
  }
});

module.exports = mongoose.model('Professeur', professeurSchema);
