/**
 * Interfaccia comune a tutti i canali di messaggistica.
 *
 * Grazie a questa astrazione, la logica del bot (FlowEngine) resta identica
 * sia in DEMO (BaileysChannel, login via QR sul telefono) sia, in futuro,
 * sui CLIENTI ufficiali (CloudApiChannel, WhatsApp Cloud API di Meta).
 *
 * Per aggiungere un nuovo canale basta estendere questa classe.
 */
class Channel {
  /** Avvia la connessione al canale. */
  async connect() {
    throw new Error('connect() non implementato dal canale');
  }

  /**
   * Invia un messaggio di testo.
   * @param {string} to   identificativo del destinatario (JID per Baileys)
   * @param {string} text testo del messaggio
   */
  async sendText(to, text) {
    throw new Error('sendText() non implementato dal canale');
  }

  /**
   * Registra l'handler dei messaggi in arrivo.
   * L'handler riceve { from, text, name } e può essere asincrono.
   */
  onMessage(handler) {
    this._handler = handler;
  }
}

module.exports = Channel;
