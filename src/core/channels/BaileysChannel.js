const path = require('path');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason,
} = require('@whiskeysockets/baileys');

const Channel = require('./Channel');
const logger = require('../logger');

/**
 * Canale WhatsApp basato su Baileys (protocollo multi-device, login via QR).
 *
 * NON UFFICIALE: ideale per la DEMO sul telefono e per piccoli clienti.
 * Comporta un rischio (raro ma reale) di ban del numero. Per i deploy
 * ufficiali usare in futuro CloudApiChannel. Vedi README.
 */
class BaileysChannel extends Channel {
  constructor({ authDir } = {}) {
    super();
    // Ogni configurazione tiene la propria sessione, così demo e clienti non si mischiano.
    this.authDir = authDir || path.join(process.cwd(), 'auth', 'default');
    this.sock = null;
  }

  async connect() {
    const { state, saveCreds } = await useMultiFileAuthState(this.authDir);

    let version;
    try {
      ({ version } = await fetchLatestBaileysVersion());
    } catch {
      version = undefined; // in mancanza di rete, Baileys usa la versione di default
    }

    this.sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: 'silent' }), // silenzia i log interni di Baileys
      browser: ['WhatsApp Chatbot', 'Chrome', '1.0.0'],
    });

    this.sock.ev.on('creds.update', saveCreds);
    this.sock.ev.on('connection.update', (update) => this._onConnectionUpdate(update));
    this.sock.ev.on('messages.upsert', (payload) => this._onMessages(payload));
  }

  _onConnectionUpdate({ connection, lastDisconnect, qr }) {
    if (qr) {
      logger.info('Scansiona questo QR da WhatsApp → Impostazioni → Dispositivi collegati:');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      logger.ok('Connesso a WhatsApp!');
    }

    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        logger.error('Sessione terminata (logout). Elimina la cartella in /auth e riconnetti.');
      } else {
        logger.warn('Connessione chiusa, riconnessione in corso...');
        this.connect().catch((e) => logger.error('Riconnessione fallita:', e?.message || e));
      }
    }
  }

  async _onMessages({ messages, type }) {
    if (type !== 'notify') return;
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const from = msg.key.remoteJid;
      // Il bot risponde solo nelle chat 1:1 (niente gruppi né stati)
      if (!from || from.endsWith('@g.us') || from === 'status@broadcast') continue;

      const text = this._extractText(msg.message);
      if (!text) continue;

      const name = msg.pushName || '';
      if (!this._handler) continue;
      try {
        await this._handler({ from, text, name });
      } catch (e) {
        logger.error('Errore nella gestione del messaggio:', e?.message || e);
      }
    }
  }

  _extractText(message) {
    return (
      message.conversation ||
      message.extendedTextMessage?.text ||
      message.imageMessage?.caption ||
      message.videoMessage?.caption ||
      message.buttonsResponseMessage?.selectedButtonId ||
      message.listResponseMessage?.singleSelectReply?.selectedRowId ||
      ''
    ).trim();
  }

  async sendText(to, text) {
    if (!this.sock) throw new Error('Canale non connesso');
    await this.sock.sendMessage(to, { text });
  }
}

module.exports = BaileysChannel;
