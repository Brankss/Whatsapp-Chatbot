# WhatsApp Chatbot 🤖

Chatbot WhatsApp **configurabile** per attività locali (pizzerie, parrucchieri,
officine, studi...). Pensato per essere **venduto di persona**:

- **Versione ufficiale** → personalizzabile per ogni cliente tramite un semplice
  file di configurazione, senza toccare il codice.
- **Modalità demo** → una configurazione realistica (una pizzeria) da lanciare
  sul telefono durante la vendita per mostrare subito il prodotto dal vivo.

La logica del bot è separata dal "canale" WhatsApp: oggi gira su **Baileys**
(login via QR, gratis, perfetto per le demo), domani potrà girare sulla
**WhatsApp Cloud API ufficiale** di Meta per i clienti in produzione — senza
riscrivere la logica.

---

## 🚀 Avvio rapido (demo)

> Richiede **Node.js 18+**.

```bash
# 1. Installa le dipendenze
npm install

# 2. (opzionale) copia il file di configurazione ambiente
cp .env.example .env

# 3. Avvia la demo
npm run demo
```

Apparirà un **QR code** nel terminale. Sul telefono:
**WhatsApp → Impostazioni → Dispositivi collegati → Collega un dispositivo** →
inquadra il QR.

Da quel momento, scrivendo al numero collegato, il bot risponde con il menù
della "Pizzeria Da Mario". Prova a scrivere `ciao`, poi `1`, `2`, `4`...

> 💡 **Tip per la vendita**: collega un secondo telefono (o WhatsApp Web) e
> scrivi al numero del bot davanti al cliente: vede la conversazione in diretta.

---

## 🧩 Creare un nuovo cliente

1. Copia il template in una nuova cartella con il nome del cliente:

   ```bash
   cp -r configs/_template configs/pizzeria-rossi
   ```

2. Apri `configs/pizzeria-rossi/config.json` e personalizza: nome attività,
   messaggi, voci di menù, risposte e flussi.

3. Avvia il bot con quella configurazione:

   ```bash
   node src/index.js pizzeria-rossi
   # oppure: CONFIG=pizzeria-rossi npm start
   ```

Ogni cliente usa una **sessione WhatsApp separata** (cartella in `auth/`), quindi
puoi gestire più numeri/clienti dalla stessa installazione senza conflitti.

---

## ⚙️ Come funziona la configurazione

Tutto è guidato dal `config.json`. Le sezioni principali:

| Sezione | A cosa serve |
|---|---|
| `business` | Dati dell'attività (nome, orari, indirizzo, telefono). |
| `settings` | Messaggi di benvenuto, fallback, gestione operatore, timeout sessione. |
| `menu` | Le voci del menù principale (vedi sotto). |
| `flows` | Conversazioni a step, es. una prenotazione. |

### Voci di menù (`menu.options`)

Ogni opzione ha un `action`:

- **`reply`** → risponde con un testo fisso (`response`).
- **`flow`** → avvia un flusso a step (`flow` = nome del flusso in `flows`).
- **`handoff`** → passa la conversazione a un operatore umano (il bot tace e,
  se configurato, avvisa il titolare).

Il campo `match` è un elenco di parole chiave: il cliente può scrivere il
**numero** (`2`) **oppure** una parola (`orari`) per attivare l'opzione.

### Flussi (`flows`)

Un flusso è una sequenza di `steps` (domande). Le risposte vengono raccolte e
riutilizzate nel `completionMessage` con i segnaposto `{id}`:

```json
"booking": {
  "steps": [
    { "id": "nome",    "prompt": "A che nome?" },
    { "id": "persone", "prompt": "Per quante persone?" }
  ],
  "completionMessage": "Grazie {nome}! Tavolo per {persone}. Ti confermiamo a breve."
}
```

A flusso completato, se `OWNER_NUMBER` è impostato, il titolare riceve una
notifica su WhatsApp con tutti i dati raccolti.

---

## 🔔 Notifiche al titolare

Imposta in `.env`:

```
OWNER_NUMBER=393331234567   # formato internazionale, senza "+" e senza spazi
```

Il titolare riceverà un messaggio quando un cliente completa una prenotazione o
chiede un operatore.

---

## 🗂️ Struttura del progetto

```
src/
  index.js                  # entry point: carica la config e avvia il bot
  core/
    Bot.js                  # orchestratore: collega canale + motore
    FlowEngine.js           # il "cervello": interpreta i messaggi (guidato dalla config)
    SessionStore.js         # stato della conversazione per ogni contatto
    logger.js               # log di console puliti
    channels/
      Channel.js            # interfaccia comune dei canali
      BaileysChannel.js     # canale Baileys (QR) — per demo e piccoli clienti
      CloudApiChannel.js    # canale Cloud API ufficiale — segnaposto (in arrivo)
configs/
  demo/config.json          # configurazione demo (Pizzeria Da Mario)
  _template/config.json     # template da copiare per un nuovo cliente
```

---

## 🛣️ Roadmap

- [ ] Implementare `CloudApiChannel` (WhatsApp Cloud API ufficiale) per i clienti
      in produzione.
- [ ] Persistenza delle sessioni (Redis/DB) al posto della memoria.
- [ ] Pannello/CLI per generare la config di un nuovo cliente in modo guidato.
- [ ] Orari di apertura "intelligenti" (risposta diversa se aperto/chiuso).
- [ ] Salvataggio delle prenotazioni (Google Sheet / database).

---

## ⚠️ Nota importante (Baileys)

Baileys **non è ufficiale**: si collega a WhatsApp come farebbe un dispositivo
collegato. È perfetto per **demo** e piccoli clienti, ma comporta un rischio
(raro ma reale) di **ban del numero** se usato in modo massivo o non conforme
alle regole di WhatsApp.

Per i clienti in produzione il percorso consigliato è la **WhatsApp Cloud API
ufficiale** (vedi `CloudApiChannel`): nessun rischio ban, scalabile e con
funzioni native (template, bottoni). Grazie all'astrazione dei canali, passare
all'API ufficiale **non richiede di riscrivere la logica del bot**.

Usa numeri dedicati per le demo e non per il tuo numero personale.
