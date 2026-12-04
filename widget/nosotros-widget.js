// Nosotros · widget para la app Scriptable (iPhone)
// Muestra cómo está tu pareja y su último mensaje, y te deja enviarle mensajes y contarle cómo estás.
// Instrucciones: https://raikmijr2.github.io/nosotros/widget.html
//
// La primera vez, ejecuta este script dentro de Scriptable (botón ▶) para entrar con tu cuenta de Nosotros.
// Solo se guarda un token de sesión en el llavero del iPhone, nunca tu contraseña.
// El script se actualiza solo cuando hay una versión nueva publicada en la web de Nosotros.

const VERSION = 4;
const API_KEY = 'AIzaSyBjl_9oUrA649GbgXCL26UpLzAhhBlpm2c';
const PROJECT = 'nosotros-pareja-46948';
const APP_URL = 'https://raikmijr2.github.io/nosotros/';
const KC_TOKEN = 'nosotros.refreshToken';
const CACHE_FILE = 'nosotros-widget-cache.json';
const UPDATE_FILE = 'nosotros-widget-update.txt';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const REFRESH_MINUTES = 15;

const MOODS = [
  { id: 'energia', label: 'con energía', icon: 'bolt.fill' },
  { id: 'calma', label: 'en calma', icon: 'leaf.fill' },
  { id: 'cansancio', label: 'con cansancio', icon: 'moon.zzz.fill' },
  { id: 'estres', label: 'con estrés', icon: 'cloud.bolt.fill' },
  { id: 'mimos', label: 'con ganas de mimos', icon: 'heart.fill' },
];
const QUICK = ['Buenos días', 'Te echo de menos', 'Pienso en ti', '¿Cenamos esta noche?', 'Te quiero'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const C = {
  bg: Color.dynamic(new Color('#FFFFFF'), new Color('#1F1C28')),
  card: Color.dynamic(new Color('#F3F1F7'), new Color('#2B2735')),
  bubble: Color.dynamic(new Color('#FBE4ED'), new Color('#3A1E2B')),
  bubbleInk: Color.dynamic(new Color('#8E1F48'), new Color('#FFC2D8')),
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
function daysTogether(startedOn, today) { return Math.max(1, Math.round((parseDate(today) - parseDate(startedOn)) / 86400000) + 1); }
function anniversary(startedOn, today) {
  const t = parseDate(today), s = parseDate(startedOn);
  let n = new Date(t.getFullYear(), s.getMonth(), s.getDate());
  if (n < t) n = new Date(t.getFullYear() + 1, s.getMonth(), s.getDate());
  return Math.round((n - t) / 86400000);
}
function when(iso) {
  if (!iso) return '';
  const d = new Date(iso), yest = new Date(); yest.setDate(yest.getDate() - 1);
  const day = ymd(d) === ymd(new Date()) ? 'hoy' : ymd(d) === ymd(yest) ? 'ayer' : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${day}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const num = (n) => n.toLocaleString('es-ES');
const moodOf = (id) => MOODS.find((m) => m.id === id) || null;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const runUrl = (action) => `scriptable:///run/${encodeURIComponent(Script.name())}?action=${action}`;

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
  if (r.status !== 200) throw new Error((r.json && r.json.error && r.json.error.message) || 'NETWORK');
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
function fields(f) { const out = {}; Object.keys(f || {}).forEach((k) => { out[k] = val(f[k]); }); return out; }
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

// Sesión, perfil y pareja
async function context() {
  const s = await session();
  if (!s) return null;
  const user = await getDoc(`users/${s.uid}`, s.token);
  if (!user || !user.coupleId) return { s, user };
  const couple = await getDoc(`couples/${user.coupleId}`, s.token);
  if (!couple) return { s, user };
  const partner = couple.members.find((u) => u !== s.uid) || null;
  return { s, user, cid: user.coupleId, couple, partner, partnerName: partner ? (couple.names && couple.names[partner]) || 'Tu pareja' : null };
}

async function loadData() {
  const ctx = await context();
  if (!ctx) return { state: 'login' };
  if (!ctx.cid) return { state: 'nopair' };
  const base = {
    state: ctx.partner ? 'ok' : 'waiting', me: ctx.s.uid, partner: ctx.partner, partnerName: ctx.partnerName,
    startedOn: ctx.couple.startedOn || null, code: ctx.couple.code, today: ymd(new Date()),
  };
  if (!ctx.partner) return base;
  const [day, note, question] = await Promise.all([
    getDoc(`couples/${ctx.cid}/days/${base.today}`, ctx.s.token),
    latestNote(ctx.cid, ctx.partner, ctx.s.token),
    questionOfDay(base.today),
  ]);
  // Mensaje fijo elegido en Ajustes: sustituye al último mensaje de tu pareja
  const fixed = String((ctx.couple.widgetNote || {})[ctx.s.uid] || '').trim();
  return { ...base, answered: (day && day.answered) || {}, mood: (day && day.mood) || {}, note: fixed ? { text: fixed, at: null } : note, question };
}

// Acciones que se lanzan desde el widget
async function sendNote(ctx, text) {
  const r = await http('POST', `${FS}/couples/${ctx.cid}/notes`, {
    headers: { Authorization: `Bearer ${ctx.s.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: {
      from: { stringValue: ctx.s.uid },
      text: { stringValue: text },
      createdAt: { timestampValue: new Date().toISOString() },
    } }),
  });
  if (r.status !== 200) throw new Error(r.status === 0 ? 'NETWORK' : `HTTP_${r.status}`);
}
async function setMood(ctx, id) {
  const field = `mood.\`${ctx.s.uid}\``;
  const r = await http('PATCH', `${FS}/couples/${ctx.cid}/days/${ymd(new Date())}?updateMask.fieldPaths=${encodeURIComponent(field)}`, {
    headers: { Authorization: `Bearer ${ctx.s.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { mood: { mapValue: { fields: { [ctx.s.uid]: { stringValue: id } } } } } }),
  });
  if (r.status !== 200) throw new Error(r.status === 0 ? 'NETWORK' : `HTTP_${r.status}`);
}

/* ---------------- caché y actualización ---------------- */
function localPath(name) { const fm = FileManager.local(); return fm.joinPath(fm.documentsDirectory(), name); }
function saveCache(d) { try { FileManager.local().writeString(localPath(CACHE_FILE), JSON.stringify(d)); } catch (e) {} }
function readCache() {
  try { const fm = FileManager.local(), p = localPath(CACHE_FILE); return fm.fileExists(p) ? JSON.parse(fm.readString(p)) : null; }
  catch (e) { return null; }
}
async function safeLoad() {
  try {
    const d = await loadData();
    if (d.state === 'ok' || d.state === 'waiting') saveCache(d);
    return d;
  } catch (e) {
    const cached = readCache();
    if (cached) {
      cached.stale = true;
      if (cached.today !== ymd(new Date())) { cached.answered = {}; cached.mood = {}; cached.question = null; cached.today = ymd(new Date()); }
      return cached;
    }
    return { state: 'offline' };
  }
}
// Busca una versión nueva del script como mucho cada 6 horas y, si la hay, se sustituye a sí mismo
async function selfUpdate(force = false) {
  try {
    const fmL = FileManager.local(), stamp = localPath(UPDATE_FILE);
    if (!force && fmL.fileExists(stamp) && Date.now() - Number(fmL.readString(stamp)) < 6 * 3600 * 1000) return false;
    fmL.writeString(stamp, String(Date.now()));
    const src = await new Request(`${APP_URL}widget/nosotros-widget.js?t=${Date.now()}`).loadString();
    const m = src.match(/const VERSION = (\d+);/);
    if (!m || Number(m[1]) <= VERSION || !src.includes('Script.complete()')) return false;
    const path = module.filename;
    const fm = path.includes('/Mobile Documents/') ? FileManager.iCloud() : FileManager.local();
    fm.writeString(path, src);
    return true;
  } catch (e) { return false; }
}

/* ---------------- textos ---------------- */
function questionStatus(d) {
  const mine = d.answered[d.me], theirs = d.answered[d.partner];
  if (mine && theirs) return { text: 'Ya podéis ver las dos respuestas', color: C.ok };
  if (theirs) return { text: `${d.partnerName} ya ha respondido. ¡Te toca!`, color: C.a };
  if (mine) return { text: `Esperando a que responda ${d.partnerName}`, color: C.muted };
  return { text: 'Pregunta de hoy sin responder', color: C.muted };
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
  t.minimumScaleFactor = 0.7;
  return t;
}
function addSymbol(parent, name, size, color) {
  const sym = SFSymbol.named(name);
  if (!sym) return null;
  sym.applyFont(Font.systemFont(size));
  const img = parent.addImage(sym.image);
  img.imageSize = new Size(size, size);
  img.tintColor = color;
  return img;
}
function brand(parent, d) {
  const row = parent.addStack();
  row.centerAlignContent();
  const dotA = row.addStack(); dotA.size = new Size(9, 9); dotA.cornerRadius = 4.5; dotA.backgroundColor = C.a;
  row.addSpacer(2);
  const dotB = row.addStack(); dotB.size = new Size(9, 9); dotB.cornerRadius = 4.5; dotB.backgroundColor = C.b;
  row.addSpacer(5);
  addLabel(row, d && d.stale ? 'NOSOTROS · SIN CONEXIÓN' : 'NOSOTROS', 10, C.muted, 'semibold');
  row.addSpacer();
  if (d && d.startedOn) addLabel(row, `${num(daysTogether(d.startedOn, d.today))} días`, 11, C.muted, 'semibold');
}
// Bloque principal: cómo está tu pareja
function partnerMood(parent, d, iconSize, textSize) {
  const m = moodOf(d.mood[d.partner]);
  const row = parent.addStack();
  row.centerAlignContent();
  addSymbol(row, m ? m.icon : 'questionmark.circle', iconSize, m ? C.a : C.muted);
  row.addSpacer(8);
  const col = row.addStack(); col.layoutVertically();
  addLabel(col, m ? `${d.partnerName} está` : d.partnerName, 11, C.muted, 'semibold');
  addLabel(col, m ? m.label : 'aún no ha dicho cómo está', textSize, C.ink, 'bold', 2);
}
function noteBubble(parent, d, size, lines) {
  const b = parent.addStack();
  b.layoutVertically();
  b.backgroundColor = C.bubble;
  b.cornerRadius = 12;
  b.setPadding(7, 10, 7, 10);
  if (d.note) {
    addLabel(b, d.note.text, size, C.bubbleInk, 'semibold', lines);
    if (d.note.at) addLabel(b, when(d.note.at), 9, C.bubbleInk, 'regular');
  } else {
    addLabel(b, `${d.partnerName} aún no te ha enviado ningún mensaje`, size - 1, C.bubbleInk, 'regular', lines);
  }
}
function actionButton(parent, icon, label, action, width) {
  const b = parent.addStack();
  b.centerAlignContent();
  b.backgroundColor = C.card;
  b.cornerRadius = 12;
  b.setPadding(8, 10, 8, 10);
  if (width) b.size = new Size(width, 0);
  b.url = runUrl(action);
  addSymbol(b, icon, 13, C.a);
  b.addSpacer(6);
  addLabel(b, label, 12, C.ink, 'semibold');
  b.addSpacer();
  return b;
}

function messageWidget(title, body) {
  const w = baseWidget();
  brand(w, null);
  w.addSpacer(8);
  addLabel(w, title, 15, C.ink, 'bold', 2);
  w.addSpacer(4);
  addLabel(w, body, 12, C.muted, 'regular', 4);
  w.addSpacer();
  return w;
}

// Pequeño: al tocarlo se abre el menú para enviar mensaje o cambiar tu ánimo
function smallWidget(d) {
  const w = baseWidget();
  w.setPadding(12, 12, 12, 12);
  w.url = runUrl('menu');
  brand(w, d);
  w.addSpacer(8);
  partnerMood(w, d, 24, 13);
  w.addSpacer(6);
  noteBubble(w, d, 11, 2);
  w.addSpacer();
  return w;
}

function mediumWidget(d) {
  const w = baseWidget();
  w.setPadding(12, 14, 12, 14);
  brand(w, d);
  w.addSpacer(8);
  const row = w.addStack();
  row.topAlignContent();
  const left = row.addStack(); left.layoutVertically();
  partnerMood(left, d, 26, 14);
  left.addSpacer(6);
  noteBubble(left, d, 12, 2);
  row.addSpacer(10);
  const right = row.addStack(); right.layoutVertically();
  actionButton(right, 'paperplane.fill', 'Mensaje', 'message', 112);
  right.addSpacer(6);
  actionButton(right, 'face.smiling', 'Mi ánimo', 'mood', 112);
  right.addSpacer(6);
  const myMood = moodOf(d.mood[d.me]);
  addLabel(right, myMood ? `Tú: ${myMood.label}` : 'Aún no has dicho cómo estás', 10, C.muted, 'regular', 2);
  w.addSpacer();
  return w;
}

function largeWidget(d) {
  const w = baseWidget();
  w.setPadding(16, 16, 16, 16);
  brand(w, d);
  w.addSpacer(12);
  partnerMood(w, d, 34, 18);
  w.addSpacer(10);
  noteBubble(w, d, 14, 4);
  w.addSpacer(10);
  const q = w.addStack(); q.layoutVertically(); q.backgroundColor = C.card; q.cornerRadius = 12; q.setPadding(8, 10, 8, 10);
  addLabel(q, 'PREGUNTA DE HOY', 9, C.muted, 'semibold');
  addLabel(q, d.question || 'Abre la app para verla', 13, C.ink, 'semibold', 2);
  const qs = questionStatus(d);
  addLabel(q, qs.text, 11, qs.color, 'regular');
  if (d.startedOn) {
    w.addSpacer(6);
    const an = anniversary(d.startedOn, d.today);
    addLabel(w, an === 0 ? '¡Hoy es vuestro aniversario!' : `Aniversario en ${an} días`, 11, C.a, 'semibold');
  }
  w.addSpacer();
  const btns = w.addStack();
  actionButton(btns, 'paperplane.fill', `Mensaje a ${d.partnerName}`, 'message');
  btns.addSpacer(8);
  actionButton(btns, 'face.smiling', 'Mi ánimo', 'mood');
  return w;
}

// Widgets de la pantalla de bloqueo: solo el último mensaje de tu pareja
function accessoryWidget(d, family) {
  const w = new ListWidget();
  w.url = runUrl('menu');
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  const text = d.note ? d.note.text : `Sin mensajes de ${d.partnerName}`;
  if (family === 'accessoryCircular') {
    const t = addLabel(w, text, 11, Color.white(), 'semibold', 4);
    t.minimumScaleFactor = 0.5;
    t.centerAlignText();
  } else if (family === 'accessoryInline') {
    addLabel(w, text, 12, Color.white());
  } else {
    const t = addLabel(w, text, 15, Color.white(), 'semibold', 3);
    t.minimumScaleFactor = 0.6;
  }
  return w;
}

function buildWidget(d, family) {
  if (d.state === 'login') return messageWidget('Entra en tu cuenta', 'Abre Scriptable, toca este script y pulsa ▶ para iniciar sesión.');
  if (d.state === 'offline') return messageWidget('Sin conexión', 'El widget se actualizará cuando vuelva internet.');
  if (d.state === 'nopair') return messageWidget('Conecta con tu pareja', 'Abre Nosotros y usa un código de pareja para empezar.');
  if (d.state === 'waiting') return messageWidget('Esperando a tu pareja', `Comparte el código ${d.code} desde la app.`);
  if (family && family.startsWith('accessory')) return accessoryWidget(d, family);
  if (family === 'small') return smallWidget(d);
  if (family === 'large' || family === 'extraLarge') return largeWidget(d);
  return mediumWidget(d);
}

/* ---------------- dentro de la app Scriptable ---------------- */
async function notice(title, message) {
  const a = new Alert();
  a.title = title;
  a.message = message;
  a.addAction('Vale');
  await a.presentAlert();
}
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
    try { await signIn(email, pass); return true; } catch (e) { message = loginErrorText(e.message); }
  }
}
async function readyContext() {
  let ctx;
  try { ctx = await context(); } catch (e) { await notice('Sin conexión', 'Revisa internet y vuelve a probar.'); return null; }
  if (!ctx) { if (!(await loginPrompt())) return null; ctx = await context(); }
  if (!ctx || !ctx.cid) { await notice('Conecta con tu pareja', 'Abre Nosotros y usa un código de pareja para empezar.'); return null; }
  if (!ctx.partner) { await notice('Esperando a tu pareja', `Comparte el código ${ctx.couple.code} desde la app.`); return null; }
  return ctx;
}
async function messageFlow(ctx) {
  let hint = 'Elige uno rápido o escribe el tuyo. Lo verá en su widget y en la app.';
  for (;;) {
    const a = new Alert();
    a.title = `Mensaje para ${ctx.partnerName}`;
    a.message = hint;
    a.addTextField('Escribe tu mensaje');
    a.addAction('Enviar lo que he escrito');
    QUICK.forEach((q) => a.addAction(q));
    a.addCancelAction('Cancelar');
    const i = await a.presentAlert();
    if (i === -1) return;
    const text = (i === 0 ? a.textFieldValue(0) : QUICK[i - 1]).trim().slice(0, 280);
    if (!text) { hint = 'Escribe algo antes de enviar, o elige uno rápido.'; continue; }
    try { await sendNote(ctx, text); await notice('Enviado', `${ctx.partnerName} lo verá en su widget y en la app.`); }
    catch (e) { await notice('No se ha enviado', 'Revisa la conexión y vuelve a probar.'); }
    return;
  }
}
async function moodFlow(ctx) {
  const a = new Alert();
  a.title = '¿Cómo estás?';
  a.message = `${ctx.partnerName} lo verá en su widget y en la app.`;
  MOODS.forEach((m) => a.addAction(cap(m.label)));
  a.addCancelAction('Cancelar');
  const i = await a.presentSheet();
  if (i === -1) return;
  try { await setMood(ctx, MOODS[i].id); await notice('Hecho', `${ctx.partnerName} verá que estás ${MOODS[i].label}.`); }
  catch (e) { await notice('No se ha guardado', 'Revisa la conexión y vuelve a probar.'); }
}
async function menuFlow(ctx) {
  const a = new Alert();
  a.title = 'Nosotros';
  a.addAction(`Enviar un mensaje a ${ctx.partnerName}`);
  a.addAction('Decir cómo estoy');
  a.addAction('Ver el widget');
  a.addAction('Abrir Nosotros');
  a.addDestructiveAction('Cerrar sesión');
  a.addCancelAction('Salir');
  const i = await a.presentSheet();
  if (i === 0) return messageFlow(ctx);
  if (i === 1) return moodFlow(ctx);
  if (i === 2) { const d = await safeLoad(); return buildWidget(d, 'medium').presentMedium(); }
  if (i === 3) return Safari.open(APP_URL);
  if (i === 4) { Keychain.remove(KC_TOKEN); try { FileManager.local().remove(localPath(CACHE_FILE)); } catch (e) {} return notice('Sesión cerrada', 'Vuelve a tocar ▶ para entrar con otra cuenta.'); }
}
async function runInApp() {
  if (await selfUpdate(true)) {
    await notice('Widget actualizado', 'Hay una versión nueva. Vuelve a tocar ▶ para usarla.');
    return;
  }
  const action = (args.queryParameters && args.queryParameters.action) || '';
  const firstTime = !Keychain.contains(KC_TOKEN);
  const ctx = await readyContext();
  if (!ctx) return;
  if (action === 'message') return messageFlow(ctx);
  if (action === 'mood') return moodFlow(ctx);
  if (firstTime) {
    await notice('¡Listo!', 'Ya has entrado. Ahora añade un widget de Scriptable a la pantalla de inicio y elige este script.');
    const d = await safeLoad();
    return buildWidget(d, 'medium').presentMedium();
  }
  return menuFlow(ctx);
}

if (config.runsInWidget) {
  await selfUpdate();
  const d = await safeLoad();
  Script.setWidget(buildWidget(d, config.widgetFamily));
} else {
  await runInApp();
}
Script.complete();
