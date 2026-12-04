// Nosotros: app de pareja con cuentas reales y sincronización entre los dos móviles (Firebase).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, sendPasswordResetEmail,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  initializeFirestore, getFirestore, persistentLocalCache, doc, getDoc, setDoc, updateDoc, addDoc,
  deleteDoc, collection, query, orderBy, limit, onSnapshot, serverTimestamp, arrayUnion, arrayRemove, writeBatch,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

/* ================= contenido ================= */
const QUESTIONS = [
  '¿Qué momento de este año repetirías mañana mismo?', '¿Qué canción te recuerda a lo vuestro?',
  '¿Cuál es tu domingo perfecto?', '¿Qué os gustaría aprender en pareja?',
  '¿Qué fue lo primero que te llamó la atención de tu pareja?', '¿Qué pequeño detalle de tu pareja te alegra el día?',
  '¿A qué sitio volverías ahora mismo en pareja?', '¿Qué plan te apetece hacer este mes?',
  '¿Qué comida te recuerda a una cita?', '¿Qué es lo más bonito que te han dicho esta semana?',
  'Si mañana no tuvierais obligaciones, ¿qué haríais?', '¿Qué costumbre vuestra no querrías perder nunca?',
  '¿Qué gesto hace que sientas más cariño?', '¿Cuál ha sido vuestra mejor escapada?',
  '¿Qué película pondrías esta noche para ver en pareja?', '¿En qué te ha ayudado tu pareja últimamente?',
  '¿Qué sueño te gustaría cumplir en los próximos cinco años?', '¿Qué cosa de tu pareja te hace reír siempre?',
  '¿Cuál es tu recuerdo favorito de vuestra primera cita?', '¿Qué harías con un fin de semana sorpresa?',
  '¿Qué te relaja después de un día largo?', '¿Qué tradición os gustaría crear?',
  '¿Qué es lo que más valoras de vuestra relación?', '¿Qué viaje haríais si el dinero no importara?',
  '¿Qué canción le dedicarías hoy a tu pareja?', '¿Cuál es tu forma favorita de pasar una tarde de lluvia?',
  '¿Qué te gustaría que tu pareja supiera de ti y aún no sabe?', '¿Qué reto te gustaría superar este año?',
  '¿Qué es lo que mejor se os da en equipo?', '¿Qué olor te recuerda a tu pareja?',
  '¿Qué cita os falta por tener?', '¿Qué cosa pequeña te hizo feliz esta semana?',
  '¿Cómo sería vuestra casa ideal?', '¿Qué serie o libro te gustaría compartir?',
  '¿Qué recuerdas de cuando os conocisteis?', '¿Qué te gustaría celebrar más a menudo?',
  '¿Qué plato os gustaría cocinar en pareja?', '¿En qué momento sentiste que esto iba en serio?',
  '¿Qué es lo más valiente que has hecho?', '¿Qué te gustaría hacer en vuestro próximo aniversario?',
  '¿Qué foto vuestra es tu favorita y por qué?', '¿Qué consejo le darías a tu yo de hace cinco años?',
  '¿Qué es lo que más echas de menos cuando no os veis?', '¿Qué actividad nueva te apetece probar?',
  '¿Qué sitio de tu ciudad te gustaría enseñar a tu pareja?', '¿Cómo sería para ti un día perfecto en pareja?',
  '¿Qué te cuesta pedir y te gustaría pedir más?', '¿Cuál es tu manera favorita de recibir cariño?',
  '¿Qué meta compartida os haría ilusión?', '¿Qué recuerdo de tu infancia te gustaría contar?',
  '¿Qué hace tu pareja mejor que nadie?', '¿Qué música pondrías en un viaje largo en coche?',
  '¿Qué te gustaría agradecer hoy a tu pareja?', '¿Qué plan barato os encanta?',
  '¿Qué haríais en una noche sin móviles?', '¿Qué lugar del mundo te da paz?',
  '¿Qué has descubierto este año de tu pareja?', '¿Qué te ilusiona de los próximos meses?',
  '¿Qué canción bailarías ahora mismo?', '¿Qué es lo primero que haríais si os tocara la lotería?',
];
const MOODS = [
  { id: 'energia', label: 'Con energía' }, { id: 'calma', label: 'En calma' },
  { id: 'cansancio', label: 'Con cansancio' }, { id: 'estres', label: 'Con estrés' },
  { id: 'mimos', label: 'Con ganas de mimos' },
];
const TOT = [
  ['Playa', 'Montaña'], ['Peli en casa', 'Cine'], ['Dulce', 'Salado'], ['Madrugar', 'Trasnochar'],
  ['Pizza', 'Sushi'], ['Viaje improvisado', 'Viaje planeado'], ['Perros', 'Gatos'], ['Mensajes', 'Llamadas'],
];
const QUIZ = [
  { self: '¿Qué pedirías para cenar?', other: '¿Qué pediría {p} para cenar?', o: ['Pizza', 'Sushi', 'Tortilla de patatas', 'Ramen'] },
  { self: 'Con un día libre, prefieres…', other: 'Con un día libre, {p} prefiere…', o: ['Dormir hasta tarde', 'Hacer deporte', 'Quedar con amigos', 'Una tarde de series'] },
  { self: '¿Qué te da más miedo?', other: '¿Qué le da más miedo a {p}?', o: ['Las alturas', 'Los bichos', 'Hablar en público', 'Las pelis de terror'] },
  { self: '¿Cuál es tu destino soñado?', other: '¿Cuál es el destino soñado de {p}?', o: ['Japón', 'Islandia', 'México', 'Nueva York'] },
  { self: 'En un mal día, necesitas…', other: 'En un mal día, {p} necesita…', o: ['Mimos', 'Espacio', 'Comida rica', 'Risas'] },
  { self: '¿Qué prefieres para una cita?', other: '¿Qué prefiere {p} para una cita?', o: ['Cena tranquila', 'Plan de aventura', 'Sofá y peli', 'Concierto o fiesta'] },
  { self: '¿A qué hora del día estás mejor?', other: '¿A qué hora del día está mejor {p}?', o: ['Por la mañana', 'A mediodía', 'Por la tarde', 'De noche'] },
];
const IDEAS = [
  ['Picnic al atardecer', 'Fuera · barato'], ['Clase de cerámica', 'Fuera · experiencia'],
  ['Cocinar una receta que no conocéis', 'En casa'], ['Ruta en bici y desayuno por el camino', 'Fuera · activo'],
  ['Maratón de pelis de cuando erais peques', 'En casa'], ['Ver amanecer desde un mirador', 'Fuera · barato'],
  ['Escape room', 'Fuera · experiencia'], ['Karaoke en el salón', 'En casa'],
  ['Museo por la tarde y café después', 'Fuera · tranquilo'], ['Cena sorpresa: cada uno cocina un plato', 'En casa'],
  ['Concierto pequeño en un bar', 'Fuera · noche'], ['Escribiros una carta y leerla en voz alta', 'En casa · barato'],
  ['Mercadillo y vermut', 'Fuera · barato'], ['Noche de juegos de mesa', 'En casa'],
  ['Excursión a un pueblo que no conocéis', 'Fuera · día entero'], ['Spa casero con velas y música', 'En casa'],
];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/* ================= Firebase ================= */
const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
let db;
try { db = initializeFirestore(fbApp, { localCache: persistentLocalCache() }); }
catch (e) { db = getFirestore(fbApp); }

/* ================= estado ================= */
const st = {
  booting: true, user: null, profile: undefined, needName: false,
  couple: null, coupleId: null,
  today: todayStr(), day: {}, myAnswer: null, partnerAnswer: null,
  notes: [], plans: [], games: {}, history: null,
  tab: 'hoy', authMode: 'signup', game: null,
  totDraft: [], quizDraft: [], quizReveal: false, idea: Math.floor(Math.random() * IDEAS.length),
  busy: false, errs: {}, historyLoading: false,
};
let pendingName = null;
let unsubProfile = null, unsubCouple = null, dataUnsubs = [], dataFor = null;

/* ================= utilidades ================= */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function pad(n) { return String(n).padStart(2, '0'); }
function ymd(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function todayStr() { return ymd(new Date()); }
function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return ymd(d); }
function dayNumber(s) { const [y, m, d] = s.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
function fmtDate(s) { const d = parseDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
function questionFor(date) { const n = QUESTIONS.length; const i = ((dayNumber(date) % n) + n) % n; return { i, text: QUESTIONS[i] }; }
const ordinal = (n) => (n === 1 || n === 3 ? `${n}.er` : `${n}.º`);
function timeOf(ts) {
  if (!ts || !ts.toDate) return '';
  const d = ts.toDate();
  const day = ymd(d) === st.today ? 'hoy' : ymd(d) === addDays(st.today, -1) ? 'ayer' : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${day}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const me = () => st.user && st.user.uid;
const partner = () => (st.couple ? st.couple.members.find((u) => u !== me()) : null);
const slot = (uid) => (st.couple && st.couple.members[1] === uid ? 'b' : 'a');
const nameOf = (uid) => esc((st.couple && st.couple.names && st.couple.names[uid]) || 'Tu pareja');
const initial = (uid) => nameOf(uid).trim().charAt(0).toUpperCase() || '?';
const moodLabel = (id) => (MOODS.find((m) => m.id === id) || {}).label;
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

let toastTimer;
function toast(msg, bad = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('bad', bad);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}
function friendlyError(e) {
  const code = (e && e.code) || '';
  const map = {
    'auth/email-already-in-use': 'Ya hay una cuenta con ese email. Entra en lugar de crear otra.',
    'auth/invalid-email': 'Ese email no es válido.',
    'auth/weak-password': 'La contraseña necesita al menos 6 caracteres.',
    'auth/invalid-credential': 'Email o contraseña incorrectos.',
    'auth/wrong-password': 'Email o contraseña incorrectos.',
    'auth/user-not-found': 'Email o contraseña incorrectos.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un poco y vuelve a probar.',
    'auth/network-request-failed': 'No hay conexión. Revisa internet y vuelve a probar.',
    'permission-denied': 'No tienes permiso para hacer eso.',
    'unavailable': 'No hay conexión. Se guardará cuando vuelva internet.',
  };
  return map[code] || 'Algo ha fallado. Vuelve a probar.';
}
// Los errores viven en el estado para que no se borren cuando la pantalla se redibuja
function showErr(sel, msg) {
  const id = sel.replace('#', '');
  st.errs[id] = msg;
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.hidden = false; }
}
const errP = (id) => `<p class="err" id="${id}" ${st.errs[id] ? '' : 'hidden'}>${esc(st.errs[id] || '')}</p>`;

/* ================= sesión y datos ================= */
onAuthStateChanged(auth, async (user) => {
  st.user = user;
  st.booting = false;
  stopAll();
  if (!user) { st.profile = undefined; render(); return; }
  st.profile = undefined;
  render();
  unsubProfile = onSnapshot(doc(db, 'users', user.uid), async (snap) => {
    if (!snap.exists()) {
      if (snap.metadata.fromCache && !pendingName) return; // espera a la respuesta del servidor
      if (pendingName) {
        const name = pendingName; pendingName = null;
        try { await setDoc(doc(db, 'users', user.uid), { name, coupleId: null, createdAt: serverTimestamp() }); }
        catch (e) { toast(friendlyError(e), true); }
        return;
      }
      st.profile = null; st.needName = true; render(); return;
    }
    st.needName = false;
    st.profile = snap.data();
    watchCouple(st.profile.coupleId || null);
    render();
  }, (e) => { toast(friendlyError(e), true); });
});

function watchCouple(cid) {
  if (cid === st.coupleId && unsubCouple) return;
  if (unsubCouple) { unsubCouple(); unsubCouple = null; }
  stopData();
  st.coupleId = cid; st.couple = null;
  if (!cid) return;
  unsubCouple = onSnapshot(doc(db, 'couples', cid), (snap) => {
    st.couple = snap.exists() ? snap.data() : null;
    if (st.couple && st.couple.members.length === 2) startData(cid);
    render();
  }, (e) => {
    // Ya no eres miembro de esa pareja (saliste o se borró): vuelves a la pantalla de emparejar
    if (e.code === 'permission-denied' && me()) {
      updateDoc(doc(db, 'users', me()), { coupleId: null }).catch(() => {});
      return;
    }
    toast(friendlyError(e), true);
  });
}

function startData(cid) {
  if (dataFor === cid + st.today) return;
  stopData();
  dataFor = cid + st.today;
  st.day = {}; st.myAnswer = null; st.partnerAnswer = null; st.history = null;
  const col = (name) => collection(db, 'couples', cid, name);
  const fail = (e) => console.warn(e);
  dataUnsubs.push(onSnapshot(doc(db, 'couples', cid, 'days', st.today), (s) => {
    st.day = s.exists() ? s.data() : {};
    refreshAnswers();
    render();
  }, fail));
  dataUnsubs.push(onSnapshot(query(col('notes'), orderBy('createdAt', 'desc'), limit(30)), (s) => {
    st.notes = s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
    render();
  }, fail));
  dataUnsubs.push(onSnapshot(query(col('plans'), orderBy('createdAt', 'desc')), (s) => {
    st.plans = s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
    render();
  }, fail));
  dataUnsubs.push(onSnapshot(col('games'), (s) => {
    st.games = {};
    s.docs.forEach((d) => { st.games[d.id] = d.data(); });
    render();
  }, fail));
}
function stopData() { dataUnsubs.forEach((u) => u()); dataUnsubs = []; dataFor = null; }
function stopAll() {
  stopData();
  if (unsubProfile) { unsubProfile(); unsubProfile = null; }
  if (unsubCouple) { unsubCouple(); unsubCouple = null; }
  st.couple = null; st.coupleId = null;
}

const answerRef = (date, uid) => doc(db, 'couples', st.coupleId, 'answers', `${date}_${uid}`);
async function refreshAnswers(attempt = 0) {
  const answered = st.day.answered || {};
  const m = me(), p = partner(), date = st.today;
  try {
    if (answered[m] && st.myAnswer === null) {
      const s = await getDoc(answerRef(date, m));
      if (date === st.today && s.exists()) st.myAnswer = s.data().text;
    }
    if (answered[m] && p && answered[p] && st.partnerAnswer === null) {
      const s = await getDoc(answerRef(date, p));
      if (date === st.today && s.exists()) st.partnerAnswer = s.data().text;
    }
  } catch (e) {
    // Puede fallar si tu respuesta aún no ha llegado al servidor: se reintenta
    if (attempt < 4) setTimeout(() => refreshAnswers(attempt + 1), 1500 * (attempt + 1));
  }
  render();
}
async function loadHistory() {
  if (st.history !== null || !st.coupleId) return;
  st.history = [];
  st.historyLoading = true;
  const m = me(), p = partner(), out = [];
  for (let i = 1; i <= 10; i++) {
    const date = addDays(st.today, -i);
    try {
      const d = await getDoc(doc(db, 'couples', st.coupleId, 'days', date));
      const ans = d.exists() ? d.data().answered || {} : {};
      if (ans[m] && ans[p]) {
        const [a, b] = await Promise.all([getDoc(answerRef(date, m)), getDoc(answerRef(date, p))]);
        out.push({ date, q: questionFor(date).text, mine: a.data()?.text, theirs: b.data()?.text });
      }
    } catch (e) { console.warn(e); }
  }
  st.history = out;
  st.historyLoading = false;
  render();
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayStr() !== st.today) {
    st.today = todayStr();
    if (st.couple && st.couple.members.length === 2) startData(st.coupleId);
    render();
  }
});

/* ================= pantallas ================= */
function render() {
  const app = $('#app');
  // Conserva lo que se está escribiendo aunque lleguen cambios en tiempo real
  const keep = {};
  app.querySelectorAll('input[id], textarea[id]').forEach((el) => { if (el.type !== 'radio' && el.type !== 'checkbox') keep[el.id] = el.value; });
  const active = document.activeElement && document.activeElement.id;
  let selStart = null, selEnd = null;
  try { if (active) { selStart = document.activeElement.selectionStart; selEnd = document.activeElement.selectionEnd; } } catch (e) {}

  app.innerHTML = screenHTML();

  Object.entries(keep).forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v; });
  if (active) {
    const el = document.getElementById(active);
    if (el) { el.focus({ preventScroll: true }); try { if (selStart !== null) el.setSelectionRange(selStart, selEnd); } catch (e) {} }
  }
  if (me()) {
    const s = slot(me());
    app.style.setProperty('--me', `var(--${s})`);
    app.style.setProperty('--me-soft', `var(--${s}-soft)`);
    app.style.setProperty('--me-ink', `var(--${s}-ink)`);
  }
}

function screenHTML() {
  if (st.booting) return splash();
  if (!st.user) return authHTML();
  if (st.needName) return nameHTML();
  if (st.profile === undefined) return splash();
  if (!st.profile.coupleId) return pairHTML();
  if (!st.couple) return splash();
  if (st.couple.members.length < 2) return waitingHTML();
  return mainHTML();
}
const splash = () => '<div class="splash"><div class="logo" aria-hidden="true"><i></i><i></i></div><p>Cargando…</p></div>';

function authHTML() {
  const up = st.authMode === 'signup';
  return `<main class="solo">
    <div class="brand"><div class="logo" aria-hidden="true"><i></i><i></i></div><h1>Nosotros</h1>
      <p>Vuestra app de pareja: una pregunta cada día, juegos y planes compartidos.</p></div>
    <div class="seg" role="tablist">
      <button class="${up ? 'on' : ''}" data-auth="signup" role="tab" aria-selected="${up}">Crear cuenta</button>
      <button class="${up ? '' : 'on'}" data-auth="login" role="tab" aria-selected="${!up}">Entrar</button>
    </div>
    <form id="authForm" class="card form" novalidate>
      ${up ? '<label class="field" for="authName">Tu nombre<input type="text" id="authName" maxlength="30" autocomplete="given-name" placeholder="Eric"></label>' : ''}
      <label class="field" for="authEmail">Email<input type="email" id="authEmail" autocomplete="email" inputmode="email" autocapitalize="off" placeholder="tu@email.com"></label>
      <label class="field" for="authPass">Contraseña<input type="password" id="authPass" autocomplete="${up ? 'new-password' : 'current-password'}" placeholder="${up ? 'Mínimo 6 caracteres' : ''}"></label>
      ${errP('authErr')}
      <button class="btn primary block" type="submit" ${st.busy ? 'disabled' : ''}>${up ? 'Crear cuenta' : 'Entrar'}</button>
      ${up ? '' : '<button class="link" type="button" data-act="reset-pass">He olvidado la contraseña</button>'}
    </form>
    <p class="muted">Cada uno crea su cuenta en su móvil. Después conectáis las dos con un código.</p>
  </main>`;
}

function nameHTML() {
  return `<main class="solo"><form id="nameForm" class="card form" novalidate>
    <h2 class="q-big">¿Cómo te llamas?</h2>
    <label class="field" for="nameOnly">Tu nombre<input type="text" id="nameOnly" maxlength="30"></label>
    ${errP('nameErr')}
    <button class="btn primary block" type="submit">Continuar</button>
  </form></main>`;
}

function pairHTML() {
  return `<main class="solo">
    <div class="brand"><h1 class="q-big">Hola, ${esc(st.profile.name)}</h1><p>Conecta tu cuenta con la de tu pareja. Solo uno de los dos crea el código.</p></div>
    <section class="card">
      <h3>Crear código de pareja</h3>
      <p class="muted">Te damos un código para que tu pareja lo escriba en su app.</p>
      <label class="field" for="startDate">Fecha en que empezasteis (opcional)<input type="date" id="startDate" max="${st.today}"></label>
      ${errP('pairErr')}
      <button class="btn primary block" data-act="create-couple" ${st.busy ? 'disabled' : ''}>Crear código</button>
    </section>
    <form class="card" id="joinForm" novalidate>
      <h3>Tengo un código</h3>
      <div class="inline-form"><input type="text" id="joinCode" class="code-input" maxlength="7" autocapitalize="characters" autocomplete="off" placeholder="K7P29Q" aria-label="Código de pareja">
      <button class="btn primary small" type="submit" ${st.busy ? 'disabled' : ''}>Unirme</button></div>
      ${errP('joinErr')}
    </form>
    <button class="link" data-act="signout">Cerrar sesión</button>
  </main>`;
}

function waitingHTML() {
  return `<main class="solo">
    <div class="brand"><h1 class="q-big">Invita a tu pareja</h1><p>Que se cree una cuenta en Nosotros y escriba este código en «Tengo un código».</p></div>
    <section class="card">
      <span class="eyebrow">Vuestro código</span>
      <div class="row between"><span class="code" id="pairCode">${esc(st.couple.code)}</span></div>
      <button class="btn primary block" data-act="share-code">Compartir código</button>
      <span class="pulse">Esperando a que se una…</span>
    </section>
    ${leaveCard('Si prefieres usar otro código, sal de esta pareja y empieza de nuevo.')}
    <button class="link" data-act="signout">Cerrar sesión</button>
  </main>`;
}
const leaveCard = (text) => `<section class="card">
    <p class="muted">${text}</p>
    <button class="btn danger block" data-act="leave">${st.leaveArmed ? 'Toca otra vez para salir' : 'Salir de esta pareja'}</button>
  </section>`;

function mainHTML() {
  const screens = { hoy: hoyHTML, preguntas: preguntasHTML, juegos: juegosHTML, planes: planesHTML, ajustes: ajustesHTML };
  const p = partner();
  return `<header class="head">
      <div class="avatars" aria-hidden="true"><div class="av ${slot(me())}">${initial(me())}</div><div class="av ${slot(p)}">${initial(p)}</div></div>
      <div class="head-text"><h1>Tú y ${nameOf(p)}</h1><p>${st.couple.startedOn ? `Día ${daysTogether()} de vuestra historia` : 'Cuenta conectada'}</p></div>
      <button class="icon-btn" data-go="ajustes" aria-label="Ajustes"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg></button>
    </header>
    <main>${screens[st.tab]()}</main>
    <nav class="tabs" aria-label="Secciones">
      ${tabBtn('hoy', 'Hoy', '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>')}
      ${tabBtn('preguntas', 'Preguntas', '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/><path d="M10 10a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2M12 15.5v.1"/>')}
      ${tabBtn('juegos', 'Juegos', '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>')}
      ${tabBtn('planes', 'Planes', '<path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')}
    </nav>`;
}
const tabBtn = (id, label, path) => `<button data-tab="${id}" class="${st.tab === id ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>${label}</button>`;

function daysTogether() {
  const t = parseDate(st.today), s = parseDate(st.couple.startedOn);
  return Math.max(1, Math.round((t - s) / 86400000) + 1);
}
function anniversary() {
  const t = parseDate(st.today), s = parseDate(st.couple.startedOn);
  let n = new Date(t.getFullYear(), s.getMonth(), s.getDate());
  if (n < t) n = new Date(t.getFullYear() + 1, s.getMonth(), s.getDate());
  return { days: Math.round((n - t) / 86400000), years: Math.max(1, n.getFullYear() - s.getFullYear()) };
}

function hoyHTML() {
  const m = me(), p = partner(), answered = st.day.answered || {}, mood = st.day.mood || {};
  const q = questionFor(st.today);
  const received = st.notes.find((n) => n.from === p);
  const next = st.plans.find((x) => !x.done);
  let counter;
  if (st.couple.startedOn) {
    const an = anniversary();
    counter = `<section class="card counter">
      <span class="eyebrow">Vuestra historia · desde el ${fmtDate(st.couple.startedOn)}</span>
      <div class="big"><span class="num">${daysTogether().toLocaleString('es-ES')}</span><span class="unit">días</span></div>
      <div class="counter-foot"><span>${an.days === 0 ? 'Hoy es vuestro aniversario' : `Aniversario en <b>${an.days}</b> días`}</span><span class="pill">${ordinal(an.years)} aniversario</span></div>
    </section>`;
  } else {
    counter = `<section class="card counter"><span class="eyebrow">Vuestra historia</span>
      <p class="q-text">Añade la fecha en que empezasteis para ver los días y la cuenta atrás del aniversario.</p>
      <button class="link" data-go="ajustes">Añadir fecha</button></section>`;
  }
  return `${counter}
  <section class="card">
    <span class="eyebrow">Pregunta del día</span>
    <p class="q-text">${esc(q.text)}</p>
    <div class="who">
      <span><i class="dot ${slot(m)}"></i>Tú: ${answered[m] ? 'respondida' : 'pendiente'}</span>
      <span><i class="dot ${slot(p)}"></i>${nameOf(p)}: ${answered[p] ? 'respondida' : 'pendiente'}</span>
    </div>
    <button class="btn primary block" data-tab="preguntas">${answered[m] ? (answered[p] ? 'Ver respuestas' : 'Ver tu respuesta') : 'Responder'}</button>
  </section>
  <section class="card">
    <h3>¿Cómo estás hoy?</h3>
    <div class="chips">${MOODS.map((x) => `<button class="chip-btn ${mood[m] === x.id ? 'on' : ''}" data-mood="${x.id}">${x.label}</button>`).join('')}</div>
    <p class="muted"><i class="dot ${slot(p)}"></i> ${nameOf(p)}: <b>${mood[p] ? moodLabel(mood[p]).toLowerCase() : 'aún no lo ha dicho'}</b></p>
  </section>
  <section class="card">
    <h3>Notas</h3>
    ${received ? `<div class="note ${slot(p)}"><span>${esc(received.text)}</span><small>${nameOf(p)} · ${timeOf(received.createdAt)}</small></div>` : `<p class="muted">${nameOf(p)} todavía no te ha dejado ninguna nota.</p>`}
    <form class="inline-form" id="noteForm" novalidate>
      <input type="text" id="noteInput" maxlength="280" placeholder="Escribe algo a ${nameOf(p)}" aria-label="Nota para ${nameOf(p)}">
      <button class="btn primary small" type="submit">Enviar</button>
    </form>
    ${errP('noteErr')}
  </section>
  ${next ? `<section class="card"><div class="row between"><span class="eyebrow">Próximo plan</span><button class="link" data-tab="planes">Ver todos</button></div><p class="q-text">${esc(next.text)}</p></section>` : ''}`;
}

function bubble(uid, text) {
  return `<div class="bubble ${slot(uid)}"><span class="by"><i class="dot ${slot(uid)}"></i>${uid === me() ? 'Tú' : nameOf(uid)}</span><span>${esc(text)}</span></div>`;
}
function preguntasHTML() {
  loadHistory();
  const m = me(), p = partner(), answered = st.day.answered || {};
  const q = questionFor(st.today);
  let body;
  if (!answered[m]) {
    body = `${answered[p]
      ? `<div class="bubble ${slot(p)} locked"><span class="by"><i class="dot ${slot(p)}"></i>${nameOf(p)}</span><span class="blur">Respuesta oculta hasta que contestes tú también</span><span class="lock">Se desbloquea cuando respondas</span></div>`
      : `<p class="muted">${nameOf(p)} todavía no ha respondido. Veréis las dos respuestas cuando contestéis.</p>`}
      <form id="answerForm" class="form" novalidate>
        <label class="field" for="answerInput">Tu respuesta</label>
        <textarea id="answerInput" maxlength="1000" placeholder="Solo la verá ${nameOf(p)}"></textarea>
        ${errP('answerErr')}
        <button class="btn primary block" type="submit" ${st.busy ? 'disabled' : ''}>Enviar respuesta</button>
      </form>`;
  } else if (!answered[p]) {
    body = `${st.myAnswer !== null ? bubble(m, st.myAnswer) : ''}
      <div class="bubble ${slot(p)} wait"><span class="by"><i class="dot ${slot(p)}"></i>${nameOf(p)}</span><span>Todavía no ha respondido. Lo verás aquí en cuanto lo haga.</span></div>`;
  } else {
    body = `${st.myAnswer !== null ? bubble(m, st.myAnswer) : ''}${st.partnerAnswer !== null ? bubble(p, st.partnerAnswer) : '<p class="muted">Cargando su respuesta…</p>'}
      <p class="muted">Mañana llega una pregunta nueva.</p>`;
  }
  const hist = st.history === null || st.historyLoading
    ? '<p class="muted">Cargando…</p>'
    : !st.history.length
    ? '<p class="muted">Cuando respondáis los dos, las preguntas de días anteriores aparecerán aquí.</p>'
    : st.history.map((h, i) => `<div class="hist ${i ? '' : 'first'}"><span class="eyebrow">${fmtDate(h.date)}</span><p class="q">${esc(h.q)}</p>${bubble(m, h.mine)}${bubble(p, h.theirs)}</div>`).join('');
  return `<section class="card">
      <span class="eyebrow">Pregunta de hoy · ${fmtDate(st.today)}</span>
      <h2 class="q-big">${esc(q.text)}</h2>
      ${body}
    </section>
    <section class="card"><h3>Días anteriores</h3>${hist}</section>`;
}

/* ---------- juegos ---------- */
const g = (kind, uid) => st.games[`${kind}_${uid}`];
function totMatches() { const a = g('tot', me()).picks, b = g('tot', partner()).picks; return TOT.filter((_, i) => a[i] === b[i]).length; }
function quizScore() { const guess = g('quizGuess', me()).guesses, truth = g('quizSelf', partner()).answers; return guess.filter((x, i) => x === truth[i]).length; }

function juegosHTML() {
  if (st.game === 'tot') return totHTML();
  if (st.game === 'quiz') return quizHTML();
  const m = me(), p = partner();
  const totStatus = g('tot', m)
    ? (g('tot', p) ? `<span class="tag ok">Coincidís en ${totMatches()} de ${TOT.length}</span>` : `<span class="status"><i class="dot ${slot(p)}"></i>Falta que juegue ${nameOf(p)}</span>`)
    : (g('tot', p) ? `<span class="status"><i class="dot ${slot(p)}"></i>${nameOf(p)} ya ha jugado. Te toca</span>` : '<span class="status">Nadie ha jugado todavía</span>');
  let quizStatus;
  if (!g('quizSelf', m)) quizStatus = '<span class="status">Primero responde sobre ti</span>';
  else if (g('quizGuess', m) && g('quizSelf', p)) quizStatus = `<span class="tag ok">Has acertado ${quizScore()} de ${QUIZ.length}</span>`;
  else if (g('quizSelf', p)) quizStatus = `<span class="status"><i class="dot ${slot(p)}"></i>Ya puedes adivinar lo de ${nameOf(p)}</span>`;
  else quizStatus = `<span class="status"><i class="dot ${slot(p)}"></i>Falta que ${nameOf(p)} responda sobre sí</span>`;
  return `<button class="card game" data-game="tot">
      <span class="eyebrow">${TOT.length} rondas · 2 min</span><h3>Esto o aquello</h3>
      <p>Cada uno elige entre dos opciones. Al final veis en cuántas coincidís.</p>${totStatus}
    </button>
    <button class="card game" data-game="quiz">
      <span class="eyebrow">${QUIZ.length} preguntas</span><h3>¿Cuánto conoces a ${nameOf(p)}?</h3>
      <p>Respondes sobre ti y luego adivinas lo que ha contestado ${nameOf(p)}.</p>${quizStatus}
    </button>`;
}
const backBtn = '<button class="link" data-act="back-games">← Juegos</button>';
function totHTML() {
  const m = me(), p = partner(), mine = g('tot', m);
  if (!mine || st.totDraft.length) {
    const i = st.totDraft.length;
    return `<section class="card">
      <div class="row between">${backBtn}<span class="eyebrow">${i + 1} / ${TOT.length}</span></div>
      <div class="progress" aria-hidden="true"><i style="width:${(i / TOT.length) * 100}%"></i></div>
      <h2 class="q-big">¿Qué prefieres?</h2>
      <div class="duel"><button data-pick="0">${TOT[i][0]}</button><button data-pick="1">${TOT[i][1]}</button></div>
    </section>`;
  }
  if (!g('tot', p)) {
    return `<section class="card">${backBtn}<h2 class="q-big">¡Listo!</h2>
      <p class="muted">Cuando ${nameOf(p)} juegue, veréis aquí en qué coincidís.</p>
      <button class="btn block" data-act="replay-tot">Cambiar mis respuestas</button></section>`;
  }
  const a = mine.picks, b = g('tot', p).picks, n = totMatches();
  return `<section class="card">${backBtn}
    <span class="eyebrow">Resultado</span>
    <div class="row"><span class="score">${n}/${TOT.length}</span><p class="muted">${n >= 6 ? 'Estáis muy en la misma onda.' : n >= 4 ? 'Coincidís en lo importante.' : 'Polos opuestos, y funciona.'}</p></div>
    <div>${TOT.map((pair, i) => `<div class="res-row"><div class="picks">
        <span><i class="dot ${slot(m)}"></i>Tú: ${pair[a[i]]}</span><span><i class="dot ${slot(p)}"></i>${nameOf(p)}: ${pair[b[i]]}</span></div>
        <span class="tag ${a[i] === b[i] ? 'ok' : 'no'}">${a[i] === b[i] ? 'Coincidís' : 'Distinto'}</span></div>`).join('')}</div>
    <button class="btn block" data-act="replay-tot">Volver a jugar</button>
  </section>`;
}
function quizHTML() {
  const m = me(), p = partner();
  // Fase 1: responder sobre ti
  if (!g('quizSelf', m) || st.quizStage === 'self') {
    const i = st.quizDraft.length;
    const item = QUIZ[i];
    return `<section class="card">
      <div class="row between">${backBtn}<span class="eyebrow">Sobre ti · ${i + 1} / ${QUIZ.length}</span></div>
      <div class="progress" aria-hidden="true"><i style="width:${(i / QUIZ.length) * 100}%"></i></div>
      <h2 class="q-big">${esc(item.self)}</h2>
      <div class="opts">${item.o.map((o, k) => `<button class="opt" data-self="${k}">${o}</button>`).join('')}</div>
      <p class="muted">${nameOf(p)} intentará adivinar lo que elijas.</p>
    </section>`;
  }
  const truth = g('quizSelf', p);
  if (!truth) {
    return `<section class="card">${backBtn}<h2 class="q-big">Ya has respondido sobre ti</h2>
      <p class="muted">Cuando ${nameOf(p)} responda sobre sí, podrás adivinar sus respuestas.</p>
      <button class="btn block" data-act="redo-self">Cambiar mis respuestas</button></section>`;
  }
  const done = g('quizGuess', m);
  if (done && !st.quizDraft.length && st.quizStage !== 'guess') {
    const sc = quizScore();
    return `<section class="card">${backBtn}<span class="eyebrow">Resultado</span>
      <div class="row"><span class="score">${sc}/${QUIZ.length}</span><p class="muted">${sc >= 5 ? `Conoces muy bien a ${nameOf(p)}.` : sc >= 3 ? 'No está mal, pero hay cosas por descubrir.' : `Toca hacerle más preguntas a ${nameOf(p)}.`}</p></div>
      <button class="btn block" data-act="replay-quiz">Volver a intentarlo</button></section>`;
  }
  const reveal = st.quizReveal;
  const i = reveal ? st.quizDraft.length - 1 : st.quizDraft.length;
  const item = QUIZ[i], ans = truth.answers[i], pick = st.quizDraft[i];
  return `<section class="card">
    <div class="row between">${backBtn}<span class="eyebrow">Adivina · ${i + 1} / ${QUIZ.length}</span></div>
    <div class="progress" aria-hidden="true"><i style="width:${(i / QUIZ.length) * 100}%"></i></div>
    <h2 class="q-big">${esc(item.other.replace('{p}', st.couple.names[p] || 'tu pareja'))}</h2>
    <div class="opts">${item.o.map((o, k) => {
      let cls = '';
      if (reveal) { if (k === ans) cls = 'right'; else if (k === pick) cls = 'wrong'; }
      return `<button class="opt ${cls}" data-guess="${k}" ${reveal ? 'disabled' : ''}>${o}${reveal && k === ans ? '<span class="tag ok">Su respuesta</span>' : ''}</button>`;
    }).join('')}</div>
    ${reveal ? `<p class="muted">${pick === ans ? '¡Acertaste!' : `Casi. ${nameOf(p)} eligió «${item.o[ans]}».`}</p>
      <button class="btn primary block" data-act="quiz-next">${i + 1 === QUIZ.length ? 'Ver resultado' : 'Siguiente'}</button>` : ''}
  </section>`;
}

/* ---------- planes ---------- */
function planesHTML() {
  const idea = IDEAS[st.idea % IDEAS.length];
  const pending = st.plans.filter((x) => !x.done), done = st.plans.filter((x) => x.done);
  const row = (x) => `<div class="plan ${x.done ? 'done' : ''}">
      <button class="tick" data-plan="${x.id}" aria-label="${x.done ? 'Marcar como pendiente' : 'Marcar como hecho'}">${x.done ? CHECK : ''}</button>
      <span class="txt">${esc(x.text)}</span><i class="dot ${slot(x.by)}" title="Lo añadió ${x.by === me() ? 'tú' : nameOf(x.by)}"></i>
      <button class="del" data-delplan="${x.id}" aria-label="Borrar plan">×</button></div>`;
  return `<section class="card">
      <span class="eyebrow">Idea para una cita · ${idea[1]}</span>
      <p class="idea">${idea[0]}</p>
      <div class="btn-row"><button class="btn" data-act="next-idea">Otra idea</button><button class="btn primary" data-act="add-idea">Añadir a planes</button></div>
    </section>
    <section class="card">
      <h3>Vuestros planes</h3>
      <form class="inline-form" id="planForm" novalidate>
        <input type="text" id="planInput" maxlength="120" placeholder="Ir a ver las luces de Navidad" aria-label="Nuevo plan">
        <button class="btn primary small" type="submit">Añadir</button>
      </form>
      ${errP('planErr')}
      <div>${pending.map(row).join('') || '<p class="muted">No tenéis planes pendientes. Añadid uno arriba.</p>'}</div>
      ${done.length ? `<span class="eyebrow">Hechos</span><div>${done.map(row).join('')}</div>` : ''}
    </section>`;
}

/* ---------- ajustes ---------- */
function ajustesHTML() {
  return `<section class="card">
      <button class="link" data-tab="hoy">← Volver</button>
      <h2 class="q-big">Ajustes</h2>
    </section>
    <form class="card form" id="profileForm" novalidate>
      <label class="field" for="myName">Tu nombre<input type="text" id="myName" maxlength="30" value="${esc(st.profile.name)}"></label>
      ${partner() ? `<label class="field" for="partnerName">Nombre de tu pareja<input type="text" id="partnerName" maxlength="30" value="${esc((st.couple.names || {})[partner()] || '')}"></label>` : ''}
      <label class="field" for="coupleStart">Fecha en que empezasteis<input type="date" id="coupleStart" max="${st.today}" value="${st.couple.startedOn || ''}"></label>
      ${partner() ? `<label class="field" for="widgetNote">Mensaje fijo en tu widget<input type="text" id="widgetNote" maxlength="280" placeholder="Vacío: el último mensaje de ${nameOf(partner())}" value="${esc(((st.couple.widgetNote || {})[me()]) || '')}"></label>
      <p class="muted">Si lo rellenas, tu widget muestra este texto en lugar del último mensaje de ${nameOf(partner())}.</p>` : ''}
      ${errP('profileErr')}
      <button class="btn primary block" type="submit">Guardar</button>
    </form>
    <section class="card">
      <h3>Instalar en el iPhone</h3>
      <ol class="steps muted"><li>Abre la app en Safari.</li><li>Toca Compartir.</li><li>Elige «Añadir a pantalla de inicio».</li></ol>
    </section>
    <section class="card">
      <h3>Widget para la pantalla de inicio</h3>
      <p class="muted">Ve los días de vuestra historia, la pregunta de hoy y cómo está ${nameOf(partner())} sin abrir la app.</p>
      <a class="btn block" href="widget.html">Cómo poner el widget</a>
    </section>
    <section class="card">
      <p class="muted">Sesión iniciada como ${esc(st.user.email)}. Solo vosotros dos podéis ver lo que escribís.</p>
      <button class="btn block" data-act="signout">Cerrar sesión</button>
    </section>
    ${leaveCard(`Si sales de la pareja, ${nameOf(partner())} conserva lo que habéis escrito y tú podrás conectarte con otra cuenta usando un código nuevo.`)}`;
}

/* ================= acciones ================= */
function go(tab) {
  st.tab = tab;
  st.game = null; st.totDraft = []; st.quizDraft = []; st.quizReveal = false; st.quizStage = null;
  render();
  window.scrollTo(0, 0);
}
async function guard(fn) {
  if (st.busy) return;
  st.busy = true; render();
  try { await fn(); } catch (e) { console.warn(e); toast(friendlyError(e), true); }
  st.busy = false; render();
}
function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.auth) { st.authMode = t.dataset.auth; st.errs = {}; render(); return; }
  if (t.dataset.tab) { go(t.dataset.tab); return; }
  if (t.dataset.go) { go(t.dataset.go); return; }
  if (t.dataset.game) { st.game = t.dataset.game; st.totDraft = []; st.quizDraft = []; st.quizReveal = false; st.quizStage = null; render(); window.scrollTo(0, 0); return; }
  const cid = st.coupleId;

  if (t.dataset.mood) {
    const cur = (st.day.mood || {})[me()];
    const val = cur === t.dataset.mood ? null : t.dataset.mood;
    try { await setDoc(doc(db, 'couples', cid, 'days', st.today), { mood: { [me()]: val } }, { merge: true }); }
    catch (err) { toast(friendlyError(err), true); }
    return;
  }
  if (t.dataset.pick !== undefined) {
    st.totDraft.push(+t.dataset.pick);
    if (st.totDraft.length === TOT.length) {
      const picks = st.totDraft;
      st.totDraft = [];
      try { await setDoc(doc(db, 'couples', cid, 'games', `tot_${me()}`), { kind: 'tot', uid: me(), picks, at: serverTimestamp() }); }
      catch (err) { toast(friendlyError(err), true); }
    }
    render();
    return;
  }
  if (t.dataset.self !== undefined) {
    st.quizDraft.push(+t.dataset.self);
    if (st.quizDraft.length === QUIZ.length) {
      const answers = st.quizDraft;
      st.quizDraft = []; st.quizStage = null;
      try { await setDoc(doc(db, 'couples', cid, 'games', `quizSelf_${me()}`), { kind: 'quizSelf', uid: me(), answers, at: serverTimestamp() }); toast('Respuestas guardadas'); }
      catch (err) { toast(friendlyError(err), true); }
    }
    render();
    return;
  }
  if (t.dataset.guess !== undefined) { st.quizStage = 'guess'; st.quizDraft.push(+t.dataset.guess); st.quizReveal = true; render(); return; }
  if (t.dataset.plan) {
    const x = st.plans.find((y) => y.id === t.dataset.plan);
    if (x) { try { await updateDoc(doc(db, 'couples', cid, 'plans', x.id), { done: !x.done }); } catch (err) { toast(friendlyError(err), true); } }
    return;
  }
  if (t.dataset.delplan) {
    try { await deleteDoc(doc(db, 'couples', cid, 'plans', t.dataset.delplan)); } catch (err) { toast(friendlyError(err), true); }
    return;
  }

  switch (t.dataset.act) {
    case 'signout': await signOut(auth); st.tab = 'hoy'; break;
    case 'reset-pass': {
      const email = ($('#authEmail') || {}).value?.trim();
      if (!email) { showErr('#authErr', 'Escribe tu email arriba y vuelve a tocar «He olvidado la contraseña».'); break; }
      try { await sendPasswordResetEmail(auth, email); toast('Si hay una cuenta con ese email, te hemos enviado un enlace.'); }
      catch (err) { showErr('#authErr', friendlyError(err)); }
      break;
    }
    case 'create-couple': {
      const start = ($('#startDate') || {}).value || null;
      if (start && start > st.today) { showErr('#pairErr', 'La fecha no puede ser futura.'); break; }
      await guard(async () => {
        const code = newCode();
        const ref = doc(collection(db, 'couples'));
        await setDoc(ref, { members: [me()], names: { [me()]: st.profile.name }, code, startedOn: start, createdAt: serverTimestamp() });
        await setDoc(doc(db, 'codes', code), { coupleId: ref.id, createdBy: me() });
        await updateDoc(doc(db, 'users', me()), { coupleId: ref.id });
      });
      break;
    }
    case 'leave': {
      if (!st.leaveArmed) {
        st.leaveArmed = true; render();
        setTimeout(() => { st.leaveArmed = false; render(); }, 4000);
        break;
      }
      st.leaveArmed = false;
      const leaving = cid;
      await guard(async () => {
        await updateDoc(doc(db, 'couples', leaving), { members: arrayRemove(me()) });
        await updateDoc(doc(db, 'users', me()), { coupleId: null });
        st.tab = 'hoy';
        toast('Has salido de la pareja');
      });
      break;
    }
    case 'share-code': {
      const code = st.couple.code;
      const text = `Únete a mí en Nosotros con este código: ${code}\n${location.origin}${location.pathname}`;
      if (navigator.share) { try { await navigator.share({ text }); } catch (err) {} }
      else { try { await navigator.clipboard.writeText(text); toast('Código copiado'); } catch (err) { toast(`Tu código es ${code}`); } }
      break;
    }
    case 'back-games': st.game = null; st.totDraft = []; st.quizDraft = []; st.quizReveal = false; st.quizStage = null; render(); break;
    case 'replay-tot': st.totDraft = []; await deleteDoc(doc(db, 'couples', cid, 'games', `tot_${me()}`)).catch(() => {}); render(); break;
    case 'redo-self': st.quizDraft = []; st.quizStage = 'self'; render(); break;
    case 'replay-quiz': st.quizDraft = []; st.quizReveal = false; st.quizStage = 'guess'; render(); break;
    case 'quiz-next': {
      st.quizReveal = false;
      if (st.quizDraft.length === QUIZ.length) {
        const guesses = st.quizDraft;
        st.quizDraft = []; st.quizStage = null;
        try { await setDoc(doc(db, 'couples', cid, 'games', `quizGuess_${me()}`), { kind: 'quizGuess', uid: me(), guesses, at: serverTimestamp() }); }
        catch (err) { toast(friendlyError(err), true); }
      }
      render();
      break;
    }
    case 'next-idea': st.idea = (st.idea + 1 + Math.floor(Math.random() * (IDEAS.length - 1))) % IDEAS.length; render(); break;
    case 'add-idea': {
      const text = IDEAS[st.idea % IDEAS.length][0];
      if (st.plans.some((x) => x.text === text)) { toast('Esa idea ya está en vuestros planes'); break; }
      try { await addDoc(collection(db, 'couples', cid, 'plans'), { text, by: me(), done: false, createdAt: serverTimestamp() }); toast('Plan añadido'); }
      catch (err) { toast(friendlyError(err), true); }
      break;
    }
  }
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = e.target.id;
  const cid = st.coupleId;
  if (id === 'authForm') {
    const up = st.authMode === 'signup';
    const name = up ? $('#authName').value.trim() : '';
    const email = $('#authEmail').value.trim(), pass = $('#authPass').value;
    if (up && !name) return showErr('#authErr', 'Escribe tu nombre.');
    if (!email) return showErr('#authErr', 'Escribe tu email.');
    if (pass.length < 6) return showErr('#authErr', 'La contraseña necesita al menos 6 caracteres.');
    st.busy = true; render();
    try {
      if (up) { pendingName = name; await createUserWithEmailAndPassword(auth, email, pass); }
      else await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) { pendingName = null; st.busy = false; render(); showErr('#authErr', friendlyError(err)); return; }
    st.busy = false;
    return;
  }
  if (id === 'nameForm') {
    const name = $('#nameOnly').value.trim();
    if (!name) return showErr('#nameErr', 'Escribe tu nombre.');
    try { await setDoc(doc(db, 'users', me()), { name, coupleId: null, createdAt: serverTimestamp() }); }
    catch (err) { showErr('#nameErr', friendlyError(err)); }
    return;
  }
  if (id === 'joinForm') {
    const code = $('#joinCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) return showErr('#joinErr', 'El código tiene 6 caracteres.');
    await guard(async () => {
      const c = await getDoc(doc(db, 'codes', code));
      if (!c.exists()) { showErr('#joinErr', 'Ese código no existe. Revisa que esté bien escrito.'); return; }
      const coupleId = c.data().coupleId;
      try {
        await updateDoc(doc(db, 'couples', coupleId), { members: arrayUnion(me()), [`names.${me()}`]: st.profile.name });
      } catch (err) {
        if (err.code === 'permission-denied') { showErr('#joinErr', 'Ese código ya está usado por una pareja completa.'); return; }
        throw err;
      }
      await updateDoc(doc(db, 'users', me()), { coupleId });
    });
    return;
  }
  if (id === 'answerForm') {
    const text = $('#answerInput').value.trim();
    if (!text) return showErr('#answerErr', 'Escribe tu respuesta antes de enviarla.');
    await guard(async () => {
      const q = questionFor(st.today);
      const batch = writeBatch(db);
      batch.set(answerRef(st.today, me()), { uid: me(), date: st.today, q: q.i, text, createdAt: serverTimestamp() });
      batch.set(doc(db, 'couples', cid, 'days', st.today), { answered: { [me()]: true } }, { merge: true });
      await batch.commit();
      st.myAnswer = text;
      // Ahora que el servidor ya tiene tu respuesta, las reglas dejan leer la de tu pareja
      refreshAnswers();
    });
    return;
  }
  if (id === 'noteForm') {
    const text = $('#noteInput').value.trim();
    if (!text) return showErr('#noteErr', 'Escribe la nota antes de enviarla.');
    $('#noteInput').value = '';
    try { await addDoc(collection(db, 'couples', cid, 'notes'), { from: me(), text, createdAt: serverTimestamp() }); toast('Nota enviada'); }
    catch (err) { toast(friendlyError(err), true); }
    return;
  }
  if (id === 'planForm') {
    const text = $('#planInput').value.trim();
    if (!text) return showErr('#planErr', 'Escribe el plan antes de añadirlo.');
    $('#planInput').value = '';
    try { await addDoc(collection(db, 'couples', cid, 'plans'), { text, by: me(), done: false, createdAt: serverTimestamp() }); }
    catch (err) { toast(friendlyError(err), true); }
    return;
  }
  if (id === 'profileForm') {
    const name = $('#myName').value.trim(), start = $('#coupleStart').value || null;
    const p = partner(), partnerInput = $('#partnerName');
    const partnerName = partnerInput ? partnerInput.value.trim() : '';
    if (!name) return showErr('#profileErr', 'Escribe tu nombre.');
    if (partnerInput && !partnerName) return showErr('#profileErr', 'Escribe el nombre de tu pareja.');
    if (start && start > st.today) return showErr('#profileErr', 'La fecha no puede ser futura.');
    await guard(async () => {
      await updateDoc(doc(db, 'users', me()), { name });
      const changes = { [`names.${me()}`]: name, startedOn: start };
      if (p && partnerInput) changes[`names.${p}`] = partnerName;
      const widgetInput = $('#widgetNote');
      if (widgetInput) changes[`widgetNote.${me()}`] = widgetInput.value.trim();
      await updateDoc(doc(db, 'couples', cid), changes);
      toast('Guardado');
    });
  }
});
document.addEventListener('input', (e) => {
  const box = e.target.closest('form, .card');
  if (!box) return;
  box.querySelectorAll('.err').forEach((err) => { err.hidden = true; delete st.errs[err.id]; });
});

render();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
