import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import './App.css';

const socket = io('http://localhost:3000');

const CHOIX_REPONSES = [
  { id: 'A', label: 'Réponse A', forme: 'triangle', symbole: '▲', classe: 'choix-triangle' },
  { id: 'B', label: 'Réponse B', forme: 'losange', symbole: '◆', classe: 'choix-losange' },
  { id: 'C', label: 'Réponse C', forme: 'rond', symbole: '●', classe: 'choix-rond' },
  { id: 'D', label: 'Réponse D', forme: 'carré', symbole: '■', classe: 'choix-carre' },
];

function App() {
  const [statut, setStatut] = useState('Déconnecté');
  const [role, setRole] = useState(null); // null | 'prof' | 'eleve'
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [reponseSelectionnee, setReponseSelectionnee] = useState(null);

  useEffect(() => {
    socket.on('connect', () => setStatut('Connecté'));
    socket.on('disconnect', () => setStatut('Déconnecté'));

    socket.on('message_test', (data) => {
      setMessages((prev) => [...prev, data]);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('message_test');
    };
  }, []);

  const envoyerMessage = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    socket.emit('message_test', {
      texte: message,
      expediteur: role === 'prof' ? 'Professeur' : 'Élève',
    });
    setMessage('');
  };

  const choisirReponse = (choix) => {
    setReponseSelectionnee(choix.id);
    socket.emit('message_test', {
      texte: `A sélectionné ${choix.label} (${choix.forme})`,
      expediteur: role === 'prof' ? 'Professeur' : 'Élève',
    });
  };

  return (
    <div className="noos-app">
      <header className="noos-navbar">
        <div className="noos-brand">
          <img
            src="/assets/noos-logo.png"
            alt="Logo NOOS"
            className="noos-logo-img"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <span className="noos-brand-text">NOOS QuizLive</span>
        </div>

        <div className={`noos-status ${statut === 'Connecté' ? 'is-online' : 'is-offline'}`}>
          <span className="status-dot" aria-hidden="true" />
          {statut}
        </div>
      </header>

      <main className="noos-main">
        {!role ? (
          <section className="noos-hero">
            <h1>QuizLive — Session interactive</h1>
            <p className="noos-secondary">
              Choisissez votre mode d&apos;accès pour démarrer ou rejoindre une session en temps réel.
            </p>

            <div className="noos-actions">
              <button type="button" className="btn-noos-primary" onClick={() => setRole('prof')}>
                Je suis professeur
              </button>
              <button type="button" className="btn-noos-secondary" onClick={() => setRole('eleve')}>
                Rejoindre une session
              </button>
            </div>
          </section>
        ) : (
          <section className="noos-panel">
            <div className="panel-top">
              <button type="button" className="btn-link" onClick={() => setRole(null)}>
                ← Retour à l&apos;accueil
              </button>
              <h2>{role === 'prof' ? 'Espace professeur' : 'Espace élève'}</h2>
              <p className="noos-secondary">
                Chaque couleur est associée à une forme géométrique pour garantir la lisibilité.
              </p>
            </div>

            <div className="reponses-grid" role="group" aria-label="Choix de réponses">
              {CHOIX_REPONSES.map((choix) => {
                const active = reponseSelectionnee === choix.id;
                return (
                  <button
                    key={choix.id}
                    type="button"
                    className={`reponse-btn ${choix.classe} ${active ? 'is-selected' : ''}`}
                    onClick={() => choisirReponse(choix)}
                    aria-pressed={active}
                  >
                    <span className="reponse-forme" aria-hidden="true">
                      {choix.symbole}
                    </span>
                    <span className="reponse-texte">
                      {choix.label} <small>({choix.forme})</small>
                    </span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={envoyerMessage} className="chat-form">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Envoyer un message de test en temps réel..."
              />
              <button type="submit" className="btn-noos-primary">
                Envoyer
              </button>
            </form>

            <div className="messages-box">
              {messages.length === 0 ? (
                <p className="noos-secondary">Aucun message échangé pour le moment.</p>
              ) : (
                messages.map((m, idx) => (
                  <div key={idx} className="message-item">
                    <strong>{m.expediteur} :</strong> <span>{m.texte}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;