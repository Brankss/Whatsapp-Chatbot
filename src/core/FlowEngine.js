const logger = require('./logger');

// Parole che riportano sempre al menù principale (utili come "via di fuga").
const RESET_WORDS = [
  'menu', 'menù', '0', 'annulla', 'cancella', 'indietro',
  'start', 'ciao', 'salve', 'buongiorno', 'buonasera',
];

/**
 * Il "cervello" del bot: interpreta i messaggi in base alla configurazione
 * del cliente e gestisce gli stati della conversazione (menù, flussi, operatore).
 *
 * È completamente guidato dalla config: per personalizzare un cliente NON
 * serve toccare questo file, basta modificare il suo config.json.
 */
class FlowEngine {
  constructor(config, sessionStore, { onNotifyOwner } = {}) {
    this.config = config;
    this.sessions = sessionStore;
    this.onNotifyOwner = onNotifyOwner; // callback opzionale per avvisare il titolare
  }

  /**
   * Elabora un messaggio e ritorna un array di risposte (stringhe) da inviare.
   */
  async handle({ from, text, name }) {
    const session = this.sessions.get(from);
    const input = (text || '').trim();
    const lower = input.toLowerCase();

    // 1) Comandi globali di reset → mostra benvenuto + menù
    if (RESET_WORDS.includes(lower)) {
      this.sessions.reset(from);
      return [this._welcome(name), this._menuText()];
    }

    // 2) Primo contatto → benvenuto + menù
    if (session.state === 'new') {
      session.state = 'menu';
      return [this._welcome(name), this._menuText()];
    }

    // 3) Conversazione dentro un flusso (es. prenotazione) → raccogli i dati
    if (session.state === 'flow') {
      return this._handleFlowStep(from, session, input, name);
    }

    // 4) In gestione operatore → il bot resta in silenzio (lo gestisce un umano)
    if (session.state === 'handoff') {
      return [];
    }

    // 5) Stato menù → interpreta la scelta
    return this._handleMenuChoice(session, input, name);
  }

  _handleMenuChoice(session, input, name) {
    const option = this._findOption(input);
    if (!option) {
      return [
        this.config.settings?.fallbackMessage || 'Non ho capito 🤔',
        this._menuText(),
      ];
    }

    switch (option.action) {
      case 'reply':
        return [this._interpolate(option.response, { name }), this._backHint()];

      case 'flow': {
        const flow = this.config.flows?.[option.flow];
        if (!flow || !flow.steps?.length) {
          return ['Questa funzione non è al momento disponibile.', this._menuText()];
        }
        session.state = 'flow';
        session.flow = option.flow;
        session.step = 0;
        session.data = {};
        return [flow.steps[0].prompt];
      }

      case 'handoff':
        session.state = 'handoff';
        this._notifyOwner(`🔔 ${name || 'Un cliente'} ha richiesto di parlare con un operatore.`);
        return [
          this.config.settings?.operatorHandoffMessage ||
            'Ti metto in contatto con un operatore. Attendi un momento 🙏',
        ];

      default:
        return [this._menuText()];
    }
  }

  _handleFlowStep(from, session, input, name) {
    const flow = this.config.flows[session.flow];
    const currentStep = flow.steps[session.step];

    // Salva la risposta dello step corrente e avanza
    session.data[currentStep.id] = input;
    session.step += 1;

    // Ci sono altri step da chiedere?
    if (session.step < flow.steps.length) {
      return [flow.steps[session.step].prompt];
    }

    // Flusso completato: messaggio di riepilogo + notifica al titolare
    const summary = this._interpolate(flow.completionMessage, { ...session.data, name });
    const details = Object.entries(session.data)
      .map(([k, v]) => `• ${k}: ${v}`)
      .join('\n');
    this._notifyOwner(`🔔 Nuova richiesta "${session.flow}" da ${name || 'cliente'}:\n${details}`);

    this.sessions.reset(from);
    return [summary, this._backHint()];
  }

  // --- helper -------------------------------------------------------------

  _findOption(input) {
    const lower = input.toLowerCase();
    return (this.config.menu?.options || []).find(
      (o) =>
        String(o.key).toLowerCase() === lower ||
        (o.match || []).some((m) => lower.includes(String(m).toLowerCase()))
    );
  }

  _welcome(name) {
    const greeting = name ? `Ciao ${name}! 👋` : 'Ciao! 👋';
    const intro =
      this.config.settings?.welcomeMessage ||
      `Benvenuto da ${this.config.business?.name || 'noi'}.`;
    return `${greeting}\n${this._interpolate(intro, { name })}`;
  }

  _menuText() {
    const prompt = this.config.menu?.prompt || 'Come posso aiutarti?';
    const lines = (this.config.menu?.options || []).map((o) => `${o.key}. ${o.label}`);
    return `${prompt}\n\n${lines.join('\n')}`;
  }

  _backHint() {
    return 'Scrivi *menu* per tornare alle opzioni.';
  }

  _interpolate(template, vars) {
    if (!template) return '';
    return template.replace(/\{(\w+)\}/g, (_, key) =>
      vars[key] != null ? vars[key] : `{${key}}`
    );
  }

  _notifyOwner(text) {
    if (!this.onNotifyOwner) return;
    Promise.resolve(this.onNotifyOwner(text)).catch((e) =>
      logger.error('Notifica al titolare fallita:', e?.message || e)
    );
  }
}

module.exports = FlowEngine;
