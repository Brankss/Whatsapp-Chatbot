// Logger minimale per un output di console pulito, senza dipendenze esterne.
// (Baileys usa internamente pino, che silenziamo nel canale per non sporcare i log.)

const COLORS = {
  reset: '\x1b[0m',
  gray: '\x1b[90m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

const LEVELS = { error: 0, warn: 1, ok: 2, info: 2 };
const threshold = LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;

function timestamp() {
  return new Date().toLocaleTimeString('it-IT');
}

function write(level, color, tag, args) {
  if (LEVELS[level] > threshold) return;
  console.log(`${COLORS.gray}${timestamp()}${COLORS.reset} ${color}${tag}${COLORS.reset}`, ...args);
}

module.exports = {
  info: (...a) => write('info', COLORS.cyan, 'ℹ', a),
  ok: (...a) => write('ok', COLORS.green, '✓', a),
  warn: (...a) => write('warn', COLORS.yellow, '⚠', a),
  error: (...a) => write('error', COLORS.red, '✗', a),
};
