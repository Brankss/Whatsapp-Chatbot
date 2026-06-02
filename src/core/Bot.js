const SessionStore = require('./SessionStore');
const FlowEngine = require('./FlowEngine');
const logger = require('./logger');

/**
 * Orchestratore: collega un CANALE (Baileys/Cloud API) al MOTORE conversazionale.
 * Riceve i messaggi dal canale, li passa al FlowEngine e invia le risposte.
 */
class Bot {
  constructor({ config, channel, ownerNumber }) {
    this.config = config;
    this.channel = channel;
    this.ownerNumber = ownerNumber;

    this.sessions = new SessionStore({
      timeoutMinutes: config.settings?.sessionTimeoutMinutes || 30,
    });
    this.engine = new FlowEngine(config, this.sessions, {
      onNotifyOwner: (text) => this._notifyOwner(text),
    });
  }

  async start() {
    this.channel.onMessage((msg) => this._onMessage(msg));
    await this.channel.connect();
    logger.ok(`Bot "${this.config.business?.name || 'senza nome'}" avviato.`);
  }

  async _onMessage({ from, text, name }) {
    logger.info(`← ${name || from}: ${text}`);
    const replies = await this.engine.handle({ from, text, name });

    for (const reply of replies) {
      if (!reply) continue;
      await this.channel.sendText(from, reply);
      await this._delay(600); // piccola pausa per un ritmo naturale tra più messaggi
    }
  }

  async _notifyOwner(text) {
    if (!this.ownerNumber) return;
    const jid = `${this.ownerNumber}@s.whatsapp.net`;
    try {
      await this.channel.sendText(jid, text);
    } catch (e) {
      logger.error('Invio notifica al titolare fallito:', e?.message || e);
    }
  }

  _delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = Bot;
