import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const DEMO = location.hash === '#demo';
const fb = initializeApp({ apiKey: 'AIzaSyBQ1mwlFycaaiJHbyfaWEsV_WD1NcjInnE', authDomain: 'halaw-aed99.firebaseapp.com', projectId: 'halaw-aed99', storageBucket: 'halaw-aed99.firebasestorage.app', messagingSenderId: '846808518944', appId: '1:846808518944:web:faf5c5dce3043b88c68745' });
const auth = getAuth(fb), db = getFirestore(fb);
const OWNERS = ['jsmstore.kw@gmail.com', 'jsmapps.kw@gmail.com', 'jaberalmarri.kw@gmail.com'];
const $ = (s) => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const fmt = (n) => (n || 0).toLocaleString('en');
const dayKey = (t) => new Date(t).toISOString().slice(0, 10); // the game saves days in UTC
function ago(t) { if (!t) return '—'; const s = (Date.now() - t) / 1000; if (s < 90) return 'الحين'; if (s < 3600) return 'قبل ' + Math.round(s / 60) + ' دقيقة'; if (s < 86400) return 'قبل ' + Math.round(s / 3600) + ' ساعة'; return 'قبل ' + Math.round(s / 86400) + ' يوم'; }
const mmss = (s) => s >= 3600 ? Math.floor(s / 3600) + ' س ' + Math.round((s % 3600) / 60) + ' د' : s >= 60 ? Math.round(s / 60) + ' د' : Math.round(s || 0) + ' ث';
function toast(t) { const x = el('div', 'toast', t); document.body.append(x); setTimeout(() => x.remove(), 2200); }
const code = (id) => String(id || '').slice(0, 6).toUpperCase(); // a player without sign-in gets a code instead of a name
const PNAME = { vip: '👑 بدون دعايات (شهري)', coins1: '🪙 كوينز صغير', coins2: '🪙 كوينز وسط', coins3: '🪙 كوينز كبير', starter: '🎁 باقة البداية', offer: '🏷️ العرض' };

let tab = localStorage.getItem('htab') || 'nums', seg = localStorage.getItem('hseg') || 'reg';
let P = [], DAYS = [], DU = {}, DT = {}, DN = {}, DW = {}, DD = {}, MON = [], LV = {}, CFG = {}, MSGS = [], REPS = [], loaded = false, CAN = false;

// ------------------------------------------------------------ data
async function load() {
  loaded = false; render();
  try {
    if (DEMO) { demo(); }
    else {
      const now = Date.now(); DAYS = [...Array(15)].map((_, i) => dayKey(now - i * 864e5)); // today first
      const m0 = new Date(); const mDays = []; for (let d = 1; d <= m0.getUTCDate(); d++) mDays.push(m0.getUTCFullYear() + '-' + String(m0.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'));
      const [sS, lS, ...rest] = await Promise.all([getDocs(collection(db, 'stats')), getDocs(collection(db, 'lv')),
        ...DAYS.map((d) => getDocs(collection(db, 'daily', d, 'u')).catch(() => ({ docs: [] }))),
        ...[...new Set([...DAYS, ...mDays])].map((d) => getDoc(doc(db, 'daily', d)).then((x) => [d, x.exists() ? x.data() : null]).catch(() => [d, null]))]);
      P = sS.docs.map((d) => ({ id: d.id, ...d.data() }));
      LV = {}; lS.docs.forEach((d) => LV[+d.id] = d.data());
      const uS = rest.slice(0, DAYS.length), dS = rest.slice(DAYS.length);
      DU = {}; DT = {}; DN = {}; DW = {};
      DAYS.forEach((d, i) => { DU[d] = {}; DT[d] = {}; DN[d] = {}; DW[d] = {}; uS[i].docs.forEach((x) => { const v = x.data(); DU[d][x.id] = v.lvl || 0; DT[d][x.id] = v.sec || 0; DN[d][x.id] = v.n || 0; DW[d][x.id] = v.w || 0; }); });
      DD = {}; dS.forEach(([d, v]) => { if (v) DD[d] = v; }); MON = mDays;
      try { const c = await getDoc(doc(db, 'cfg', 'main')); CFG = c.exists() ? JSON.parse(c.data().json || '{}') : {}; } catch (e) { CFG = {}; }
      try { const s = await getDocs(query(collection(db, 'msgs'), orderBy('t', 'desc'), limit(150))); MSGS = s.docs.map((d) => ({ id: d.id, ...d.data() })); } catch (e) { MSGS = null; }
      try { const s = await getDocs(query(collection(db, 'reports'), orderBy('ts', 'desc'), limit(200))); REPS = s.docs.map((d) => ({ id: d.id, ...d.data() })); } catch (e) { REPS = null; }
    }
    P.forEach((p) => { p.reg = !!p.signed; });
    loaded = true; render();
  } catch (e) { $('#app').replaceChildren(el('div', 'login err', 'ما قدرت أجيب الأرقام (' + (e.code || e.message) + ')')); }
}

// ------------------------------------------------------------ page
function render() {
  const m = $('#app'); m.replaceChildren();
  const tabs = el('div', 'tabs');
  const nRep = REPS ? new Set(REPS.map((r) => r.who)).size : 0;
  for (const [k, t, bd] of [['nums', '📊 الأرقام'], ['players', '👥 اللاعبين'], ['msgs', '💬 الرسائل', MSGS ? MSGS.filter((x) => Date.now() - (x.t || 0) < 864e5).length : 0], ['reports', '🚩 البلاغات', nRep], ['photos', '📷 الصور'], ['game', '🎛️ اللعبة']]) {
    const b = el('button', tab === k ? 'on' : '', t); if (bd) b.append(el('span', 'bd', String(bd)));
    b.onclick = () => { tab = k; localStorage.setItem('htab', k); render(); window.scrollTo(0, 0); }; tabs.append(b);
  }
  m.append(tabs);
  if (!loaded) { m.append(el('div', 'center muted', 'قاعد يحمّل…')); return; }
  ({ nums, players: playersTab, msgs: msgsTab, reports: reportsTab, photos: photosTab, game: gameTab }[tab] || nums)(m);
}
function kpi(c, ic, l, v, s) { const t = el('div', 'kp'); t.style.setProperty('--c', c); const vv = el('div', 'v', String(v)); if (String(v).length > 6) vv.style.fontSize = '22px'; t.append(el('div', 'l', ic + ' ' + l), vv); if (s) t.append(el('div', 's', s)); return t; }
function cardH(title, why) { const c = el('div', 'card'); c.append(el('h3', null, title)); if (why) c.append(el('div', 'why', why)); return c; }
function reachRows(c, rows) { const mx = Math.max(1, ...rows.map((r) => r[1])); rows.forEach(([k, v]) => { const r = el('div', 'hrow'); const t = el('div', 't'); const f = el('i'); f.style.width = (v ? Math.max(2, v / mx * 100) : 0) + '%'; t.append(f); r.append(el('div', 'k', k), t, el('div', 'v', String(v))); c.append(r); }); }
const bLabel = (a, b) => (b > 2100 ? 'فوق ' + (a - 1) : '\u2066' + (a || 1) + ' – ' + b + '\u2069');
const BUCK = [[0, 10], [11, 50], [51, 100], [101, 200], [201, 400], [401, 700], [701, 1000], [1001, 9999]];
const done = (p) => Math.max(0, (p.lvl || 1) - 1); // levels finished

// 📊 numbers: 👤 signed-in and 👻 no sign-in shown apart
function nums(m) {
  const reg = P.filter((p) => p.reg), anon = P.filter((p) => !p.reg);
  const T = DAYS[0], t0 = Date.parse(T + 'T00:00:00Z'), week = Date.now() - 7 * 864e5;
  const playedT = (p) => DU[T][p.id] != null || (p.last && p.last >= t0);
  const sg = el('div', 'seg2');
  for (const [k, t, n] of [['reg', '👤 المسجلين', reg.length], ['anon', '👻 بدون تسجيل', anon.length]]) {
    const b = el('button', seg === k ? 'on' : '', t); b.append(el('small', null, fmt(n) + ' لاعب'));
    b.onclick = () => { seg = k; localStorage.setItem('hseg', k); render(); }; sg.append(b);
  }
  m.append(sg);
  const tiles = el('div', 'kps');
  const L = seg === 'reg' ? reg : anon;
  const top = L.reduce((a, p) => (!a || done(p) > done(a) ? p : a), null);
  if (seg === 'reg') {
    tiles.append(
      kpi('var(--acc)', '👤', 'كل المسجلين', fmt(reg.length), fmt(reg.filter((p) => (p.c || 0) >= t0).length) + ' جدد اليوم'),
      kpi('var(--green)', '🟢', 'لعبوا اليوم', fmt(reg.filter(playedT).length), fmt(reg.filter((p) => (p.last || 0) > week).length) + ' هالأسبوع'),
      kpi('var(--gold2)', '🏆', 'أعلى مرحلة', top ? fmt(done(top)) : '—', top ? (top.n || 'بدون اسم') : ''),
      kpi('var(--violet)', '🖼️', 'حاطين صورة', fmt(reg.filter((p) => p.img).length), 'صورتهم الخاصة'));
    m.append(tiles);
    const g = cardH('📈 كم مسجل لعب كل يوم', 'آخر 14 يوم · الأخضر = اليوم');
    const isReg = new Set(reg.map((p) => p.id));
    const days = DAYS.slice(0, 14).reverse(), vals = days.map((d) => Object.keys(DU[d]).filter((id) => isReg.has(id)).length);
    const mx = Math.max(1, ...vals), ch = el('div', 'bars'); ch.style.direction = 'ltr';
    days.forEach((d, i) => { const v = vals[i], isT = d === T, col = el('div', 'c'), bar = el('div', 'b'); bar.style.height = Math.max(3, v / mx * 100) + '%'; if (isT) bar.style.background = 'var(--green)'; bar.append(el('span', null, String(v))); const lb = el('div', 'x', isT ? 'اليوم' : String(+d.slice(8))); if (isT) { lb.style.color = 'var(--green)'; lb.style.fontWeight = '700'; } col.append(bar, lb); ch.append(col); });
    g.append(ch); m.append(g);
    const c2 = cardH('🧗 وين وصلوا المسجلين', 'كم لاعب بكل مجموعة مراحل'); reachRows(c2, BUCK.map(([a, b]) => [bLabel(a, b), reg.filter((p) => done(p) >= a && done(p) <= b).length])); m.append(c2);
    // 🔁 who comes back: joined on a day, and played again the next day / 7 days later
    const rc = cardH('🔁 كم واحد يرجع يلعب', 'من المسجلين، كم واحد رجع للعبة');
    let b1 = 0, r1 = 0, b7 = 0, r7 = 0;
    reg.forEach((p) => { if (!p.c) return; const d0 = dayKey(p.c), i = DAYS.indexOf(d0); if (i < 0) return;
      if (i >= 1) { b1++; if (DU[DAYS[i - 1]][p.id] != null) r1++; }
      if (i >= 7) { b7++; if (DU[DAYS[i - 7]][p.id] != null) r7++; } });
    const pc = (a, b) => (b ? Math.round(a / b * 100) : null), p1 = pc(r1, b1), p7 = pc(r7, b7);
    const two = el('div', 'two');
    for (const [v, t] of [[p1, 'رجعوا بعد يوم'], [p7, 'رجعوا بعد أسبوع']]) { const d = el('div'); d.append(el('b', null, v == null ? '—' : v + '%'), el('span', null, t)); two.append(d); }
    rc.append(two);
    if (p1 != null) { const good = p1 >= 35, ok = p1 >= 20; rc.append(el('div', 'verdict ' + (good ? 'g' : ok ? 'y' : 'r'), (good ? '✅ ممتاز' : ok ? '🟡 عادي' : '🔴 يبيله شغل') + ' — الألعاب الناجحة عادة يرجع لها 30–40% بعد يوم')); }
    else rc.append(el('div', 'muted', 'للحين ما فيه لاعبين جدد كفاية عشان نحسبها'));
    m.append(rc);
  } else {
    tiles.append(
      kpi('var(--acc)', '👻', 'كل اللي بدون تسجيل', fmt(anon.length), fmt(anon.filter((p) => (p.c || 0) >= t0).length) + ' جدد اليوم'),
      kpi('var(--green)', '🟢', 'لعبوا اليوم', fmt(anon.filter(playedT).length), fmt(anon.filter((p) => (p.last || 0) > week).length) + ' هالأسبوع'),
      kpi('var(--gold2)', '🏆', 'أعلى مرحلة', top ? fmt(done(top)) : '—', top ? 'لاعب ' + code(top.id) : ''),
      kpi('var(--blue)', '🧗', 'عدّوا مرحلة 10', fmt(anon.filter((p) => done(p) > 10).length), 'الباقي وقفوا بالبداية'));
    m.append(tiles);
    const c2 = cardH('🧗 وين وصلوا اللي بدون تسجيل', 'كم لاعب بكل مجموعة مراحل');
    const rows = BUCK.map(([a, b]) => [bLabel(a, b), anon.filter((p) => done(p) >= a && done(p) <= b).length]); reachRows(c2, rows);
    if (anon.length && rows[0][1] / anon.length > 0.6) c2.append(el('div', 'note', '💡 أغلبهم يوقفون قبل مرحلة 10 — يعني يجربون شوي ويطلعون'));
    m.append(c2);
    const c3 = cardH('🎮 أكثر اللي لعبوا اليوم بدون تسجيل', 'كل لاعب له رمز بدال اسمه');
    const isAnon = new Set(anon.map((p) => p.id)), pm = Object.fromEntries(P.map((p) => [p.id, p]));
    const R = Object.keys(DU[T]).filter((id) => isAnon.has(id)).map((id) => ({ id, sec: DT[T][id] || 0, w: DW[T][id] || 0, p: pm[id] })).filter((r) => r.sec > 0 || r.w > 0).sort((a, b) => b.sec - a.sec || b.w - a.w);
    if (!R.length) c3.append(el('div', 'muted', 'محد لعب منهم اليوم للحين'));
    let n = 5; const box = el('div'); c3.append(box);
    const draw = () => { box.replaceChildren(); R.slice(0, n).forEach((r) => { const row = el('div', 'pl'); row.append(el('div', 'av', r.p && r.p.plat === 'ios' ? '🍎' : '🤖')); const w = el('div', 'w'); w.append(el('b', null, code(r.id)), el('small', null, 'لعب ' + mmss(r.sec) + ' اليوم · ' + r.w + ' مرحلة')); const lv = el('div', 'lv'); lv.append(el('b', null, String(r.p ? done(r.p) : 0)), el('small', null, 'مرحلة')); row.append(w, lv); row.onclick = () => r.p && sheet(r.p); box.append(row); });
      if (R.length > n) { const mo = el('button', 'more', 'شوف الكل (' + R.length + ') ‹'); mo.onclick = () => { n = 500; draw(); }; box.append(mo); } };
    draw(); m.append(c3);
    m.append(el('div', 'note', 'ℹ️ «كم واحد يرجع» ما ينحسب للي بدون تسجيل، لأن ما نعرف منو هم إذا مسحوا اللعبة ونزلوها من جديد.'));
  }
  m.append(salesCard());
  const fold = el('div', 'card fold'); const fh = el('div'); fh.append(el('h3', null, '⏰ وقت الذروة ومدة اللعب'), el('div', 'why', 'اضغط وتفتح')); fold.append(fh, el('span', 'chev', '⌄'));
  fold.onclick = () => fold.replaceWith(playTimeCard()); m.append(fold);
  const rf = el('button', 'big', '🔄 حدّث الأرقام'); rf.style.cssText = 'width:100%;margin:4px 0 12px'; rf.onclick = () => load(); m.append(rf);
  const links = el('div', 'links');
  for (const [t, u] of [['🍎 آب ستور', 'https://appstoreconnect.apple.com/apps'], ['🤖 قوقل بلاي', 'https://play.google.com/console'], ['🔥 Firebase', 'https://console.firebase.google.com/project/halaw-aed99/firestore'], ['💰 AdMob', 'https://apps.admob.com']]) { const a = el('a', null, t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; links.append(a); }
  m.append(links);
}

// 💰 sales: the game counts every purchase per day and product
function salesCard() {
  const c = cardH('💰 آخر المبيعات', 'المسجلين واللي بدون تسجيل مع بعض · قبل ما تاخذ أبل وقوقل نسبتهم');
  const T = DAYS[0], cnt = (d) => (DD[d] && DD[d].buys) || 0;
  const mon = MON.reduce((s, d) => s + cnt(d), 0);
  const two = el('div', 'two'); two.style.marginBottom = '8px';
  for (const [v, t] of [[cnt(T), 'اليوم'], [mon, 'هالشهر']]) { const d = el('div'); const b = el('b', null, String(v)); b.style.color = 'var(--gold2)'; d.append(b, el('span', null, t)); two.append(d); }
  c.append(two);
  // from version 1.1.6 each purchase comes with its price and time (field «sl»); older ones only as a count per product
  const list = []; [...new Set([...DAYS, ...MON])].sort().reverse().forEach((d) => { const v = DD[d]; if (!v) return; const sl = (v.sl || []).slice().sort((x, y) => y.t - x.t); sl.forEach((x) => list.push({ d, p: x.p, t: x.t, price: x.price, cur: x.cur, plat: x.plat, s: x.s }));
    Object.keys(v).filter((k) => k.startsWith('buy_')).forEach((k) => { const p = k.slice(4), have = sl.filter((x) => x.p === p).length; for (let i = have; i < v[k]; i++) list.push({ d, p }); }); });
  const sumP = (ds) => { const t = {}; list.filter((x) => ds.includes(x.d) && x.price).forEach((x) => { t[x.cur] = (t[x.cur] || 0) + x.price; }); return Object.entries(t).map(([k, v]) => (Math.round(v * 100) / 100) + ' ' + k).join(' + '); };
  { const sp = two.querySelectorAll('span'); const a1 = sumP([T]), a2 = sumP(MON); if (a1) sp[0].textContent = 'اليوم · ' + a1; if (a2) sp[1].textContent = 'هالشهر · ' + a2; }
  if (!list.length) { c.append(el('div', 'muted', 'ما فيه مبيعات للحين')); return c; }
  let n = 3; const box = el('div'); c.append(box);
  const draw = () => { box.replaceChildren(); list.slice(0, n).forEach((x) => { const r = el('div', 'sale'); const l = el('div', null, (PNAME[x.p] || x.p) + (x.plat ? (x.plat === 'ios' ? ' 🍎' : ' 🤖') : '')); l.append(el('small', null, (x.s == null ? '' : x.s ? '👤 مسجّل · ' : '👻 بدون تسجيل · ') + (x.t ? ago(x.t) : x.d === T ? 'اليوم' : new Date(x.d + 'T12:00:00Z').toLocaleDateString('ar-KW-u-nu-latn', { day: 'numeric', month: 'short' })))); r.append(l); if (x.price) r.append(el('b', null, (Math.round(x.price * 100) / 100) + ' ' + x.cur)); box.append(r); });
    if (list.length > n) { const mo = el('button', 'more', 'شوف كل المبيعات ‹'); mo.onclick = () => { n = 200; draw(); }; box.append(mo); } };
  draw(); return c;
}
// ⏰ peak hour and play time (last 14 days)
function playTimeCard() {
  const c = el('div', 'card'); const t = el('h3', null, '⏰ وقت الذروة و ⏱️ متوسط وقت اللعب'); t.append(el('small', null, 'آخر 14 يوم · بتوقيت جهاز اللاعب')); c.append(t);
  const hl = (x) => (x % 12 || 12) + (x < 12 ? ' الصبح' : x < 17 ? ' الظهر' : x < 19 ? ' العصر' : ' بالليل');
  let n = 0, sec = 0; const hr = Array(24).fill(0);
  DAYS.slice(0, 14).forEach((d) => { const v = DD[d]; if (!v) return; n += v.sess || 0; sec += v.play || 0; for (let i = 0; i < 24; i++) hr[i] += v['h' + i] || 0; });
  if (!n) { c.append(el('div', 'muted', 'ما فيه بيانات للحين')); return c; }
  const peak = hr.indexOf(Math.max(...hr)), td = DD[DAYS[0]] || {};
  const row = el('div'); row.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;margin:6px 0 12px';
  const box = (lab, val, sub) => { const b = el('div'); b.style.cssText = 'flex:1;min-width:130px;padding:10px;border-radius:12px;background:rgba(127,127,127,.12)'; b.append(el('div', 'muted', lab)); const v = el('div', null, val); v.style.cssText = 'font-size:24px;font-weight:700'; b.append(v); if (sub) b.append(el('small', 'muted', sub)); return b; };
  row.append(box('⏰ وقت الذروة', hl(peak), 'من ' + hl(peak) + ' إلى ' + hl((peak + 1) % 24)), box('⏱️ متوسط الجلسة', mmss(sec / n), fmt(n) + ' جلسة'), box('📅 اليوم', mmss(td.sess ? (td.play || 0) / td.sess : 0), fmt(td.sess || 0) + ' جلسة'));
  const ch = el('div'); ch.style.cssText = 'display:flex;align-items:flex-end;gap:2px;height:110px;direction:ltr'; const mx = Math.max(1, ...hr);
  hr.forEach((v, i) => { const col = el('div'); col.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%'; const bar = el('div'); bar.title = hl(i) + ': ' + v + ' جلسة'; bar.style.cssText = 'width:100%;border-radius:3px 3px 0 0;min-height:2px;height:' + Math.round(v / mx * 90) + 'px;background:' + (i === peak ? 'var(--pink)' : 'rgba(127,127,127,.45)'); const lb = el('small', 'muted', i % 3 ? '' : String(i % 12 || 12)); lb.style.fontSize = '10px'; col.append(bar, lb); ch.append(col); });
  c.append(row, el('div', 'muted', 'كم جلسة بدت بكل ساعة:'), ch); return c;
}

// 👥 players
let pFilter = 'all', pSort = 'lvl', pQ = '', pN = 50;
function playersTab(m) {
  m.append(dailyCard());
  const L = P.filter((p) => pFilter === 'all' || (pFilter === 'reg' ? p.reg : !p.reg)).filter((p) => !pQ || (p.n || '').includes(pQ) || code(p.id).includes(pQ.toUpperCase()));
  L.sort(pSort === 'lvl' ? (a, b) => done(b) - done(a) || (b.last || 0) - (a.last || 0) : (a, b) => (b.last || 0) - (a.last || 0));
  const h = el('h2', null, 'اللاعبين'); h.append(el('span', 'n', fmt(L.length))); m.append(h);
  m.append(el('p', 'muted', 'كل اللاعبين، دق على أي واحد وتشوف تفاصيله يوم يوم'));
  const sg = el('div', 'seg'); for (const [k, t] of [['all', 'الكل'], ['reg', '👤 المسجلين'], ['anon', '👻 بدون تسجيل']]) { const b = el('button', pFilter === k ? 'on' : '', t); b.onclick = () => { pFilter = k; pN = 50; render(); }; sg.append(b); } m.append(sg);
  const tools = el('div', 'tools'); const q = el('input', 'q'); q.placeholder = 'دوّر بالاسم أو الرمز'; q.value = pQ; q.oninput = () => { pQ = q.value.trim(); clearTimeout(q._t); q._t = setTimeout(render, 350); };
  const sel = el('select'); for (const [k, t] of [['lvl', 'ترتيب: أعلى مرحلة'], ['last', 'ترتيب: آخر واحد لعب']]) { const o = el('option', null, t); o.value = k; if (k === pSort) o.selected = true; sel.append(o); } sel.onchange = () => { pSort = sel.value; render(); };
  tools.append(q, sel); m.append(tools);
  L.slice(0, pN).forEach((p, i) => { const r = el('div', 'row'); r.append(el('div', 'rk', String(i + 1)), av(p)); const w = el('div', 'who'); const n = el('div', 'n'); n.append(el('span', null, p.reg ? (p.n || 'بدون اسم') : '👻 ' + code(p.id))); if (DU[DAYS[0]][p.id] != null) n.append(el('span', 'today', 'اليوم')); w.append(n, el('div', 't', (p.plat === 'ios' ? '🍎 ' : '🤖 ') + 'آخر لعب: ' + ago(p.last))); const pl = el('div', 'pill'); pl.append(el('div', 'v', fmt(done(p))), el('div', 'l', 'مرحلة')); r.append(w, pl); r.onclick = () => sheet(p); m.append(r); });
  if (L.length > pN) { const mo = el('button', 'more', 'شوف الكل (' + fmt(L.length) + ') ‹'); mo.onclick = () => { pN = 100000; render(); }; m.append(mo); }
}
function av(p) { if (p.img) { const im = el('img', 'av'); im.src = p.img; im.alt = ''; return im; } return el('div', 'av', p.reg ? '🙂' : '👻'); }
function dailyCard() {
  const c = el('div', 'card'); c.append(el('h3', null, '📅 كل لاعب اشكثر لعب باليوم'), el('div', 'why', 'اختار اليوم وتشوف كل لاعب كم وقت لعب وكم مرحلة خلّص'));
  const chips = el('div'); chips.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px'; const sum = el('div', 'muted'); const body = el('div'); c.append(chips, sum, body);
  let d0 = DAYS[0]; const pm = Object.fromEntries(P.map((p) => [p.id, p]));
  const draw = () => {
    chips.replaceChildren(); DAYS.slice(0, 14).forEach((d, i) => { const b = el('button', null, i === 0 ? 'اليوم' : i === 1 ? 'أمس' : String(+d.slice(8)) + '/' + String(+d.slice(5, 7))); b.style.cssText = 'padding:4px 10px;border-radius:14px;border:1px solid var(--line);' + (d === d0 ? 'background:var(--acc);color:#1a0e02;border-color:var(--acc)' : 'background:transparent;color:inherit'); b.onclick = () => { d0 = d; draw(); }; chips.append(b); });
    const rows = Object.keys(DU[d0]).map((id) => ({ id, p: pm[id], sec: DT[d0][id] || 0, n: DN[d0][id] || 0, w: DW[d0][id] || 0, lv: DU[d0][id] || 1 })).sort((a, b) => b.sec - a.sec || b.w - a.w);
    const tot = rows.reduce((s, r) => s + r.sec, 0); sum.textContent = rows.length + ' لاعب · المجموع ' + mmss(tot) + (rows.length ? ' · المتوسط ' + mmss(tot / rows.length) : '');
    body.replaceChildren(); if (!rows.length) { body.append(el('div', 'muted', 'محد لعب بهاليوم (أو الأرقام ما وصلت للحين)')); return; }
    const tb = el('table', 'tbl'); const tr0 = el('tr'); ['#', 'اللاعب', '⏱️ الوقت', '📲 مرات', '✅ مراحل', '🏁 وصل'].forEach((x) => tr0.append(el('th', null, x))); tb.append(tr0);
    rows.slice(0, 300).forEach((r, i) => { const tr = el('tr'); const nm = r.p && r.p.reg ? (r.p.n || 'بدون اسم') : '👻 ' + code(r.id); [String(i + 1), nm, mmss(r.sec), String(r.n), String(r.w), String(Math.max(0, r.lv - 1))].forEach((x) => tr.append(el('td', null, x))); tr.onclick = () => r.p && sheet(r.p); tb.append(tr); });
    const wr = el('div'); wr.style.overflowX = 'auto'; wr.append(tb); body.append(wr);
  };
  draw(); return c;
}
function sheet(p) {
  const bg = el('div', 'sheet'); const s = el('div', 'in'); bg.append(s); bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
  const hd = el('div', 'hd'); hd.append(av(p)); const nm = el('div'); nm.append(el('b', null, p.reg ? (p.n || 'بدون اسم') : 'لاعب ' + code(p.id))); hd.append(nm); s.append(hd);
  const kv = (k, v) => { const r = el('div', 'kv'); r.append(el('span', null, k), el('span', null, v)); s.append(r); };
  kv('مسجّل؟', p.reg ? 'اي 👤' : 'لا 👻'); kv('الجهاز', p.plat === 'ios' ? '🍎 آيفون' : '🤖 أندرويد'); kv('المراحل اللي خلّصها', fmt(done(p))); kv('كم مرة فتح اللعبة', fmt(p.sess)); kv('وقت اللعب كله', mmss(p.play || 0)); kv('أول مرة', p.c ? new Date(p.c).toLocaleDateString('ar-KW-u-nu-latn', { day: 'numeric', month: 'short' }) : '—'); kv('آخر لعب', ago(p.last)); kv('اشترى', fmt(p.buys) + ' مرة');
  const hh = el('h3', null, 'كل يوم'); hh.style.marginTop = '12px'; s.append(hh);
  const ds = DAYS.filter((d) => DU[d][p.id] != null);
  if (!ds.length) s.append(el('div', 'muted', 'ما لعب آخر 14 يوم'));
  ds.forEach((d) => kv(new Date(d + 'T12:00:00Z').toLocaleDateString('ar-KW-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'short' }), mmss(DT[d][p.id] || 0) + ' · ' + (DW[d][p.id] || 0) + ' مرحلة · وصل ' + Math.max(0, DU[d][p.id] - 1)));
  document.body.append(bg);
}

// 💬 messages the players sent from the game
function msgsTab(m) {
  const h = el('h2', null, '💬 رسائل اللاعبين'); h.append(el('span', 'n', MSGS ? String(MSGS.length) : '—')); m.append(h);
  m.append(el('p', 'muted', 'اللي كتبوه اللاعبين من «راسلنا» داخل اللعبة'));
  if (MSGS == null) { m.append(el('div', 'center muted', 'ما قدرت أقرا الرسائل')); return; }
  if (!MSGS.length) { m.append(el('div', 'center muted', 'محد كتب للحين')); return; }
  const pm = Object.fromEntries(P.map((p) => [p.id, p]));
  MSGS.forEach((x) => { const r = el('div', 'msg'); const p = pm[x.by]; r.append(p ? av(p) : el('div', 'av', '🙂')); const bb = el('div', 'bb'); bb.append(el('div', 'n', (x.n || (p && p.reg ? p.n : 'لاعب ' + code(x.by))) + ' · مرحلة ' + (x.lvl || 0)), el('div', 'tx', x.text || ''), el('div', 'tm', ago(x.t) + ' · ' + (x.plat === 'ios' ? '🍎' : '🤖'))); if (p) bb.onclick = () => sheet(p); r.append(bb);
    if (CAN) { const d = el('button', 'del', '🗑️'); d.onclick = async () => { if (!confirm('تمسح الرسالة؟')) return; try { await deleteDoc(doc(db, 'msgs', x.id)); MSGS = MSGS.filter((y) => y.id !== x.id); toast('انمسحت ✅'); render(); } catch (e) { toast('ما انمسحت'); } }; r.append(d); }
    m.append(r); });
}
// 🚩 reports from the championship ranking
function reportsTab(m) {
  const h = el('h2', null, '🚩 البلاغات'); m.append(h); m.append(el('p', 'muted', 'اللاعبين اللي بلّغوا عليهم من ترتيب البطولة (اسم أو صورة مو زينة)'));
  if (REPS == null) { m.append(el('div', 'center muted', 'ما قدرت أقرا البلاغات')); return; }
  const G = new Map(); REPS.forEach((r) => { if (!G.has(r.who)) G.set(r.who, { who: r.who, by: new Set(), ts: r.ts }); G.get(r.who).by.add(r.by); });
  h.append(el('span', 'n', String(G.size)));
  if (!G.size) { m.append(el('div', 'center muted', 'ما في بلاغات 👌')); return; }
  const pm = Object.fromEntries(P.map((p) => [p.id, p]));
  [...G.values()].sort((a, b) => b.by.size - a.by.size).forEach((g) => { const p = pm[g.who]; const c = el('div', 'rep'); const hd = el('div', 'h'); hd.append(el('span', 'ty', 'لاعب'), el('span', null, p ? (p.n || 'بدون اسم') : String(g.who || '—')), el('span', 'muted', '× ' + g.by.size + ' · ' + ago(g.ts))); c.append(hd); if (p && p.img) { const im = el('img'); im.src = p.img; c.append(im); } if (p) c.onclick = () => sheet(p); m.append(c); });
}
// 📷 players' own pictures
function photosTab(m) {
  const L = P.filter((p) => p.img); const h = el('h2', null, '📷 صور اللاعبين'); h.append(el('span', 'n', String(L.length))); m.append(h);
  m.append(el('p', 'muted', 'الصور اللي حطوها اللاعبين لنفسهم. دق على أي صورة وتشوف صاحبها.'));
  if (!L.length) { m.append(el('div', 'center muted', 'محد حط صورة للحين')); return; }
  const g = el('div', 'gal'); L.forEach((p) => { const d = el('div'); const im = el('img'); im.src = p.img; im.alt = ''; d.append(im, document.createTextNode(p.n || 'بدون اسم')); d.onclick = () => sheet(p); g.append(d); }); m.append(g);
}

// ---------- what each level has (same rules as the game's engine) ----------
// same level plan as the game (from version 1.1.6): copied from the original game's own level list
const TAB = '3034300001040565000010411790000105106900001051279000011510691600105106928001051179220010512792300204117930001041279150020412791900305126915001051269120020512691200206106900002161069000021610690000215106922111051069221110510692611204127910221041279102210412791022104127910221051268122210510683011205117918113051179181130511782011205117820112051178201120511792222306106900001161069000021610690000316106900003151379171110513791711105117900112051179001120511680022305137900001051379000010512790000205127900002051379110040512692511105106820332051279174430512791744305127917443041279152210412791522104127915221041379132230411793222406106922002161069220021610690000316106900003161069000041412792110104127921101041279211010411790010304117900103051369001010513690010105146911102051279181030512791810305117920101051179241020511792410205137917204051379172040512681321105126813211051068002130510680021305106800213061069220021610692200216106823003161068220041611691800514127915112041279151120412791521304127915213041279152130511690000205116900002051169000020511690000405116900004051169200010511692000105126915003051169180040511691800405137908101051179241020511792410205127910214051279102140611690000216106900003161069180041610691800416106922005141279121110412791211204137915223041279102240412791022405116900001051169000020511690000205116900002051269000050511792410105117924101051078201030511792410405107920105051169250020511692500205126920003051269200030511692000406106800003161068000031610692500416106925004161069250041412791011104147911112041379122130413791221304137912213051269000010512690000105116900002051169000030511690000405107822101051078201020510782810305107822104051179221050511691600205116916002051169240030512692000405126920004061068120021610681000316106800004161068000041611690000514127919111041279191110412791911304127919113041279191130511690000205116900002051169000030511690000305116900003051179221010511792210205117922102051279202040512792020505106812001051269250020512692500205126920004051269200040510781400215127908003151279000041512791811515127918115141279191110412791911104127919212041479092130413791231405106800001051169000020512690000305116900004051269000040512791221205127912212051279272040512792720405117924105051169200020511692000205116922003051169220040511692200406106900002161069000031610681800416106823005161068230051412791011104127910111041379121120413791211404137912114051169000030511690000205126900003051169000020512690000305107920331051079203310512791744305127917443051279174430510681800105106830002051269250030510682600405106826004051078000021510791400315107926004151279250051512792500514127917111041279171110412791711304127917113041279171130510690000105106900001051169000020512690000405126900005051178132020511781320205117813202051179271030512792720405106824001051069160020511692400305126922004051269220040610691800216106922003161269150041610681800516106818005141279171110412791711104127910112041279101120413791322305106800001051169000020511690000305126900004051269000040511791121105117924102051279082130512790821305127910214051069240010511691500205116916003051269170040512692300506106800002161069250031610680000416106918005161069180051412791521104127919222041379171130413791711304137917113051169000020511690000205116900002051069000040512690000505137908101051179181020510792000305107920003051279082140510691800205106918002051069180020512692300405116925004051079100021510791400315107910004151078300051510783000514127919111041279191110412791021204127910212041279122230511690000205116900002051169000030511690000305126900004051078002120510780021205127912212051379172040513791720405106922002051069220020512691800305106912004051269200050610681200216126911003161069220041610692200416106822005141279211110412792111104127919112041379101140413791011405136900002051169000020511690000305116900003051169000040511791800205137908101051279122130512791021405127910214051069180020510691800205106918002051069180020511692700306106912002161068000031610690000416106820005161369180061412791011104127910111041279151130412791511304127915113051069000010510690000105116900002051269000040512690000405117927331051179273310512791744305127917443051279174430510682000205106820002051068200020510682800405126922005061169080021610680000316116900004161068250051610682500514147911111041479111110412791511204127915112051079261130511690000205116900002051369000030511690000405116900004051178181110511781811105117918103051179181030510792400405106920002051069200020512691700305126917004051269220050510791000215107804003151279130041512790021515127908216141279211110412792132204137919113041379191130413791911305126900002051269000020512690000205126900004051269000050513790810105137908101051179251030511792510305127908214051068180020510681800205106818002051269170040512692500506106815002161068000021611692300416106917005161269110061412791222104127912221041279211120412792111204127910113051269000020512690000205116900003051169000040511690000405117924111051178132020511781320205127910213051279102130510691600205106916002051169150030510692800405126923005061069080021611691700416116917004161069250061610692500614137919211041479121120413791911304137919113041379191130512690000105126900001051269000020513690000405136900004051078281020510782810205117920003051069162140510691621405126918001051269180010511692000305126922004051169180050610681300216106813002161369170041610691800516116918006141279152110412791011204127910113041279101130512791221405106800001051169000020512690000305116900002051269000030511792010105117920101051179150020512791744305127917443051269220020512692200205126922002051169200040512692200506116900002161269110041612691100416126917005161269170051412791011104127912112041379151130413791511304137915113051269000010512690000105126900002051269000040512690000505107924002051079240020510792400205117900004051179000040512691700205126917002051169200030512691700205106928004051078100021510791200315127900004151079000051513790000614137919111041479182220413791511304137915113051279122140512690000105116900002051269000030511690000405116900004051179181020511791810205117918102051178092030511780920305126918002051269180020512691800205126918004051269230050610681300316106813003161069150041610681300516106813005141479091110414790911104127915112041279152130412791521305126900002051269000020512690000205126900002051269000040511791810205117918102051179220030511792200305117922003051069240020510692400205126923003051269180040512692000505107900002151078140031512791021415127908215151279082151';
function row(n) { let i = n - 1; if (i >= 587) i = 100 + ((i - 100) % 487); const t = TAB.substr(i * 11, 11); return { cap: +t[0], K: +t.substr(1, 2), R: +t[3], colors: +t[4], hp: +t.substr(5, 2), lock: +t[7], tier: +t[9], hard: t[10] === '1' }; }
function lvInfo(n) {
  const T = row(n), k = n > 2 && T.hard ? 'hard' : (n >= 13 && n % 10 === 3 ? 'bonus' : 'normal');
  return { k, jars: Math.max(3, T.K - (k === 'bonus' ? 1 : 0)), colors: Math.min(8, T.colors), hidden: n < 6 ? 0 : Math.min(40, T.hp), locks: n < 19 ? 0 : T.lock, tier: T.tier, cap: T.cap };
}
function lvNew(n) {
  const out = [];
  if (n === 1) out.push('المرحلة التعليمية (٥ خطوات)');
  if (n === 6) out.push('أول مرحلة فيها حلاو مخفي (الرمادي) — يمكن ما فهموه');
  if (n === 19) out.push('أول مرحلة فيها خيوط مقفلة');
  const i = lvInfo(n), p = n > 1 ? lvInfo(n - 1) : null;
  if (i.k === 'hard' && (!p || p.k !== 'hard')) out.push('بداية ٥ مراحل صعبة ورا بعض (كل ٢٥ مرحلة)');
  if (i.k === 'hard') out.push('مرحلة صعبة — درجة ' + i.tier + ' من ٥');
  else if (i.tier >= 4) out.push('درجة صعوبتها ' + i.tier + ' من ٥ (آخر الموجة)');
  return out;
}


// 🎛️ the game: where players get stuck + level difficulty from the site
const AWAY = 3 * 864e5;
const KIND = { easy: { jars: -1, hidden: 0.5 }, easy2: { jars: -2, hidden: 0, locks: 0, ropes: 1 }, hard: { jars: 1, hidden: 1.4 } };
const diffName = (d) => d.jars < -1 || d.ropes > 0 ? 'أسهل وايد' : d.jars < 0 ? 'أسهل شوي' : d.jars > 0 ? 'أصعب شوي' : 'معدّلة';
const diffAt = (n) => (CFG.diff || []).find((d) => n >= +d.from && n <= +(d.to || d.from));
async function saveDiff(L) { const C = Object.assign({}, CFG, { diff: L }); if (!DEMO) await setDoc(doc(db, 'cfg', 'main'), { json: JSON.stringify(C), t: Date.now() }, { merge: true }); CFG = C; }
function gameTab(m) {
  m.append(el('h2', null, '🧱 وين يعلقون وليش'), el('p', 'muted', 'المراحل اللي فيها مشكلة: ناس وقفوا عندها وما رجعوا، أو يعيدونها وايد، أو تنسد عليهم'));
  const now = Date.now(), left = {}; P.forEach((p) => { if (p.last && now - p.last > AWAY) { const l = p.lvl || 1; left[l] = (left[l] || 0) + 1; } });
  const maxL = Math.max(0, ...Object.keys(LV).map(Number), ...P.map((p) => p.lvl || 0)); const out = [];
  for (let l = 1; l <= maxL; l++) { const x = LV[l] || {}; const st = x.start || 0, w = x.wins || 0, r = x.rst || 0, k = x.stuck || 0, gone = left[l] || 0, wr = st ? w / st : 1, avg = w ? Math.round((x.secs || 0) / w) : 0; const why = []; let score = 0;
    if (gone >= 2) { why.push(fmt(gone) + ' لاعب وقفوا عندها وما رجعوا من 3 أيام وأكثر'); score += gone * 3; }
    if (st >= 5 && wr < 0.6) { why.push('بس ' + Math.round(wr * 100) + '% من اللي بدوها فازوا فيها — صعبة عليهم'); score += (1 - wr) * 10; }
    if (w >= 3 && r > w) { why.push('يعيدونها وايد (' + fmt(r) + ' إعادة مقابل ' + fmt(w) + ' فوز)'); score += r / w * 3; }
    if (w >= 3 && k > w / 2) { why.push('تنسد عليهم وما يبقى لهم حركة (' + fmt(k) + ' مرة)'); score += k / w * 3; }
    if (avg > 240) { why.push('تاخذ وقت طويل: ' + Math.floor(avg / 60) + ' دقايق بالمتوسط'); score += 1; }
    if (!why.length) continue; const i = lvInfo(l); out.push({ l, why: why.concat(lvNew(l)), score, txt: 'بدوها ' + fmt(st) + ' · فازوا ' + fmt(w) + ' · أعادوها ' + fmt(r) + ' · انسدت ' + fmt(k), inf: i.jars + ' برطمان · ' + i.colors + ' ألوان' + (i.hidden ? ' · ' + i.hidden + '% مخفي' : '') + (i.locks ? ' · ' + i.locks + ' قفل' : ''), bad: score >= 6 }); }
  out.sort((a, b) => b.score - a.score);
  if (!out.length) m.append(el('div', 'center muted', 'ما في مرحلة فيها مشكلة للحين 👍'));
  out.slice(0, 25).forEach((o) => { const c = el('div', 'card'); const hd = el('h3', null, 'مرحلة ' + o.l + ' '); hd.append(el('span', 'tagx ' + (o.bad ? 'r' : 'y'), o.bad ? 'مشكلة كبيرة' : 'انتبه لها')); c.append(hd); const ul = el('ul', 'whyl'); o.why.forEach((t) => ul.append(el('li', null, t))); c.append(ul, el('div', 'muted', o.txt + ' — ' + o.inf));
    if (CAN) { const d = diffAt(o.l); const b = el('button', 'big', d ? '↩️ رجّعها مثل ما كانت (' + diffName(d) + ')' : '😌 سهّلها'); b.style.cssText = 'margin-top:8px;font-size:13px;padding:7px 14px'; b.onclick = async () => { const L = (CFG.diff || []).filter((x) => !(o.l >= +x.from && o.l <= +(x.to || x.from))); if (!d) L.push(Object.assign({ from: o.l, to: o.l }, KIND.easy)); try { await saveDiff(L); toast('انحفظ ✅'); render(); } catch (e) { toast('ما انحفظ'); } }; c.append(b); }
    m.append(c); });
  m.append(el('h2', null, '🎚️ صعوبة المراحل'), el('p', 'muted', 'تسهّل أو تصعّب أي مراحل، وتوصل للاعبين على طول بدون تحديث للعبة'));
  const e = el('div', 'card'); const row = el('div'); row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center';
  const f = el('input', 'n'); f.type = 'number'; f.min = 1; f.placeholder = 'من'; const t = el('input', 'n'); t.type = 'number'; t.min = 1; t.placeholder = 'إلى';
  const k = el('select'); for (const [v, tx] of [['easy', 'أسهل شوي'], ['easy2', 'أسهل وايد'], ['hard', 'أصعب شوي']]) { const o = el('option', null, tx); o.value = v; k.append(o); }
  const sv = el('button', 'big', '💾 احفظ'); sv.style.cssText = 'font-size:13px;padding:7px 14px'; sv.disabled = !CAN;
  sv.onclick = async () => { const a = +f.value, b = +t.value || a; if (!a || b < a) return toast('اكتب من مرحلة كم إلى كم'); const L = (CFG.diff || []).filter((d) => +(d.to || d.from) < a || +d.from > b).concat([Object.assign({ from: a, to: b }, KIND[k.value])]); try { await saveDiff(L); toast('انحفظ ✅ — توصل للاعبين أول ما يفتحون اللعبة'); render(); } catch (er) { toast('ما انحفظ'); } };
  row.append(el('span', null, 'من مرحلة'), f, el('span', null, 'إلى'), t, k, sv); e.append(row);
  const L = CFG.diff || []; const lst = el('div'); lst.style.marginTop = '10px';
  if (!L.length) lst.append(el('div', 'muted', 'كل المراحل على صعوبتها الأصلية'));
  L.forEach((d, i) => { const r = el('div', 'kv'); r.append(el('span', null, 'مراحل ' + d.from + (+d.to && +d.to !== +d.from ? '–' + d.to : '') + ': ' + diffName(d))); if (CAN) { const x = el('button', 'more', 'شيل'); x.style.margin = '0'; x.onclick = async () => { const L2 = L.slice(); L2.splice(i, 1); try { await saveDiff(L2); render(); } catch (er) { toast('ما انحفظ'); } }; r.append(x); } lst.append(r); });
  e.append(lst); m.append(e);
}

// ------------------------------------------------------------ login
function showLogin(msg) {
  const m = $('#app'); m.replaceChildren(); $('#out').hidden = true;
  const c = el('div', 'login'); c.append(el('p', null, 'سجّل دخول بحساب الأدمن عشان تشوف اللاعبين'));
  const b = el('button', 'big', 'دخول بقوقل');
  b.onclick = async () => { const pv = new GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' }); try { await signInWithPopup(auth, pv); } catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) { try { await signInWithRedirect(auth, pv); return; } catch (e2) { e = e2; } } showLogin('ما قدرنا ندخل (' + (e.code || e.message) + ')'); } };
  c.append(b); if (msg) c.append(el('p', 'err', msg)); m.append(c);
}
$('#out').onclick = () => signOut(auth);
if (DEMO) { CAN = true; load(); }
else {
  getRedirectResult(auth).catch(() => {});
  onAuthStateChanged(auth, async (u) => {
    const em = ((u && u.email) || '').toLowerCase(); let ok = OWNERS.includes(em); CAN = ok;
    if (u && !ok) { try { const d = await getDoc(doc(db, 'adm', 'list')); const A = d.exists() ? d.data() : {}; CAN = (A.edit || []).includes(em); ok = CAN || (A.view || []).includes(em); } catch (e) { } }
    if (u && ok) { $('#out').hidden = false; load(); }
    else { if (u) { signOut(auth); showLogin('الحساب ' + u.email + ' مو مسموح له'); } else showLogin(); }
  });
}

// ------------------------------------------------------------ demo data (only with #demo, to see the look)
function demo() {
  const now = Date.now(); DAYS = [...Array(15)].map((_, i) => dayKey(now - i * 864e5)); MON = DAYS.slice(0, 1);
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); const names = ['أبو فهد', 'نوره', 'Sara', 'بو خالد', 'مريم', 'عبدالله', 'شهد', 'Hamad', 'دانة', 'يوسف'];
  P = [...Array(140)].map((_, i) => { const reg = i < 38; const lvl = reg ? R(5, 180) : (Math.random() < .6 ? R(1, 10) : R(11, 90)); return { id: 'u' + (1e6 + i * 7919).toString(36) + 'x' + i, signed: reg, n: reg ? names[i % 10] : '', img: reg && i % 3 === 0 ? 'a' : '', lvl, c: now - R(0, 14) * 864e5, last: now - R(0, 6 * 864e5 / 1000) * 1000, plat: i % 3 ? 'android' : 'ios', sess: R(1, 40), play: R(60, 20000), buys: i % 17 === 0 ? 1 : 0 }; });
  P.forEach((p) => { if (p.img) p.img = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#FF8A1F"/><text x="20" y="27" font-size="20" text-anchor="middle">😎</text></svg>'); });
  DU = {}; DT = {}; DN = {}; DW = {}; DD = {};
  DAYS.forEach((d, i) => { DU[d] = {}; DT[d] = {}; DN[d] = {}; DW[d] = {}; P.forEach((p) => { if (Math.random() < (i === 0 ? .35 : .25)) { DU[d][p.id] = p.lvl; DT[d][p.id] = R(30, 3600); DN[d][p.id] = R(1, 6); DW[d][p.id] = R(0, 14); } });
    const h = {}; for (let k = 0; k < 24; k++) h['h' + k] = Math.round(R(1, 8) * (k >= 19 && k <= 23 ? 3 : 1)); DD[d] = Object.assign({ sess: R(60, 140), play: R(20000, 60000), buys: i % 4 === 0 ? 1 : 0 }, h, i % 4 === 0 ? { ['buy_' + ['vip', 'coins2', 'starter'][i % 3]]: 1, sl: [{ p: ['vip', 'coins2', 'starter'][i % 3], price: [1.5, 0.99, 2.5][i % 3], cur: 'KWD', t: now - i * 864e5 - 3600e3, plat: 'ios', s: i % 2 === 0 }] } : {}); });
  LV = { 19: { start: 40, wins: 20, rst: 30, stuck: 8, secs: 4000 }, 26: { start: 30, wins: 14, rst: 20, stuck: 3, secs: 5000 } };
  MSGS = [{ id: 'm1', by: P[2].id, n: 'نوره', text: 'اللعبة حلوة بس المرحلة 26 صعبة وايد', lvl: 26, plat: 'ios', t: now - 3600e3 }, { id: 'm2', by: P[60].id, n: '', text: 'ابي اكثر كوينز', lvl: 12, plat: 'android', t: now - 86400e3 }];
  REPS = [{ id: 'r1', who: P[5].id, by: 'x1', ts: now - 7200e3 }, { id: 'r2', who: P[5].id, by: 'x2', ts: now - 5200e3 }];
  CFG = { diff: [{ from: 19, to: 19, jars: -1, hidden: .5 }] };
}
