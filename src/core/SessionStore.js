/**
 * Conserva lo stato della conversazione di ogni contatto (in memoria).
 *
 * Per la produzione si può sostituire con Redis o un database
 * senza toccare il resto del codice: basta mantenere la stessa interfaccia.
 */
class SessionStore {
  constructor({ timeoutMinutes = 30 } = {}) {
    this.sessions = new Map();
    this.timeoutMs = timeoutMinutes * 60 * 1000;
  }

  /** Ritorna la sessione del contatto, creandola (o azzerandola se scaduta). */
  get(id) {
    const now = Date.now();
    let session = this.sessions.get(id);

    if (session && now - session.lastActivity > this.timeoutMs) {
      session = undefined; // sessione scaduta: si riparte dal benvenuto
    }
    if (!session) {
      session = this._fresh('new');
      this.sessions.set(id, session);
    }

    session.lastActivity = now;
    return session;
  }

  /** Riporta la sessione al menù principale. */
  reset(id) {
    const session = this._fresh('menu');
    this.sessions.set(id, session);
    return session;
  }

  _fresh(state) {
    return { state, data: {}, flow: null, step: 0, lastActivity: Date.now() };
  }
}

module.exports = SessionStore;
