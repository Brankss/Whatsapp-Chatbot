const Channel = require('./Channel');

/**
 * Canale WhatsApp Cloud API ufficiale (Meta) — SEGNAPOSTO.
 *
 * È il percorso consigliato per i CLIENTI in produzione: zero rischio ban,
 * scalabile, supporto a template/bottoni nativi. Richiede però:
 *   - un account Meta Business con numero verificato,
 *   - un webhook esposto su un endpoint HTTPS pubblico,
 *   - un token d'accesso e il phoneNumberId.
 *
 * Da implementare quando si passa ai clienti ufficiali:
 *   - connect():   avvia un server (es. Express) per ricevere i webhook di Meta.
 *   - sendText():  POST https://graph.facebook.com/v20.0/{phoneNumberId}/messages
 *   - _onMessages: converte il payload del webhook in { from, text, name }
 *                  e lo passa a this._handler (come fa BaileysChannel).
 *
 * IMPORTANTE: la logica del bot (FlowEngine) NON cambia. Basta agganciare
 * questo canale al posto di BaileysChannel e tutto il resto funziona uguale.
 */
class CloudApiChannel extends Channel {
  constructor(config = {}) {
    super();
    this.config = config;
  }

  async connect() {
    throw new Error(
      'CloudApiChannel non è ancora implementato. Per ora usa CHANNEL=baileys. ' +
        'Questo canale sarà il percorso ufficiale per i clienti in produzione.'
    );
  }
}

module.exports = CloudApiChannel;
