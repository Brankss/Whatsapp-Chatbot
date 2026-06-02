require('dotenv').config();
const fs = require('fs');
const path = require('path');

const Bot = require('./core/Bot');
const BaileysChannel = require('./core/channels/BaileysChannel');
const CloudApiChannel = require('./core/channels/CloudApiChannel');
const logger = require('./core/logger');

const CONFIGS_DIR = path.join(process.cwd(), 'configs');

function listConfigs() {
  if (!fs.existsSync(CONFIGS_DIR)) return [];
  return fs
    .readdirSync(CONFIGS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => d.name);
}

function loadConfig(name) {
  const file = path.join(CONFIGS_DIR, name, 'config.json');
  if (!fs.existsSync(file)) {
    logger.error(`Configurazione non trovata: ${file}`);
    logger.info(`Configurazioni disponibili: ${listConfigs().join(', ') || '(nessuna)'}`);
    process.exit(1);
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    logger.error(`Errore nel leggere ${file}: ${e.message}`);
    process.exit(1);
  }
}

function makeChannel(type, configName) {
  if (type === 'cloud') return new CloudApiChannel({});
  // default: baileys — sessione di autenticazione separata per ogni configurazione
  return new BaileysChannel({ authDir: path.join(process.cwd(), 'auth', configName) });
}

async function main() {
  // Configurazione da: argomento CLI > variabile CONFIG > "demo"
  const configName = process.argv[2] || process.env.CONFIG || 'demo';
  const channelType = process.env.CHANNEL || 'baileys';

  logger.info(`Avvio — configurazione: "${configName}", canale: "${channelType}"`);
  const config = loadConfig(configName);
  const channel = makeChannel(channelType, configName);

  const bot = new Bot({
    config,
    channel,
    ownerNumber: process.env.OWNER_NUMBER || config.settings?.ownerNumber,
  });

  await bot.start();
}

main().catch((e) => {
  logger.error('Errore fatale:', e?.message || e);
  process.exit(1);
});
