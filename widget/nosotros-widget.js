// Nosotros · widget para la app Scriptable (iPhone)
// Muestra los días de vuestra historia, la pregunta del día, cómo está tu pareja y su última nota.
// Instrucciones: https://raikmijr2.github.io/nosotros/widget.html
//
// La primera vez, ejecuta este script dentro de Scriptable para entrar con tu cuenta de Nosotros.
// Solo se guarda un token de sesión en el llavero del iPhone, nunca tu contraseña.

const API_KEY = 'AIzaSyBjl_9oUrA649GbgXCL26UpLzAhhBlpm2c';
const PROJECT = 'nosotros-pareja-46948';
const APP_URL = 'https://raikmijr2.github.io/nosotros/';
const KC_TOKEN = 'nosotros.refreshToken';
const CACHE_FILE = 'nosotros-widget-cache.json';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const REFRESH_MINUTES = 15;

const MOODS = { energia: 'con energía', calma: 'en calma', cansancio: 'con cansancio', estres: 'con estrés', mimos: 'con ganas de mimos' };
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const C = {
  bg: Color.dynamic(new Color('#FFFFFF'), new Color('#1F1C28')),
  card: Color.dynamic(new Color('#F3F1F7'), new Color('#2B2735')),
  ink: Color.dynamic(new Color('#1C1926'), new Color('#F2EFF8')),
  muted: Color.dynamic(new Color('#676176'), new Color('#A59FB3')),
  a: Color.dynamic(new Color('#D2336B'), new Color('#F2679A')),
  b: Color.dynamic(new Color('#5450CC'), new Color('#9591F8')),
  ok: Color.dynamic(new Color('#1F7A52'), new Color('#4CC28C')),
};

/* ---------------- utilidades ---------------- */
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function daysTogether(startedOn, today) {
  return Math.max(1, Math.round((parseDate(today) - parseDate(startedOn)) / 86400000) + 1);
}
function anniversary(startedOn, today) {
  const t = parseDate(today), s = parseDate(startedOn);
  let n = new Date(t.getFullYear(), s.getMonth(), s.getDate());
  if (n < t) n = new Date(t.getFullYear() + 1, s.getMonth(), s.getDate());
  return Math.round((n - t) / 86400000);
}
function when(iso) {
  if (!iso) return '';
  const d = new Date(iso), today = ymd(new Date());
  const yest = new Date(); yest.setDate(yest.getDate() - 1);
  const day = ymd(d) === today ? 'hoy' : ymd(d) === ymd(yest) ? 'ayer' : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${day}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const num = (n) => n.toLocaleString('es-ES');

/* ---------------- red ---------------- */
async function http(method, url, opts = {}) {
  const req = new Request(url);
  req.method = method;
  req.headers = opts.headers || {};
  if (opts.body !== undefined) req.body = opts.body;
  req.timeoutInterval = 20;
  let json = null;
  try { json = await req.loadJSON(); } catch (e) { json = null; }
  return { status: req.response ? req.response.statusCode : 0, json };
}

async function signIn(email, password) {
  const r = await http('POST', `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  if (r.status !== 200) {
    const code = (r.json && r.json.error && r.json.error.message) || 'NETWORK';
    throw new Error(code);
  }
  Keychain.set(KC_TOKEN, r.json.refreshToken);
}

async function session() {
  if (!Keychain.contains(KC_TOKEN)) return null;
  const r = await http('POST', `https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(Keychain.get(KC_TOKEN))}`,
  });
  if (r.status === 400) { Keychain.remove(KC_TOKEN); return null; } // sesión caducada o cuenta borrada
  if (r.status !== 200) throw new Error('NETWORK');
  Keychain.set(KC_TOKEN, r.json.refresh_token);
  return { token: r.json.id_token, uid: r.json.user_id };
}

// Convierte el formato de la API REST de Firestore en objetos normales
function val(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) return fields(v.mapValue.fields);
  return null;
}
function fields(f) {
  const out = {};
  Object.keys(f || {}).forEach((k) => { out[k] = val(f[k]); });
  return out;
}
async function getDoc(path, token) {
  const r = await http('GET', `${FS}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Error(r.status === 0 ? 'NETWORK' : `HTTP_${r.status}`);
  return fields(r.json.fields);
}
async function latestNote(cid, from, token) {
  const r = await http('POST', `${FS}/couples/${cid}:runQuery`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'notes' }],
      orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
      limit: 15,
    } }),
  });
  if (r.status !== 200 || !Array.isArray(r.json)) return null;
  for (const row of r.json) {
    if (!row.document) continue;
    const n = fields(row.document.fields);
    if (n.from === from) return { text: n.text, at: n.createdAt };
  }
  return null;
}
// La pregunta del día se calcula igual que en la app, leyendo la lista de su código
async function questionOfDay(date) {
  try {
    const src = await new Request(APP_URL + 'app.js').loadString();
    const block = src.match(/const QUESTIONS = \[([\s\S]*?)\];/)[1];
    const list = Array.from(block.matchAll(/'((?:[^'\\]|\\.)*)'/g), (m) => m[1].replace(/\\'/g, "'"));
    const [y, m, d] = date.split('-').map(Number);
    const n = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    return list[((n % list.length) + list.length) % list.length] || null;
  } catch (e) { return null; }
}

async function loadData() {
  const s = await session();
  if (!s) return { state: 'login' };
  const user = await getDoc(`users/${s.uid}`, s.token);
  if (!user || !user.coupleId) return { state: 'nopair' };
  const couple = await getDoc(`couples/${user.coupleId}`, s.token);
  if (!couple) return { state: 'nopair' };
  const partner = couple.members.find((u) => u !== s.uid) || null;
  const base = {
    state: partner ? 'ok' : 'waiting',
    me: s.uid, partner,
    partnerName: partner ? (couple.names && couple.names[partner]) || 'Tu pareja' : null,
    startedOn: couple.startedOn || null, code: couple.code,
    today: ymd(new Date()),
  };
  if (!partner) return base;
  const [day, note, question] = await Promise.all([
    getDoc(`couples/${user.coupleId}/days/${base.today}`, s.token),
    latestNote(user.coupleId, partner, s.token),
    questionOfDay(base.today),
  ]);
  return { ...base, answered: (day && day.answered) || {}, mood: (day && day.mood) || {}, note, question };
}

/* ---------------- caché por si no hay conexión ---------------- */
function cachePath() { const fm = FileManager.local(); return fm.joinPath(fm.documentsDirectory(), CACHE_FILE); }
function saveCache(d) { try { FileManager.local().writeString(cachePath(), JSON.stringify(d)); } catch (e) {} }
function readCache() {
  try { const fm = FileManager.local(); const p = cachePath(); return fm.fileExists(p) ? JSON.parse(fm.readString(p)) : null; }
  catch (e) { return null; }
}
async function safeLoad() {
  try {
    const d = await loadData();
    if (d.state === 'ok' || d.state === 'waiting') saveCache(d);
    return d;
  } catch (e) {
    const cached = readCache();
    if (cached) { cached.stale = true; if (cached.today !== ymd(new Date())) { cached.answered = {}; cached.mood = {}; cached.question = null; cached.today = ymd(new Date()); } return cached; }
    return { state: 'offline' };
  }
}

/* ---------------- textos ---------------- */
function questionStatus(d) {
  const mine = d.answered[d.me], theirs = d.answered[d.partner];
  if (mine && theirs) return { text: 'Ya podéis ver las dos respuestas', color: C.ok };
  if (theirs) return { text: `${d.partnerName} ya ha respondido. ¡Te toca!`, color: C.a };
  if (mine) return { text: `Esperando a que responda ${d.partnerName}`, color: C.muted };
  return { text: 'Todavía no ha respondido nadie', color: C.muted };
}
function moodText(d) {
  const m = d.mood[d.partner];
  return m && MOODS[m] ? `${d.partnerName} está ${MOODS[m]}` : `${d.partnerName} aún no ha dicho cómo está`;
}

/* ---------------- dibujo ---------------- */
function baseWidget() {
  const w = new ListWidget();
  w.backgroundColor = C.bg;
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  return w;
}
function addLabel(parent, text, size, color, weight = 'regular', lines = 1) {
  const t = parent.addText(text);
  t.font = weight === 'bold' ? Font.boldRoundedSystemFont(size) : weight === 'semibold' ? Font.semiboldRoundedSystemFont(size) : Font.regularRoundedSystemFont(size);
  t.textColor = color;
  t.lineLimit = lines;
  t.minimumScaleFactor = 0.75;
  return t;
}
function brand(parent, stale) {
  const row = parent.addStack();
  row.centerAlignContent();
  const dotA = row.addStack(); dotA.size = new Size(9, 9); dotA.cornerRadius = 4.5; dotA.backgroundColor = C.a;
  row.addSpacer(2);
  const dotB = row.addStack(); dotB.size = new Size(9, 9); dotB.cornerRadius = 4.5; dotB.backgroundColor = C.b;
  row.addSpacer(5);
  addLabel(row, stale ? 'NOSOTROS · SIN CONEXIÓN' : 'NOSOTROS', 10, C.muted, 'semibold');
}
function counter(parent, d, size) {
  if (!d.startedOn) { addLabel(parent, 'Añade en la app la fecha en que empezasteis', 12, C.muted, 'regular', 3); return; }
  const n = daysTogether(d.startedOn, d.today);
  addLabel(parent, num(n), size, C.ink, 'bold');
  addLabel(parent, `días con ${d.partnerName}`, 12, C.muted, 'regular', 2);
}
function statusRow(parent, text, color, size = 12, lines = 2) {
  const row = parent.addStack();
  row.centerAlignContent();
  const dot = row.addStack(); dot.size = new Size(7, 7); dot.cornerRadius = 3.5; dot.backgroundColor = color;
  row.addSpacer(6);
  addLabel(row, text, size, C.ink, 'regular', lines);
}

function messageWidget(title, body) {
  const w = baseWidget();
  brand(w, false);
  w.addSpacer(8);
  addLabel(w, title, 15, C.ink, 'bold', 2);
  w.addSpacer(4);
  addLabel(w, body, 12, C.muted, 'regular', 4);
  w.addSpacer();
  return w;
}

function smallWidget(d) {
  const w = baseWidget();
  w.setPadding(14, 14, 14, 14);
  brand(w, d.stale);
  w.addSpacer();
  counter(w, d, 40);
  w.addSpacer();
  const qs = questionStatus(d);
  statusRow(w, qs.text, qs.color, 11, 2);
  return w;
}

function mediumWidget(d) {
  const w = baseWidget();
  w.setPadding(14, 16, 14, 16);
  brand(w, d.stale);
  w.addSpacer(8);
  const row = w.addStack();
  row.topAlignContent();
  const left = row.addStack(); left.layoutVertically(); left.size = new Size(104, 0);
  counter(left, d, 36);
  if (d.startedOn) {
    const an = anniversary(d.startedOn, d.today);
    left.addSpacer(4);
    addLabel(left, an === 0 ? '¡Hoy es vuestro aniversario!' : `Aniversario en ${an} días`, 11, C.a, 'semibold', 2);
  }
  row.addSpacer(12);
  const right = row.addStack(); right.layoutVertically();
  if (d.question) { addLabel(right, d.question, 13, C.ink, 'semibold', 2); right.addSpacer(6); }
  const qs = questionStatus(d);
  statusRow(right, qs.text, qs.color, 11, 1);
  right.addSpacer(3);
  statusRow(right, moodText(d), C.b, 11, 1);
  if (d.note) { right.addSpacer(3); statusRow(right, `«${d.note.text}»`, C.a, 11, 1); }
  w.addSpacer();
  return w;
}

function largeWidget(d) {
  const w = baseWidget();
  w.setPadding(16, 16, 16, 16);
  brand(w, d.stale);
  w.addSpacer(10);
  counter(w, d, 48);
  if (d.startedOn) {
    const an = anniversary(d.startedOn, d.today);
    addLabel(w, an === 0 ? '¡Hoy es vuestro aniversario!' : `Aniversario en ${an} días`, 12, C.a, 'semibold');
  }
  w.addSpacer(12);
  const q = w.addStack(); q.layoutVertically(); q.backgroundColor = C.card; q.cornerRadius = 14; q.setPadding(10, 12, 10, 12);
  addLabel(q, 'PREGUNTA DE HOY', 10, C.muted, 'semibold');
  q.addSpacer(3);
  addLabel(q, d.question || 'Abre la app para ver la pregunta de hoy', 15, C.ink, 'semibold', 3);
  q.addSpacer(6);
  const qs = questionStatus(d);
  statusRow(q, qs.text, qs.color, 12, 1);
  w.addSpacer(10);
  statusRow(w, moodText(d), C.b, 13, 2);
  w.addSpacer(10);
  if (d.note) {
    addLabel(w, `NOTA DE ${d.partnerName.toUpperCase()} · ${when(d.note.at)}`, 10, C.muted, 'semibold');
    w.addSpacer(3);
    addLabel(w, d.note.text, 14, C.ink, 'regular', 4);
  } else {
    addLabel(w, `${d.partnerName} todavía no te ha dejado ninguna nota`, 12, C.muted, 'regular', 2);
  }
  w.addSpacer();
  return w;
}

// Widgets de la pantalla de bloqueo
function accessoryWidget(d, family) {
  const w = new ListWidget();
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  const days = d.startedOn ? num(daysTogether(d.startedOn, d.today)) : '—';
  const theirs = d.answered[d.partner], mine = d.answered[d.me];
  if (family === 'accessoryCircular') {
    addLabel(w, days, 16, Color.white(), 'bold').centerAlignText();
    addLabel(w, 'días', 10, Color.white()).centerAlignText();
  } else if (family === 'accessoryInline') {
    addLabel(w, `${days} días con ${d.partnerName}`, 12, Color.white());
  } else {
    addLabel(w, `${days} días con ${d.partnerName}`, 13, Color.white(), 'bold');
    addLabel(w, theirs && !mine ? `${d.partnerName} ya ha respondido` : theirs && mine ? 'Respuestas listas' : 'Pregunta del día pendiente', 12, Color.white());
    if (d.mood[d.partner]) addLabel(w, `Está ${MOODS[d.mood[d.partner]]}`, 12, Color.white());
  }
  return w;
}

function buildWidget(d, family) {
  if (d.state === 'login') return messageWidget('Entra en tu cuenta', 'Abre Scriptable y ejecuta el script «Nosotros» para iniciar sesión.');
  if (d.state === 'offline') return messageWidget('Sin conexión', 'El widget se actualizará cuando vuelva internet.');
  if (d.state === 'nopair') return messageWidget('Conecta con tu pareja', 'Abre Nosotros y usa un código de pareja para empezar.');
  if (d.state === 'waiting') return messageWidget('Esperando a tu pareja', `Comparte el código ${d.code} desde la app.`);
  if (family && family.startsWith('accessory')) return accessoryWidget(d, family);
  if (family === 'small') return smallWidget(d);
  if (family === 'large' || family === 'extraLarge') return largeWidget(d);
  return mediumWidget(d);
}

/* ---------------- dentro de la app Scriptable ---------------- */
function loginErrorText(code) {
  if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL/.test(code)) return 'Email o contraseña incorrectos.';
  if (/TOO_MANY_ATTEMPTS/.test(code)) return 'Demasiados intentos. Espera un poco y vuelve a probar.';
  if (/USER_DISABLED/.test(code)) return 'Esta cuenta está desactivada.';
  return 'No se ha podido entrar. Revisa la conexión y vuelve a probar.';
}
async function loginPrompt() {
  let message = 'Usa el mismo email y contraseña que en la app Nosotros. La contraseña no se guarda.';
  for (;;) {
    const a = new Alert();
    a.title = 'Entrar en Nosotros';
    a.message = message;
    a.addTextField('Email');
    a.addSecureTextField('Contraseña');
    a.addAction('Entrar');
    a.addCancelAction('Cancelar');
    if ((await a.presentAlert()) === -1) return false;
    const email = a.textFieldValue(0).trim(), pass = a.textFieldValue(1);
    if (!email || !pass) { message = 'Escribe tu email y tu contraseña.'; continue; }
    try { await signIn(email, pass); return true; }
    catch (e) { message = loginErrorText(e.message); }
  }
}
async function runInApp() {
  if (!Keychain.contains(KC_TOKEN)) {
    if (!(await loginPrompt())) return;
  } else {
    const a = new Alert();
    a.title = 'Nosotros';
    a.message = 'Ya has iniciado sesión. Mantén pulsada la pantalla de inicio y añade un widget de Scriptable con este script.';
    a.addAction('Ver el widget');
    a.addDestructiveAction('Cerrar sesión');
    a.addCancelAction('Salir');
    const choice = await a.presentAlert();
    if (choice === 1) { Keychain.remove(KC_TOKEN); try { FileManager.local().remove(cachePath()); } catch (e) {} return; }
    if (choice !== 0) return;
  }
  const d = await safeLoad();
  await buildWidget(d, 'medium').presentMedium();
}

if (config.runsInWidget) {
  const d = await safeLoad();
  Script.setWidget(buildWidget(d, config.widgetFamily));
} else {
  await runInApp();
}
Script.complete();
