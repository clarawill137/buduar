// ✦ Будуар — интерфейс: панель на весь экран, два крыла — 🔥 Страсть (профиль · ⚖ Химия · 🎰 Машина · 🎛 Пульт) и
// 💗 Романтика 0.4 (профиль · ⚖ · 💌 Машина · 🎛 Пульт — rui.js), общие 📚 и ⚙;
// листы-редакторы, пульт сцены (он же — в Пульте близости Life), сторож под постом. 0.3: вайбы горят по Life,
// «🌐 Общее» — в Life → Правила сцены; плавающей 🌹 и строки под постом нет (у Life есть кнопка, плитка и чипы).
// Все тапы — data-bd, один слушатель на документе: так кнопки работают и в своей панели, и внутри листов Life.

import * as F from './fit.js';
import * as C from './core.js';
import * as S from './store.js';
import * as AI from './ai.js';
import * as R from './rcore.js';
import * as RU from './rui.js';
import * as RL from './rules.js';
import * as M from './mate.js';
import { str, txt, arr, num, clamp, esc, norm, short, plural, similar } from './kit.js';
import { KINKS, CATS, LIMITS, STYLES, PRESETS, PHASES, TONES, STATES, ROLES, WITH, MODE_ICOS, TAG_COLORS, LIFE_ST, LIFE_BEH, catKink, limitById, styleById, catName, toneName, phaseName } from './catalog.js';
import { rlimitById, rwhenName, RSTATES } from './rcatalog.js';

export { rwhenName };

const ctx = () => SillyTavern.getContext();
let A = null;   // api Life
export function setApi(a) { A = a; }
export const api = () => A;

const MODULE = 'buduar';
export function cfg() {
    const ext = ctx().extensionSettings;
    if (!ext[MODULE] || typeof ext[MODULE] !== 'object') ext[MODULE] = {};
    return C.cfgFix(ext[MODULE]);
}
export const saveCfg = () => { try { ctx().saveSettingsDebounced(); } catch { /* */ } };

const ui = { tab: 'passion', wing: 'passion', who: '', key: '', line: null, filter: 'all', q: '', tagF: '', kAll: false, libQ: '', libTag: '', profOpen: false, modeDraft: null, ccm: null, mach: { vibes: ['canon'], n: 4, dice: true, busy: false, cards: [] }, chemB: '', open: new Set(), busy: new Set(),
    // 0.4 — 💗 романтика
    rfilter: 'all', rq: '', rtagF: '', rAll: false, rmach: { vibes: ['canon'], n: 4, dice: true, busy: false, cards: [] } };

// ───────────── подсказки ❓ ─────────────

const HELP = {
    base: ['Основа', 'Стабильный минимум: держится всегда, пока идёт интим. Стиль — как он по умолчанию. «Никогда» уходит модели в самый конец промпта и сверяется сторожем под постом. «Только если» снимается только её прямой просьбой в посте.'],
    kinks: ['Фетиши', 'У каждого: да / может / фантазия / нет; сила — насколько заметно в ответе (это не шанс!); частота — кубик перед ответом; когда — фазы Life и вайбы. ⏸ — пауза: лежит в профиле, но кубик его не трогает. Сколько уходит за ответ — лимит в «Профиле» или общий в ⚙.'],
    modes: ['Вайбы', 'Флирт, искра или свой — у каждого вне постели. Своего состояния у Будуара нет: вайб горит, когда это говорит Life — состояние во «Внутри» (Летописец ставит сам по постам, или ты руками) и «Поведение на сцену» в Пульте мастера (ставишь ты). Здесь к вайбу — только его: «как это у него» и фетиши, которые кубиком всплывают, пока он горит. Секс, прелюдию и «после» ведёт Life — это не вайбы. Общие заметки сцены с шансом — в Life → Правила сцены.'],
    // 0.6
    rules: ['Правила в сексе', 'Граница — чего не бывает никогда; правило — что обязано быть: согласие, стоп-слово, забота после. Список один на всех людей, чаты и эпохи. Уходит модели в самый конец промпта, после границ, пока идёт секс — и уже в тот ответ, к которому ведёт твой пост. Главнее пресета, оттенка, фетишей и кубика. Если для правила нужно твоё «да», а в посте его нет, — он спрашивает и отдаёт ход тебе, за тебя не отвечает. Летописец сверяет пост: правило пропущено — чип под постом, тап — «Поправить». Тап по правилу — чьё оно и когда; ⏸ — пауза.'],
    pult: ['Пульт сцены', 'Фетиш: тап — 🔥 в фокус (без броска), ещё тап — 🚫 сегодня нет, ещё — как обычно; ± — сила на эту сцену. 🔕 — в этом чате ему от Будуара только границы и правила. Вайбы (флирт, искра) тут только видно — ставит их Life: «Внутри» и «Поведение на сцену».'],
    lib: ['Все профили', 'Все люди и эпохи из файла Будуара, не только из этого чата. Тап — открыть и править; ⋯ — в этот чат, файл, аватар, удалить. Копия всего — файлом внизу.'],
    tags: ['Теги', 'Свои метки цветом — на профили и фетиши. Тап по тегу в списке — фильтр. 🏷 — переименовать, перекрасить, убрать.'],
    limit: ['Фетишей за ответ', 'Сколько его фетишей уходит в один ответ. «Общий» — из ⚙. 0 — кубик молчит, идёт только то, что ты взвела в пульте (фокус, «впервые»). Границы уходят всегда.'],
    // 0.4 — романтика
    rbase: ['Основа романтики', 'Как он с ней всегда — в любой сцене, где они вместе: стиль ухаживания, свои слова, градус нежности. Между делом модели уходит коротко (стиль, языки, как зовёт), в «своих» моментах — целиком: что не скажет, как мирится, что его закрывает, что растапливает и ранит. «Никогда» уходит в самый конец промпта всегда, пока она в его сцене или он в разлуке с ней, и сторож сверяет пост. «Только если» снимается её прямой просьбой в посте.'],
    rcards: ['Карточки романтики', 'Жесты, слова, свидания, забота — у каждой: его / может / мечта / не его; сила — насколько заметно; частота — кубик перед ответом; когда — моменты: 🌤 между делом, 💗 на чувствах (Life «эмоц. близость»), 🌹 свидание (место или календарь), 🤝 после ссоры, 🫂 когда ей плохо, 📞 в разлуке, 🎄 праздник. «Между делом» — от шанса остаётся процент из ⚙ и не больше одной за ответ. Ступени с ней: ещё не было → однажды → их обычное — двигает Летописец.'],
    rpult: ['Пульт романтики', 'Карточка: тап — 💗 в фокус (без броска, вне момента), ещё тап — 🚫 сегодня нет, ещё — как обычно; ± — сила на сцену. «Впервые» — для того, чего у них ещё не было. Её мечты на потом — тап, и это случится в следующем ответе; 📍 — по месту сцены. Всё взведённое гаснет само, когда сменилась глава (место). Тон, кто делает шаг, где и темп — в Life → «💗 Пульт романтики».'],
    rlimit: ['Карточек за ответ', 'Сколько его карточек романтики уходит в один ответ в «своих» моментах (на чувствах, свидание, после ссоры, когда плохо, разлука, праздник). «Общий» — из ⚙. Между делом — не больше одной. 0 — кубик молчит, идёт только взведённое в пульте.'],
};
const helpBtn = (k) => (HELP[k] ? `<button class="bd-help" data-bd="help" data-v="${k}" aria-label="Подсказка">?</button>` : '');

// ───────────── люди, ключи, профили ─────────────

export const canon = (n) => { try { return A?.canonName?.(n) || str(n); } catch { return str(n); } };
export const same = (a, b) => { try { return A?.sameName ? A.sameName(a, b) : norm(a) === norm(b); } catch { return norm(a) === norm(b); } };
export const userName = () => canon(ctx().name1 || '');
/** Все подряд, как в списке группы, — с рассказчиком и детьми. */
function rawCast() {
    const out = [];
    const add = (n) => { n = canon(n); if (n && !out.some(x => same(x, n))) out.push(n); };
    add(ctx().name1);
    try { (A?.groupMembers?.() || []).forEach(add); } catch { /* */ }
    try { const c = ctx(); if (!c.groupId && c.characters?.[c.characterId]?.name) add(c.characters[c.characterId].name); } catch { /* */ }
    return out;
}
const baseCast = () => rawCast().filter(n => !M.isNarrator(n) && !isMinor(n));
/** Кто в этом чате: персона, группа или карточка — и прикреплённые к чату из «📚 Все профили». Без рассказчика и без тех, кто младше 18. */
export function cast() {
    if (isMinor(userName())) return [];
    const out = baseCast();
    try { for (const x of arr(chat().extra)) if (x?.name && !isMinor(x.name) && !out.some(n => same(n, x.name))) out.push(x.name); } catch { /* */ }
    return out;
}

// ── 0.6.1: возраст. Младше 18 в Будуаре нет никого: ни профиля, ни пары, ни строки модели (в чате 2014-го есть Питер, ему 15)
const ageMemo = new Map();
/** Сколько ему лет в этом чате: дата рождения из Life на день истории, карточка, «Люди» — меньшее из известного; null — нигде не сказано. */
export function ageFor(who) {
    const n = canon(who);
    if (!n || !A) return null;
    const k = `${chatKey()}|${n}`;
    const hit = ageMemo.get(k);
    if (hit && Date.now() - hit.at < 20000) return hit.v;
    const got = [];
    try {
        const list = A.settings?.()?.born?.list || {};
        const x = Object.keys(list).find(y => same(y, n));
        const d = x ? A.parseDate?.(A.worldState?.()?.timestamp?.story_date) : null;
        if (d) got.push(M.ageAt(list[x], d));
    } catch { /* */ }
    let card = '';
    try { card = A.lore?.card?.(n, 6000) || ''; } catch { /* */ }
    got.push(M.ageOf(card));
    if (got.at(-1) === null) try { got.push(M.ageOfNpc(arr(A.settings?.()?.people?.list).find(p => p && [p.name, ...arr(p.aliases)].some(a => same(a, n))))); } catch { /* */ }
    const known = got.filter(v => Number.isFinite(v));
    const v = known.length ? Math.min(...known) : null;
    if (ageMemo.size > 400) ageMemo.clear();
    ageMemo.set(k, { at: Date.now(), v });
    return v;
}
export const isMinor = (who) => { const v = ageFor(who); return v !== null && v < 18; };
/** Будуар молчит целиком: персоне младше 18 — или Летописец записал в постельную сцену того, кому нет 18. */
export function silent() {
    if (isMinor(userName())) return true;
    try { return arr(A?.chatMeta?.()?.lust?.cur?.who).some(w => isMinor(w?.name || w)); } catch { return false; }
}
/** Кто-то младше 18 сейчас в сцене — тогда вне постели никаких намёков. */
export function kidsHere() {
    try { return arr(A?.worldState?.()?.scene?.characters_present).some(n => isMinor(n)); } catch { return false; }
}
export function keyOf(who) {
    try { const x = arr(chat().extra).find(e => same(e.name, who)); if (x?.key) return x.key; } catch { /* */ }
    try { const k = A?.lore?.key?.(who); if (str(k)) return str(k); } catch { /* */ }
    return canon(who);
}
export function prof(who, make = true) {
    if (isMinor(who)) return null;
    const d = S.get();
    const key = keyOf(who);
    if (!d.profiles[key] && make) d.profiles[key] = C.newProfile(key, canon(who));
    return d.profiles[key] || null;
}
const eraLabel = (key) => (String(key).includes('@') ? String(key).split('@')[1] : '');
function avatar(n, cls = '') {
    let src = '';
    try { const p = prof(n, false); if (p?.ava) src = p.ava; } catch { /* */ }
    if (!src) { try { src = A?.avatarUrl?.(n, true) || ''; } catch { /* */ } }
    return src ? `<img class="bd-ava ${cls}" src="${esc(src)}" alt="">` : `<span class="bd-ava bd-ava-t ${cls}">${esc(short(n).slice(0, 1))}</span>`;
}
function avatarOf(p, cls = '') {
    let src = p?.ava || '';
    if (!src) { try { src = A?.avatarUrl?.(p?.name, true) || ''; } catch { /* */ } }
    return src ? `<img class="bd-ava ${cls}" src="${esc(src)}" alt="">` : `<span class="bd-ava bd-ava-t ${cls}">${esc(short(p?.name || '?').slice(0, 1))}</span>`;
}

// ───────────── вайбы (по Life) и теги — имена для всех ─────────────

export const modeName = (id) => (id === 'none' || !id ? 'ничего' : C.modeById(S.get(), id)?.name || id);
export const modeIco = (id) => (id === 'none' || !id ? '◦' : C.modeById(S.get(), id)?.ico || '✦');
const tagById = (id) => S.get().tags.find(t => t.id === id) || null;
const tagPill = (t) => `<span class="bd-tagp" style="--c:${esc(t.color)}">${esc(t.name)}</span>`;
const tagChip = (t, on, act, attrs) => `<button class="bd-chip sm bd-tagc${on ? ' on' : ''}" style="--c:${esc(t.color)}" data-bd="${act}" ${attrs}>${esc(t.name)}</button>`;
const BEH_G = [['warm', 'тепло'], ['spark', 'искра'], ['dark', 'тень'], ['inner', 'внутри']];
/** Справочники Life: состояния «Внутри» и «Поведение на сцену» (мост Life 1.3.2+, иначе — свой запас). */
export function lifeLists() {
    let st = [];
    let beh = [];
    try { st = arr(A?.senses?.stateList?.()).map(x => [str(x.id), str(x.m).toLowerCase() || str(x.id)]).filter(x => x[0]); } catch { st = []; }
    try { beh = arr(A?.senses?.behList?.()).map(x => [str(x.id), str(x.label) || str(x.id), str(x.g)]).filter(x => x[0]); } catch { beh = []; }
    return { st: st.length ? st : LIFE_ST, beh: beh.length ? beh : LIFE_BEH };
}
/** Сигнал Life словом: 'st:playful' → «игрив», 'beh:flirt' → «флиртует». */
export function lifeLabel(sig) {
    const [kind, id] = String(sig || '').split(':');
    const L = lifeLists();
    return ((kind === 'st' ? L.st : L.beh).find(x => x[0] === id) || [])[1] || id || '?';
}
/** Что Life говорит о нём сейчас: ['st:playful', 'beh:flirt'] — состояние «Внутри» и «Поведение на сцену». */
export function lifeSig(who) {
    let st = null;
    let beh = {};
    try { st = A?.senses?.state?.(who) || null; } catch { st = null; }
    try { beh = A?.senses?.beh?.(who) || {}; } catch { beh = {}; }
    return C.lifeSignals(st, beh);
}
/** Для трекера Life: у кого какой вайб горит. */
export function vibesLabel() {
    if (cfg().modesOn === false || !S.isReady()) return '';
    const out = [];
    for (const n of scenePeople(false)) {
        if (same(n, userName())) continue;
        const ids = C.vibesOf(S.get().modes, lifeSig(n));
        if (ids.length) out.push(`${ids.map(modeIco).join('')} ${short(n)}`);
    }
    return out.join(' · ');
}
/** «Как он в постели» из Life «Внутри» — для переноса в основу. */
function lifeBed(who) {
    try {
        const all = A?.settings?.()?.sim?.prof || {};
        const k = str(A?.lore?.key?.(who)) || canon(who);
        const pr = all[k] || all[Object.keys(all).find(x => same(x, who)) || ''];
        return arr(pr?.bed).map(t => txt(t)).filter(Boolean);
    } catch { return []; }
}

// ───────────── состояние чата: сцена, журнал, сторож ─────────────

const LSC = 'buduar_chat_v1';
const chatKey = () => { try { const c = ctx(); return String(c.getCurrentChatId?.() || c.chatId || ''); } catch { return ''; } };
let restoredFor = '';
export function chat() {
    const c = ctx();
    const cm = c.chatMetadata || (c.chatMetadata = {});
    if (!cm.buduar || typeof cm.buduar !== 'object') cm.buduar = {};
    const s = cm.buduar;
    // страховка, как у Character Chemistry: копия состояния сцены в браузере; запись чата оборвалась — берём свежее
    const k = chatKey();
    if (k && restoredFor !== k) {
        restoredFor = k;
        try {
            const b = JSON.parse(localStorage.getItem(LSC) || '{}')[k];
            if (b && typeof b === 'object' && num(b.at, 0) > num(s.at, 0) + 1000) Object.assign(s, { scene: b.scene, extra: b.extra, mute: b.mute, at: b.at });
        } catch { /* */ }
    }
    if (!s.scene || typeof s.scene !== 'object') s.scene = {};
    const sc = s.scene;
    for (const x of ['focus', 'off', 'adj']) if (!sc[x] || typeof sc[x] !== 'object') sc[x] = {};
    for (const x of ['cue', 'lift']) if (!Array.isArray(sc[x])) sc[x] = [];
    delete sc.cueG;   // 0.3: жесты «к месту в следующий ответ» — в 0.4 их ведёт пульт романтики (sc.r)
    // 0.4 — сцена романтики: фокус, «сегодня нет», ±, впервые, её заказ; ch — с какой главы (сменилась — гаснет)
    if (!sc.r || typeof sc.r !== 'object') sc.r = {};
    for (const x of ['focus', 'off', 'adj']) if (!sc.r[x] || typeof sc.r[x] !== 'object') sc.r[x] = {};
    if (!Array.isArray(sc.r.cue)) sc.r.cue = [];
    if (sc.r.first === undefined) sc.r.first = null;
    if (sc.r.ch === undefined) sc.r.ch = null;
    if (sc.askAt === undefined) { sc.askAt = null; sc.go = false; }   // 0.6: о чём просит её последний пост (lift, go) и какой это пост
    for (const x of ['guard', 'log', 'ind']) if (!s[x] || typeof s[x] !== 'object' || Array.isArray(s[x])) s[x] = {};
    delete s.mode;   // 0.2 держал свои «режимы» — в 0.3 вайбы горят по Life
    for (const x of ['extra', 'mute']) if (!Array.isArray(s[x])) s[x] = [];
    // сторож 0.1 лежал по номеру поста без свайпа — теперь по свайпу
    for (const [i, g] of Object.entries(s.guard)) if (g && Array.isArray(g.list)) s.guard[i] = { [c.chat?.[i]?.swipe_id ?? 0]: g };
    return s;
}
/**
 * Сцена пульта вместе с тем, что её последний пост попросил прямо: «только если» снято (lift), ведёт к сексу (go).
 * Держится, пока этот пост последний, — и на свайпах ответа тоже; её следующий пост — гаснет.
 */
export function sceneNow() {
    const st = chat().scene;
    const ch = ctx().chat || [];
    let u = ch.length - 1;
    while (u >= 0 && (!ch[u]?.is_user || ch[u]?.is_system)) u--;
    const mine = u >= 0 && st.askAt === u;
    return { ...st, lift: mine ? st.lift : [], go: mine && !!st.go };
}
let bt = 0;
export function saveChat() {
    const c = ctx();
    try { chat().at = Date.now(); } catch { /* */ }
    try { if (typeof c.saveMetadataDebounced === 'function') c.saveMetadataDebounced(); else c.saveMetadata?.(); } catch { /* */ }
    clearTimeout(bt);
    bt = setTimeout(() => {
        const k = chatKey();
        if (!k) return;
        try {
            const s = chat();
            const all = JSON.parse(localStorage.getItem(LSC) || '{}');
            all[k] = { scene: s.scene, extra: s.extra, mute: s.mute, at: s.at || Date.now() };
            const keys = Object.keys(all).sort((a, b) => num(all[b]?.at, 0) - num(all[a]?.at, 0));
            for (const x of keys.slice(40)) delete all[x];
            localStorage.setItem(LSC, JSON.stringify(all));
        } catch { /* места нет — не страшно */ }
    }, 400);
}
/** Сторож у поста i — для того свайпа, что сейчас на экране. */
export function guardOf(i, m = null) {
    const g = chat().guard?.[i];
    if (!g) return null;
    if (Array.isArray(g.list)) return g;
    const sw = (m || ctx().chat?.[i])?.swipe_id ?? 0;
    return g[sw] || null;
}

// ───────────── тосты ─────────────

export function toast(kind, html, title = '🌹 Будуар', o = {}) {
    try { if (A?.toast) return A.toast(kind, html, title, o); } catch { /* */ }
    try { window.toastr?.[kind]?.(html, title, { escapeHtml: false, ...o }); } catch { /* */ }
}

// ───────────── панель ─────────────

function host() {
    let dlg = document.getElementById('bd-dialog');
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'bd-dialog';
    dlg.innerHTML = '<div id="bd-app"><div class="bd-top"></div><div class="bd-people"></div><div class="bd-tabs"></div><div class="bd-body"></div><div class="bd-sheet-host"></div></div>';
    document.body.append(dlg);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (!closeSheet()) close(); });
    return dlg;
}
export const isOpen = () => !!document.getElementById('bd-dialog')?.open;

const ROM_TABS = ['romance', 'rchem', 'rmachine', 'rpult'];
export async function open(tab = '', who = '') {
    if (!A) { toast('warning', 'Будуар живёт рядом с Life, а Life не найден (нужен мост LifeBridge)'); return; }
    if (!A.hasChat?.()) { toast('info', 'Сначала открой чат'); return; }
    await S.load(cfg().file);
    dropMate();
    if (tab === 'tender') tab = 'romance';   // 0.3 «💗 Нежность» — теперь крыло романтики
    const rules = tab === 'rules';           // 0.6: 📜 — сразу список правил
    if (rules) tab = 'passion';
    if (tab) { ui.tab = tab; if (ROM_TABS.includes(tab)) ui.wing = 'romance'; else if (!['lib', 'cfg'].includes(tab)) ui.wing = 'passion'; }
    const people = cast();
    noteMinors();
    if (who && isMinor(who)) toast('info', `${esc(short(canon(who)))} младше 18 — в Будуаре такого профиля нет`);
    else if (who) { ui.who = canon(who); ui.key = ''; }
    if (!ui.who || !people.some(n => same(n, ui.who))) ui.who = people.find(n => !same(n, userName())) || people[0] || '';
    if (ui.key && !S.get().profiles[ui.key]) ui.key = '';
    const dlg = host();
    if (dlg.open) closeSheet();   // открыли снаружи (плитка Life, 🌹, из поста) — старый лист не висит поверх
    render();
    if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
    const app = dlg.querySelector('#bd-app');
    app.classList.remove('on');
    requestAnimationFrame(() => requestAnimationFrame(() => app.classList.add('on')));
    if (rules) rulesSheet();
}
export function close() {
    const dlg = document.getElementById('bd-dialog');
    if (!dlg) return;
    closeSheet();
    dlg.querySelector('#bd-app')?.classList.remove('on');
    setTimeout(() => { if (dlg.open) dlg.close(); }, 180);
}
let rt = 0;
export function renderSoon() { clearTimeout(rt); rt = setTimeout(() => { if (isOpen()) render(); }, 90); }

const WINGS = {
    passion: [['passion', '🔥', 'Страсть'], ['chem', '⚖', 'Химия'], ['machine', '🎰', 'Машина'], ['pult', '🎛', 'Пульт'], ['lib', '📚', ''], ['cfg', '⚙', '']],
    romance: [['romance', '💗', 'Романтика'], ['rchem', '⚖', 'Химия'], ['rmachine', '💌', 'Машина'], ['rpult', '🎛', 'Пульт'], ['lib', '📚', ''], ['cfg', '⚙', '']],
};
/** Та же вкладка в другом крыле: химия ↔ химия, пульт ↔ пульт. */
const TWIN = { passion: 'romance', chem: 'rchem', machine: 'rmachine', pult: 'rpult', romance: 'passion', rchem: 'chem', rmachine: 'machine', rpult: 'pult' };
/** Чей профиль сейчас открыт: из этого чата (ui.who) или из «📚 Все профили» (ui.key). */
function curP() { const d = S.get(); return ui.key && d.profiles[ui.key] ? d.profiles[ui.key] : (ui.who ? prof(ui.who) : null); }

export function render() {
    const app = document.querySelector('#bd-app');
    if (!app) return;
    const p = curP();
    const era = p ? eraLabel(p.key) : '';
    if (ui.tab === 'common') ui.tab = 'pult';   // 0.2 «🌐 Общее» → Life → Правила сцены
    if (ui.tab === 'tender') ui.tab = 'romance';
    if (ROM_TABS.includes(ui.tab)) ui.wing = 'romance';
    else if (!['lib', 'cfg'].includes(ui.tab)) ui.wing = 'passion';
    const rom = ui.wing === 'romance';
    app.classList.toggle('rom', rom);
    app.querySelector('.bd-top').innerHTML = `<span class="bd-logo">${rom ? '💌' : '🌹'}</span><b>${rom ? 'Романтика' : 'Будуар'}</b>${era ? `<small class="bd-era">🕰 ${esc(era)}</small>` : ''}<span class="bd-sp"></span>
        <span class="bd-wing"><button class="${rom ? '' : 'on'}" data-bd="wing" data-v="passion">🔥</button><button class="${rom ? 'on' : ''}" data-bd="wing" data-v="romance">💗</button></span><button class="bd-x" data-bd="close" aria-label="Закрыть">✕</button>`;
    const people = cast();
    const hidePeople = ['pult', 'rpult', 'cfg', 'lib'].includes(ui.tab);
    const lib = ui.key && p && !people.some(n => keyOf(n) === p.key) ? `<button class="bd-person on" data-bd="lib-back">${avatarOf(p)}<span>📚 ${esc(short(p.name))}</span></button>` : '';
    app.querySelector('.bd-people').innerHTML = hidePeople ? '' : lib + people.map(n => `<button class="bd-person${!lib && same(n, ui.who) ? ' on' : ''}" data-bd="who" data-v="${esc(n)}">${avatar(n)}<span>${esc(short(n))}${same(n, userName()) ? ' · ты' : ''}${arr(chat().mute).includes(keyOf(n)) ? ' 🔕' : ''}</span></button>`).join('');
    app.querySelector('.bd-tabs').innerHTML = WINGS[ui.wing].map(([id, ic, l]) => `<button class="bd-tab${ui.tab === id ? ' on' : ''}" data-bd="tab" data-v="${id}">${ic}${l ? ` ${l}` : ''}</button>`).join('');
    const body = app.querySelector('.bd-body');
    const keep = body.scrollTop;
    let html = '';
    try {
        if (ui.tab === 'passion') html = p ? viewPassion(p) : empty();
        else if (ui.tab === 'romance') html = p ? RU.viewRomance(p) : empty();
        else if (ui.tab === 'rchem') html = p ? RU.viewChem(p) : empty();
        else if (ui.tab === 'rmachine') html = p ? RU.viewMachine(p) : empty();
        else if (ui.tab === 'rpult') html = RU.rpultHtml(false);
        else if (ui.tab === 'chem') html = p ? viewChem(p) : empty();
        else if (ui.tab === 'machine') html = p ? viewMachine(p) : empty();
        else if (ui.tab === 'pult') html = pultHtml(false);
        else if (ui.tab === 'lib') html = viewLib();
        else html = viewCfg();
    } catch (e) { console.warn('[Будуар] вид', e); html = `<div class="bd-empty">Что-то сломалось: ${esc(e?.message || e)}</div>`; }
    body.innerHTML = html;
    body.scrollTop = keep;
}
const empty = () => `<div class="bd-empty">${isMinor(userName()) ? 'Персона этого чата младше 18 — Будуар тут молчит.' : 'В этом чате пока никого — открой чат с персонажем или группой.'}</div>`;
const sec = (t, sub = '', help = '') => `<div class="bd-sec"><b>${t}${help ? ` ${helpBtn(help)}` : ''}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
const chip = (on, act, attrs, label, cls = '') => `<button class="bd-chip${on ? ' on' : ''}${cls ? ` ${cls}` : ''}" data-bd="${act}" ${attrs}>${label}</button>`;
// 0.5: тело к телу (fit.js) — размер, теснота, первый раз
function fitBlock(p) {
    const f = p.base.fit || {};
    const sel = (path, list, v, dice) => `<select class="bd-in" data-bd-in="fit.${path}"><option value="">—</option>${dice ? `<option value="dice"${v === 'dice' ? ' selected' : ''}>🎲 кубиком</option>` : ''}${list.map(([k, l]) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const rolled = (v, r, list) => (v === 'dice' && r ? ` <small>выпало: ${esc(list.find(x => x[0] === r)?.[1] || r)}</small>` : '');
    return `<label class="bd-l">🌸 Тело к телу <small>кубик сцены решает, как подходят друг другу</small></label>
        <div class="bd-add2"><label class="bd-f"><span>размер${rolled(f.size, f.sizeRoll, F.SIZE)}</span>${sel('size', F.SIZE, f.size, true)}</label><label class="bd-f"><span>теснота${rolled(f.tight, f.tightRoll, F.TIGHT)}</span>${sel('tight', F.TIGHT, f.tight, true)}</label></div>
        ${(f.size === 'dice' && f.sizeRoll) || (f.tight === 'dice' && f.tightRoll) ? '<button class="bd-chip" data-bd="fit-reroll">🎲 бросить заново</button>' : ''}
        <label class="bd-f"><span>первый раз</span><select class="bd-in" data-bd-in="fit.first"><option value="">—</option><option value="yes"${f.first === 'yes' ? ' selected' : ''}>да — ещё не было</option><option value="no"${f.first === 'no' ? ' selected' : ''}>уже было</option></select></label>
        ${f.first === 'no' && (f.firstWith || f.firstAt) ? `<div class="bd-hint">🌸 был: ${esc(f.firstWith ? short(f.firstWith) : '')}${f.firstAt ? ` · ${esc(f.firstAt)}` : ''} <button class="bd-chip sm ghost" data-bd="fit-first-back">вернуть «первый раз»</button></div>` : ''}`;
}
const field = (path, v, label, ph) => `<label class="bd-f"><span>${esc(label)}</span><input class="bd-in" data-bd-in="${path}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
/** Поле основы романтики (p.romance.base). */
const field2 = (path, v, label, ph) => `<label class="bd-f"><span>${esc(label)}</span><input class="bd-in" data-bd-rin="${path}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
const dots = (n, max = 5) => `<span class="bd-dots">${'●'.repeat(n)}<i>${'●'.repeat(max - n)}</i></span>`;
const stLabel = (s) => (STATES.find(x => x[0] === s) || STATES[0]);

// ───────────── 🔥 Страсть: профиль, основа, режимы, фетиши, желания ─────────────

// 0.6.1 — с кем он (mate.js): её выбор → супруги по «Семье» Life → влечение по Life → пара этой эпохи из другого чата
/** Родня: «Семья» этого чата и, чтобы Тони и в 2014-м был отцом, — других чатов (помню в файле). */
function kinLinks() {
    let here = [];
    try { here = arr(A?.chatMeta?.()?.kin?.links).filter(l => l?.a && l?.b && l?.rel).map(l => ({ a: str(l.a, 60), b: str(l.b, 60), rel: l.rel })); } catch { here = []; }
    const d = S.get();
    const k = chatKey();
    if (k && S.isReady() && JSON.stringify(d.kin[k]?.links || []) !== JSON.stringify(here)) {
        if (here.length) d.kin[k] = { at: Date.now(), links: here }; else delete d.kin[k];
        for (const x of Object.keys(d.kin).sort((a, b) => num(d.kin[b]?.at, 0) - num(d.kin[a]?.at, 0)).slice(12)) delete d.kin[x];
        S.save();
    }
    return { here, all: [...here, ...Object.entries(d.kin).filter(([x]) => x !== k).flatMap(([, v]) => arr(v?.links))] };
}
let mateCx = null;
const dropMate = () => { mateCx = null; };
export const onChatChanged = () => { dropMate(); ageMemo.clear(); };
/** Всё, по чему видно пару, — снимком на полторы секунды: список людей спрашивает его на каждого. */
function mateNow() {
    const k = chatKey();
    if (mateCx && mateCx.k === k && Date.now() - mateCx.at < 1500) return mateCx;
    const kin = kinLinks();
    const memo = new Map();
    const heads = new Map();
    const once = (m, key, f) => { if (!m.has(key)) m.set(key, f()); return m.get(key); };
    const kinHead = (n) => once(heads, n, () => { try { return M.kinNames(A?.lore?.card?.(n, 500)); } catch { return []; } });
    const pr = (n) => prof(n, false);
    const I = {
        user: userName(), people: cast(), same,
        can: (a, b) => once(memo, `${norm(a)}|${norm(b)}`, () => !!a && !!b && !same(a, b) && ![a, b].some(n => M.isNarrator(n) || isMinor(n))
            && M.kinOf(kin.all, a, b, same) !== 'kin' && !kinHead(a).some(n => same(n, b)) && !kinHead(b).some(n => same(n, a))),
        own: (n) => pr(n)?.mate || '',
        seen: (n) => pr(n)?.mateSeen || '',
        spouses: (n) => kin.here.filter(l => l.rel === 'spouse' && (same(l.a, n) || same(l.b, n))).map(l => canon(same(l.a, n) ? l.b : l.a)),
        ties: (n) => { try { return arr(A?.senses?.ties?.(n)); } catch { return []; } },
        romance: (n) => R.hasRomance(pr(n)),
        filled: (n) => { const p = pr(n); return !!p && (p.kinks.length > 0 || p.base.style !== 'free' || !!p.base.note || R.hasRomance(p)); },
    };
    mateCx = { k, at: Date.now(), I, got: new Map() };
    return mateCx;
}
/** С кем он и откуда это известно: { name, why, n }. auto — как было бы без её выбора. */
function mateInfo(who, auto = false) {
    const cx = mateNow();
    const key = `${auto ? 'a' : ''}|${norm(who)}`;
    if (cx.got.has(key)) return cx.got.get(key);
    const I = auto ? { ...cx.I, own: (n) => (same(n, who) ? '' : cx.I.own(n)) } : cx.I;
    const r = M.pickMate(who, I);
    cx.got.set(key, r);
    // супруги и влечение — верный знак: помню за профилем этой эпохи, в новом её чате чувств Life ещё не считал
    if (r.name && (r.why === 'kin' || r.why === 'desire')) { const p = prof(who, false); if (p && !same(p.mateSeen, r.name)) { p.mateSeen = r.name; S.save(); } }
    return r;
}
export const mateOf = (who) => mateInfo(who).name;
/** С кем его вообще можно свести: без рассказчика, родни и младших 18; пара — первой. */
export function pairable(who) {
    const { I } = mateNow();
    const mate = mateOf(who);
    return I.people.filter(n => I.can(who, n)).sort((a, b) => Number(same(b, mate)) - Number(same(a, mate)));
}
/** Кто с ним в этой сцене: в постели — тот, кто рядом на самом деле, вне постели — его пара. names — люди сцены. */
export function partnerIn(who, names, hot) {
    const mate = mateOf(who);
    if (!hot) return mate;
    const { I } = mateNow();
    const rest = names.filter(n => I.can(who, n));
    return rest.find(n => same(n, mate)) || rest.find(n => same(n, I.user)) || rest[0] || '';
}
/** Пара открытого профиля: он из этого чата — как в чате; из «📚 Всех профилей» — что помнит он сам. */
const isHere = (p) => keyOf(p.name) === p.key;
function mateFor(p) {
    if (!p) return '';
    if (isHere(p)) return mateOf(p.name);
    return p.mate === '-' ? '' : p.mate || p.mateSeen || '';
}
/** Парой стоял не тот: до 0.6.1 у персоны — первый по списку группы, у остальных — всегда персона. → { from, to } или null. */
function wrongMate(p) {
    const to = mateFor(p);
    if (!to || p.forWho === '-' || (!p.forWho && (!p.pre || !isHere(p)))) return null;
    const user = userName();
    const from = p.forWho || (same(p.name, user) ? rawCast().find(n => !same(n, user)) : user) || '';
    return from && !same(from, to) ? { from, to } : null;
}
/** Модель пишет профиль — запомнить, под кого ('-' — пары пока нет). Собранный до 0.6.1 остаётся «под того», пока не перепишет. */
function noteMade(p) {
    if (p.forWho) return;
    p.forWho = wrongMate(p)?.from || mateFor(p) || (p.pre ? '' : '-');
}
const MATE_WHY = { own: 'выбрала ты', back: 'он выбран парой в другом профиле', kin: 'супруги — «Семья» в Life', seen: 'так в другом чате этой эпохи', only: 'больше тут никого', filled: 'только этот профиль заполнен', user: 'пока Life не знает другого' };
const mateWhy = (r) => (r.why === 'desire' ? `по Life: влечение ${r.n}` : MATE_WHY[r.why] || '');
const mateChip = (p) => { const m = mateFor(p); return `<button class="bd-chip sm bd-mate" data-bd="mate-open">💞 ${m ? `с кем: ${esc(short(m))}` : p.mate === '-' ? 'ни с кем' : 'с кем?'}</button>`; };
function mateSheet(again = false) {
    const p = curP();
    if (!p) return;
    ui.sheet = { kind: 'mate' };
    const auto = mateInfo(p.name, true);
    const list = [...new Set([...pairable(p.name), ...(p.mate && p.mate !== '-' ? [p.mate] : [])])].filter((n, i, a) => a.findIndex(x => same(x, n)) === i);
    sheetSet(`💞 С кем ${esc(short(p.name))}`, `
        <div class="bd-hint">Для «зовёт…», «Собрать по карточке», машины, химии, ступеней и романтики. В самой постели Будуар смотрит, кто там на самом деле.</div>
        <div class="bd-row wrap">${chip(!p.mate, 'mate-set', 'data-v=""', `авто${auto.name ? `: ${esc(short(auto.name))}` : ''}`)}${list.map(n => chip(!!p.mate && same(p.mate, n), 'mate-set', `data-v="${esc(n)}"`, `${avatar(n, 'xs')} ${esc(short(n))}`)).join('')}${chip(p.mate === '-', 'mate-set', 'data-v="-"', 'ни с кем')}</div>
        <div class="bd-hint">Авто — ${auto.name ? esc(mateWhy(auto)) : 'пока не знает: в Life нет ни супруга, ни влечения'}.</div>
        <div class="bd-hint">Нет в списке — заведи: 📚 → «＋ Профиль по имени» → «📎 В этот чат».</div>
        <div class="bd-actions"><button class="bd-btn primary" data-bd="sheet-close">Готово</button></div>`, again);
}
/** Плашка в карточке: собрано не под того — переписать одним тапом; потом — вернуть как было. */
function mateFix(p) {
    const back = ui.mateBack?.key === p.key ? ui.mateBack : null;
    if (back) return `<div class="bd-warn bd-matefix">Переписала под ${esc(short(back.to))}: ${back.n} ${plural(back.n, 'строка', 'строки', 'строк')}. <div class="bd-row"><button class="bd-chip" data-bd="mate-undo">↩ вернуть как было</button><button class="bd-chip" data-bd="mate-ok">✓ хорошо</button></div></div>`;
    const w = wrongMate(p);
    if (!w) return '';
    const busy = ui.busy.has('retarget');
    return `<div class="bd-warn bd-matefix">Раньше в паре здесь стояло имя «${esc(short(w.from))}» — строки могли остаться под него, и в страсти, и в романтике.<div class="bd-row"><button class="bd-chip on" data-bd="mate-redo" ${busy ? 'disabled' : ''}>${busy ? '⏳ Переписываю…' : `✨ Переписать под ${esc(short(w.to))}`}</button><button class="bd-chip" data-bd="mate-keep" ${busy ? 'disabled' : ''}>оставить так</button></div></div>`;
}
/** Чей профиль — в своей эпохе младше 18: из «Всех профилей» и копий он тоже уходит. */
function noteMinors() {
    const d = S.get();
    let ch = false;
    for (const n of rawCast()) {
        const p = d.profiles[keyOf(n)];
        const kid = isMinor(n);
        if (p && p.minor !== kid) { p.minor = kid; ch = true; }
    }
    if (ch) S.save();
}

function bodyToday(who) {
    const out = [];
    const f = {};
    const s = A?.senses || {};
    try { const p = s.preg?.(who); if (p?.ow) { f.pregWeek = p.ow; out.push(`${p.ow}-я неделя: без давления на живот, грудь чувствительнее, позы — на боку, сверху, сидя`); } } catch { /* */ }
    try { const h = s.hurt?.(who); if (h?.lvl >= 2) { f.hurt = h.lvl; out.push(`свежие раны (тяжесть ${h.lvl}/4) — не задевать, бережно`); } } catch { /* */ }
    try { const a = s.arm?.(who); if (a && (a.st === 'off' || a.st === 'service')) out.push('протез снят — металлической руки сейчас нет'); else if (a && (a.st === 'broken' || a.st === 'glitch')) out.push('рука барахлит — осторожнее с ней'); } catch { /* */ }
    try { const st = s.stones?.(); if (st && same(st.who, who) && st.lvl >= 2) { f.stones = st.lvl; out.push(st.mode === 'attack' ? 'приступ Камней — тише, медленнее, без нажима' : 'Камни гудят — тело ноет, бережнее'); } } catch { /* */ }
    try { const sl = s.sleep?.(who); if (sl?.debt >= 2) f.sleep = sl.debt; } catch { /* */ }
    return { lines: out, facts: f };
}
function trigsOf(who) {
    try { return arr(A?.senses?.trigs?.(who)).map(x => str(x?.t || x)).filter(Boolean); } catch { return []; }
}

function profileCard(p) {
    const d = S.get();
    const here = cast().some(n => keyOf(n) === p.key);
    const muted = arr(chat().mute).includes(p.key);
    const isUser = same(p.name, userName());
    const n = (s) => p.kinks.filter(k => k.state === s).length;
    return `<div class="bd-card bd-prof">
        <div class="bd-prof-h">${avatarOf(p, 'md')}<div><b>${esc(p.name)}</b><small>${eraLabel(p.key) ? `🕰 ${esc(eraLabel(p.key))} · ` : ''}✅ ${n('yes')} · 🤔 ${n('maybe')} · ✨ ${n('fantasy')} · ⛔ ${p.base.hard.length}${p.max !== null ? ` · за ответ: ${p.max}` : ''}${muted ? ' · 🔕 в этом чате — только границы и правила' : ''}</small>
            <span class="bd-row wrap">${mateChip(p)}${p.tags.map(tagById).filter(Boolean).map(tagPill).join('')}</span></div>
            <button class="bd-chip ghost sm" data-bd="prof-tog">${ui.profOpen ? 'свернуть' : '⚙ профиль'}</button></div>
        ${ui.profOpen ? `
        <label class="bd-l">Фетишей за ответ ${helpBtn('limit')}</label>
        <div class="bd-row">${chip(p.max === null, 'p-max', 'data-v=""', `общий · ${cfg().focusMax}`)}${[0, 1, 2, 3, 4, 5].map(k => chip(p.max === k, 'p-max', `data-v="${k}"`, String(k))).join('')}</div>
        <label class="bd-l">Теги ${helpBtn('tags')}</label>
        <div class="bd-row wrap">${d.tags.map(t => tagChip(t, p.tags.includes(t.id), 'p-tag', `data-id="${t.id}"`)).join('')}<button class="bd-chip add sm" data-bd="tag-new" data-for="p">＋ тег</button></div>
        <div class="bd-actions">
            <button class="bd-btn ghost" data-bd="ava-open">🖼 Аватар</button>
            <button class="bd-btn ghost" data-bd="p-export">⬇ В файл</button>
            <button class="bd-btn ghost" data-bd="p-import">⬆ Из файла</button>
            ${here && !isUser ? `<button class="bd-btn ghost" data-bd="p-mute" data-key="${esc(p.key)}">${muted ? '🔔 Снова слать всё' : '🔕 Без Будуара в этом чате'}</button>` : ''}
        </div>` : ''}
    </div>`;
}

function vibesCard(p) {
    if (cfg().modesOn === false) return '';
    const d = S.get();
    const isUser = same(p.name, userName());
    const here = cast().some(n => keyOf(n) === p.key);
    const sig = here && !isUser ? lifeSig(p.name) : [];
    const on = C.vibesOf(d.modes, sig);
    const now = isUser ? 'За тебя Life состояние не ведёт — за тебя пишешь ты.'
        : !here ? 'Его нет в этом чате — что горит, видно в чате с ним.'
            : `Сейчас по Life: ${sig.length ? esc(sig.map(lifeLabel).join(', ')) : 'ничего'}${on.length ? ` → ${on.map(id => `${esc(modeIco(id))} ${esc(modeName(id))}`).join(', ')}` : ''}`;
    return `<div class="bd-card">
        ${sec('🎭 Вайбы', 'вне постели: флирт, искра, свои — горят по Life; тут — как это у него и что к месту', 'modes')}
        <div class="bd-hint">${now}</div>
        <div class="bd-modes-list">${d.modes.map(m => {
            const nt = p.modeNotes[m.id];
            const cnt = p.kinks.filter(k => k.modes.includes(m.id)).length;
            const lit = on.includes(m.id);
            return `<button class="bd-mode-row${lit ? ' lit' : ''}" data-bd="mode-open" data-v="${m.id}"><span class="bd-mode-ico">${esc(m.ico)}</span><span class="bd-mode-t"><b>${esc(m.name)}${lit ? ' <i>горит</i>' : ''}</b><small>${nt?.note ? `у него: ${esc(str(nt.note, 110))}` : m.life.length ? `когда в Life: ${esc(m.life.map(lifeLabel).join(', '))}` : 'не привязан к Life — не загорится'}</small></span>${cnt ? `<i class="bd-mode-n">${cnt} 🔗</i>` : ''}</button>`;
        }).join('')}</div>
        <div class="bd-actions"><button class="bd-btn" data-bd="mode-new">＋ Свой вайб</button></div>
    </div>`;
}

function viewPassion(p) {
    const b = p.base;
    const pn = mateFor(p);
    const st = styleById(b.style);
    const today = bodyToday(p.name);
    const trigs = cfg().trig ? trigsOf(p.name) : [];
    const lib = C.libidoNow(p, today.facts);
    const f = ui.filter;
    const tf = ui.tagF && tagById(ui.tagF) ? ui.tagF : '';
    const d = S.get();
    const list = p.kinks.filter(k => (f === 'all' || (f === 'pause' ? k.on === false : k.state === f)) && (!tf || k.tags.includes(tf)));
    const many = list.length > 60 && !ui.kAll && !ui.q;
    const shown = many ? list.slice(0, 40) : list;
    const others = Object.keys(d.profiles).filter(k => k !== p.key && !d.profiles[k].minor && norm(k.split('@')[0]) === norm(p.key.split('@')[0]));
    const paused = p.kinks.filter(k => k.on === false).length;
    return `
    ${profileCard(p)}
    ${mateFix(p)}
    <div class="bd-card bd-base">
        ${sec('Основа', 'стабильный минимум — держится всегда, пока идёт интим', 'base')}
        <div class="bd-row">${PRESETS.map(pr => chip(false, 'preset', `data-v="${pr.id}" title="${esc(pr.d.replace('{{user}}', short(userName())))}"`, `✦ ${esc(pr.name)}`, 'ghost')).join('')}</div>
        <label class="bd-l">Стиль по умолчанию</label>
        <div class="bd-row wrap">${STYLES.map(s => chip(b.style === s.id, 'style', `data-v="${s.id}"`, esc(s.name))).join('')}</div>
        ${st?.d ? `<div class="bd-hint">${esc(st.d)}</div>` : ''}
        <textarea class="bd-in" rows="2" data-bd-in="note" placeholder="своими словами: как он обычно, что для него норма">${esc(b.note)}</textarea>
        <label class="bd-l">⛔ Никогда <small>ни он сам, ни с ним</small></label>
        <div class="bd-row wrap">${b.hard.map(h => `<span class="bd-tag no">${esc(limitById(h.k)?.name || h.t)}<button data-bd="hard-del" data-id="${h.id}">✕</button></span>`).join('') || '<span class="bd-hint">пока ничего</span>'}
            <button class="bd-chip add" data-bd="hard-add">＋ граница</button></div>
        <label class="bd-l">⚠ Только если</label>
        ${b.soft.map(x => `<div class="bd-soft"><span><b>${esc(x.t)}</b> — ${esc((x.cond || 'по прямой просьбе').replace(/\{\{user\}\}/g, short(userName())))}</span><button data-bd="soft-del" data-id="${x.id}">✕</button></div>`).join('')}
        <div class="bd-add2"><input class="bd-in" data-bd-new="soft-t" placeholder="что"><input class="bd-in" data-bd-new="soft-c" placeholder="когда можно"><button class="bd-btn" data-bd="soft-add">＋</button></div>
        ${rulesBlock()}
        <label class="bd-l">Тело — всегда</label>
        <textarea class="bd-in" rows="2" data-bd-in="bodyNote" placeholder="что учитывать всегда: старая травма плеча, железная рука слева…">${esc(b.bodyNote)}</textarea>
        <div class="bd-auto"><b>Тело сегодня</b> <small>само из Life${cfg().body ? '' : ' — выключено в ⚙'}</small><div>${today.lines.length ? today.lines.map(esc).join('<br>') : '<span class="bd-hint">ничего особенного</span>'}</div></div>
        <div class="bd-auto"><b>Триггеры → границы</b> <small>из Life${cfg().trig ? '' : ' — выключено в ⚙'}</small><div>${trigs.length ? trigs.map(t => `не задевать: ${esc(t)}`).join('<br>') : '<span class="bd-hint">нет</span>'}</div></div>
        <label class="bd-l">Слова в постели</label>
        ${field('words.call', b.words.call, pn ? `зовёт ${short(pn)}` : 'как зовёт', '«куколка», по имени…')}
        ${field('words.never', b.words.never, 'никогда не скажет', '«детка», грубое слово…')}
        ${field('words.lang', b.words.lang, 'язык', 'по-русски шёпотом, бруклинский сленг…')}
        <label class="bd-l">Желание <small>сейчас: ${['', 'почти нет', 'слабое', 'обычное', 'сильное', 'очень сильное'][lib.lvl]}${lib.why.length ? ` — ${esc(lib.why.join(', '))}` : ''}</small></label>
        <div class="bd-row">${[1, 2, 3, 4, 5].map(n => chip(b.libido.lvl === n, 'libido', `data-v="${n}"`, String(n))).join('')}</div>
        ${field('libido.note', b.libido.note, 'желание', 'что питает или глушит')}
        ${field('after', b.after, 'после', 'обнять, вода, молчать…')}
        ${field('cold', b.cold, 'гасит', 'что гасит желание')}
        ${field('exp', b.exp, 'опыт', 'что было до этой истории')}
        ${fitBlock(p)}
    </div>

    ${vibesCard(p)}

    <div class="bd-card">
        ${sec('Фетиши', `${p.kinks.length}${paused ? ` · ⏸ ${paused}` : ''} · у каждого своя сила, частота и когда`, 'kinks')}
        <input class="bd-in bd-search" type="search" data-bd-q="kinks" placeholder="🔍 поиск: имя, текст, тег" value="${esc(ui.q)}">
        <div class="bd-row wrap">${chip(f === 'all', 'filter', 'data-v="all"', 'все')}${STATES.map(([id, l, ic]) => chip(f === id, 'filter', `data-v="${id}"`, `${ic} ${l} <i>${p.kinks.filter(k => k.state === id).length}</i>`)).join('')}${paused ? chip(f === 'pause', 'filter', 'data-v="pause"', `⏸ пауза <i>${paused}</i>`) : ''}</div>
        ${d.tags.length ? `<div class="bd-row">${chip(!tf, 'tag-f', 'data-v=""', '🏷 все', 'sm ghost')}${d.tags.map(t => tagChip(t, tf === t.id, 'tag-f', `data-v="${t.id}"`)).join('')}</div>` : ''}
        <div class="bd-klist">${shown.map(k => kinkCard(k, p, pn)).join('') || '<div class="bd-hint">Пусто. Каталог, своё, машина или «Собрать по карточке».</div>'}</div>
        <div class="bd-hint bd-q-none" hidden>Ничего не нашлось.</div>
        ${many ? `<button class="bd-btn ghost wide" data-bd="k-more">Показать ещё ${list.length - shown.length}</button>` : ''}
        <div class="bd-actions">
            <button class="bd-btn" data-bd="cat-open">📖 Каталог</button>
            <button class="bd-btn" data-bd="own-add">＋ Своё</button>
            <button class="bd-btn" data-bd="collect">${ui.busy.has('collect') ? '⏳ Собираю…' : '✨ Собрать по карточке'}</button>
            <button class="bd-btn ghost" data-bd="move-open">↪ Перенести</button>
            ${others.length ? `<button class="bd-btn ghost" data-bd="copy-era">🕰 Из другой эпохи</button>` : ''}
        </div>
    </div>

    <div class="bd-card">
        ${sec('Тайные желания', 'чего он хочет, но не скажет — может проговориться к месту')}
        ${p.wishes.map(w => `<div class="bd-wish${w.voiced ? ' voiced' : ''}"><span>${esc(w.t)}${w.voiced ? ` <i>высказано${Number.isFinite(w.mes) ? ` в #${w.mes}` : ''}</i>` : ''}</span>${w.voiced ? `<button data-bd="wish-kink" data-id="${w.id}" title="в фетиши фантазией">→ ✨</button>` : ''}<button data-bd="wish-del" data-id="${w.id}">✕</button></div>`).join('') || '<div class="bd-hint">Пока нет.</div>'}
        <div class="bd-add2"><input class="bd-in" data-bd-new="wish" placeholder="хочет, чтобы она…"><button class="bd-btn" data-bd="wish-add">＋</button></div>
    </div>`;
}

// ───────────── 📜 правила в сексе (0.6): одни на всех, под границами; правятся списком или по одному ─────────────

/**
 * Чьё это имя в её списке: «Баки», «Bucky», «Баки Барнс» → имя из этого чата или из «📚 Все профили». Каждое слово должно
 * быть этим именем: Life узнаёт человека и по первому слову, и правило «Баки всегда спрашивает» сошло бы за заголовок.
 */
function whoOf(t) {
    const words = norm(t).split(' ').filter(Boolean);
    if (!words.length || words.length > 3) return '';
    const names = [...cast(), ...Object.values(S.get().profiles).map(p => p.name)];
    const who = words.map(w => names.find(n => same(n, w)) || '');
    return names.find(n => norm(n) === norm(t)) || (who.every(n => n && n === who[0]) ? who[0] : '');
}
/** Набранное, но не сохранённое (Safari закрыл вкладку посреди списка) — в браузере, до следующего раза. */
const DRAFT = { rule: 'buduar_rule_draft', rules: 'buduar_rules_draft' };
const draftGet = (k) => { try { return localStorage.getItem(DRAFT[k]) || ''; } catch { return ''; } };
const draftSet = (k, v) => { try { if (v) localStorage.setItem(DRAFT[k], v); else localStorage.removeItem(DRAFT[k]); } catch { /* */ } };
const ruleTags = (r) => [...r.who.map(short), ...r.when.map(id => RL.RULE_WHEN.find(w => w[0] === id)?.[1])].filter(Boolean).join(' · ');
const RULES_SHOWN = 6;
function rulesBlock() {
    const list = S.get().rules;
    const off = cfg().rulesOn === false;
    const shown = ui.rulesAll || list.length <= RULES_SHOWN + 1 ? list : list.slice(0, RULES_SHOWN);
    return `<label class="bd-l">📜 Правила в сексе ${helpBtn('rules')} <small>обязательно, одни на всех${off ? ' — выключены в ⚙' : ''}</small></label>
        ${list.length ? `<div class="bd-rules">${shown.map((r, i) => { const g = ruleTags(r); return `${r.sec && r.sec !== shown[i - 1]?.sec ? `<small class="bd-rl-sec">${esc(r.sec)}</small>` : ''}<button class="bd-rl${r.on ? '' : ' off'}" data-bd="rl-open" data-id="${r.id}"><i>${r.on ? list.indexOf(r) + 1 : '⏸'}</i><span>${esc(r.t)}${g ? ` <small>${esc(g)}</small>` : ''}</span></button>`; }).join('')}</div>` : ''}
        ${shown.length < list.length ? `<button class="bd-chip ghost sm" data-bd="rl-all">ещё ${list.length - shown.length}</button>` : ''}
        <div class="bd-add2 bd-rl-add"><textarea class="bd-in" rows="2" data-bd-new="rule" placeholder="правило — или вставь сразу весь список">${esc(draftGet('rule'))}</textarea><button class="bd-btn" data-bd="rl-add" aria-label="Добавить">＋</button></div>
        ${list.length ? '<div class="bd-row"><button class="bd-chip" data-bd="rl-list">📋 Править списком</button></div>' : ''}`;
}
/** Весь список одним текстом: переставить, вычеркнуть, дописать — как в заметках. Сохраняется и по «Готово», и если просто закрыть. */
function rulesSheet() {
    const text = RL.rulesToText(S.get().rules);
    const draft = draftGet('rules');
    const back = !!draft.trim() && draft.trim() !== text.trim();
    ui.sheet = { kind: 'rules' };
    openSheet('📜 Правила в сексе', `${back ? '<div class="bd-warn">Вернула набранное в прошлый раз — оно не успело сохраниться.</div>' : ''}<div class="bd-hint">Каждая строка — правило. Номера и тире сниму сама. Заголовком можно сказать когда («До:», «Во время:», «После:») и чьё («${esc(short(cast().find(n => !same(n, userName())) || 'Баки'))}:»). ⏸ в начале — на паузе.</div>
        <textarea class="bd-in bd-rl-text" rows="12" data-bd-new="rules" data-was="${esc(text)}" placeholder="Активное согласие на каждом этапе&#10;…">${esc(back ? draft : text)}</textarea>
        <div class="bd-actions"><button class="bd-btn primary wide" data-bd="sheet-close">Готово</button></div>`);
}
/** Лист закрывается — забрать, что в нём набрано (на айфоне поле само об этом не говорит). */
function takeRules() {
    const box = document.querySelector('#bd-app .bd-sheet [data-bd-new="rules"]');
    if (box && box.value.trim() !== box.dataset.was.trim()) {
        const d = S.get();
        const next = RL.applyRulesList(d.rules, RL.parseRules(box.value, { whoOf }));
        if (next.length || !d.rules.length || confirm(`Убрать все правила (${d.rules.length})?`)) {
            d.rules = next;
            box.dataset.was = box.value;
            changed();
            toast('success', next.length ? `📜 Правил: ${next.length}` : 'Правил больше нет');
        }
    }
    if (box) draftSet('rules', '');
    const one = document.querySelector('#bd-app .bd-sheet [data-bd-rl="t"]');
    if (one) ruleText(one.value);
}
function ruleText(v) {
    const r = ui.sheet?.kind === 'rule' ? S.get().rules.find(x => x.id === ui.sheet.id) : null;
    const t = RL.fixRule({ t: v })?.t;
    if (!r || !t || t === r.t) return;
    r.t = t;
    changed();
}
function ruleSheet(id, again = false) {
    const r = S.get().rules.find(x => x.id === id);
    if (!r) return;
    ui.sheet = { kind: 'rule', id };
    const people = [...new Set([...cast(), ...r.who])];
    sheetSet('📜 Правило', `<textarea class="bd-in" rows="4" data-bd-rl="t">${esc(r.t)}</textarea>
        <label class="bd-check"><input type="checkbox" data-bd-rl="on" ${r.on ? 'checked' : ''}> в силе <small>выкл — ⏸ пауза: лежит в списке, модели не уходит</small></label>
        <label class="bd-l">Чьё</label>
        <div class="bd-row wrap">${chip(!r.who.length, 'rl-who', 'data-v=""', 'всех')}${people.map(n => chip(r.who.includes(n), 'rl-who', `data-v="${esc(n)}"`, esc(short(n)))).join('')}</div>
        <label class="bd-l">Когда</label>
        <div class="bd-row wrap">${chip(!r.when.length, 'rl-when', 'data-v=""', 'вся сцена')}${RL.RULE_WHEN.map(([v, l]) => chip(r.when.includes(v), 'rl-when', `data-v="${v}"`, l)).join('')}</div>
        <div class="bd-actions"><button class="bd-btn danger" data-bd="rl-del">Удалить</button><button class="bd-btn primary" data-bd="sheet-close">Готово</button></div>`, again);
}

function kinkCard(k, p, pn) {
    const c = catKink(k.k);
    const [, sl, si] = stLabel(k.state);
    const ws = pn ? C.withStatus(k, pn) : '';
    const wl = ws ? (WITH.find(x => x[0] === ws) || ['', ''])[1] : '';
    const phs = C.kinkPhases(k).map(phaseName);
    const mds = k.modes.map(id => `${modeIco(id)} ${modeName(id)}`);
    const tags = k.tags.map(tagById).filter(Boolean);
    const q = norm([k.name, k.text, c?.d || '', k.ex.join(' '), ...tags.map(t => t.name)].join(' '));
    const hide = ui.q && !norm(ui.q).split(' ').every(w => q.includes(w));
    return `<button class="bd-k s-${k.state}${k.on === false ? ' paused' : ''}" data-bd="k-open" data-id="${k.id}" data-q="${esc(q)}"${hide ? ' hidden' : ''}>
        <span class="bd-k-h"><b>${k.on === false ? '⏸ ' : ''}${esc(k.name)}</b><span class="bd-k-st">${si} ${sl}</span></span>
        <span class="bd-k-m">${dots(k.power)}<span>🎲 ${k.chance}%</span>${k.trust ? `<span>🔒 ${k.trust}</span>` : ''}${k.src === 'gen' ? '<span>🎰</span>' : k.src === 'shkaf' ? '<span>👔</span>' : k.src === 'fm' ? '<span>FM</span>' : k.src === 'ccm' ? '<span>⚗</span>' : ''}</span>
        <span class="bd-k-c">${esc(catName(k.cat))}${phs.length ? ` · ${esc(phs.join(' · '))}` : ''}${mds.length ? ` · ${esc(mds.join(' · '))}` : ''}${k.outside ? ' · вне постели' : ''}${wl ? ` · с ${esc(short(pn))}: ${esc(wl)}` : ''}</span>
        ${tags.length ? `<span class="bd-row wrap">${tags.map(tagPill).join('')}</span>` : ''}
        ${k.text ? `<span class="bd-k-t">${esc(str(k.text, 140))}</span>` : c ? `<span class="bd-k-t dim">${esc(c.d)}</span>` : ''}
    </button>`;
}

// ───────────── листы ─────────────

function sheetHost() { return document.querySelector('#bd-app .bd-sheet-host'); }
let sheetGen = 0;   // закрыли и сразу открыли новый лист — запоздалая уборка старого его не трогает
export function openSheet(title, html) {
    const h = sheetHost();
    if (!h) return null;
    sheetGen++;
    h.innerHTML = `<div class="bd-sheet-back" data-bd="sheet-close"></div><div class="bd-sheet"><div class="bd-sheet-h"><b>${title}</b><button class="bd-x" data-bd="sheet-close">✕</button></div><div class="bd-sheet-b">${html}</div></div>`;
    h.classList.add('on');
    requestAnimationFrame(() => h.classList.add('in'));
    return h.querySelector('.bd-sheet-b');
}
export function closeSheet() {
    const h = sheetHost();
    if (!h?.classList.contains('on')) return false;
    try { takeRules(); } catch (e) { console.warn('[Будуар] правила', e); }
    h.classList.remove('in');
    const g = sheetGen;
    setTimeout(() => { if (g !== sheetGen) return; h.classList.remove('on'); h.innerHTML = ''; }, 200);
    ui.sheet = null;
    return true;
}
function repaintSheet() {
    const s = ui.sheet;
    if (s?.kind === 'kink') kinkSheet(s.key, s.id, true);
    else if (s?.kind === 'line') lineSheet(true);
    else if (s?.kind === 'mode') modeSheet(s.id, true);
    else if (s?.kind === 'tags') tagsSheet(true);
    else if (s?.kind === 'ava') avaSheet(true);
    else if (s?.kind === 'ccm') ccmSheet(ui.ccm, true);
    else if (s?.kind === 'prof') profSheet(s.key, true);
    else if (s?.kind === 'rcard') RU.cardSheet(s.key, s.id, true);
    else if (s?.kind === 'rlimit') RU.limitSheet(true);
    else if (s?.kind === 'rule') ruleSheet(s.id, true);
    else if (s?.kind === 'mate') mateSheet(true);
}
function sheetSet(title, html, again) {
    if (again && ui.sheet) { const b = document.querySelector('#bd-app .bd-sheet-b'); if (b) { const y = b.scrollTop; b.innerHTML = html; b.scrollTop = y; return b; } }
    return openSheet(title, html);
}

function kinkSheet(key, id, again = false) {
    const p = S.get().profiles[key];
    const k = p?.kinks.find(x => x.id === id);
    if (!k) return;
    ui.sheet = { kind: 'kink', key, id };
    const d = S.get();
    const nm = short(p.name);
    const others = pairable(p.name);
    const c = catKink(k.k);
    const html = `
        <input class="bd-in big" data-bd-k="name" value="${esc(k.name)}">
        ${c ? `<div class="bd-hint">${esc(c.d)}</div>` : ''}
        <div class="bd-row wrap">${STATES.map(([v, l, ic]) => chip(k.state === v, 'k-set', `data-f="state" data-v="${v}"`, `${ic} ${l}`)).join('')}</div>
        <label class="bd-check"><input type="checkbox" data-bd-k="on" ${k.on !== false ? 'checked' : ''}> в игре <small>выкл — ⏸ пауза: лежит, но кубик его не трогает</small></label>
        <label class="bd-l">Сила <small>насколько заметно в ответе — не шанс</small></label>
        <div class="bd-row">${[1, 2, 3, 4, 5].map(n => chip(k.power === n, 'k-set', `data-f="power" data-v="${n}"`, String(n))).join('')}<span class="bd-hint">${['', 'мимолётно', 'деталью', 'мотивом', 'ведёт кусок', 'в центре'][k.power]}</span></div>
        <label class="bd-l">Частота — кубик <b data-bd-out="chance">${k.chance}%</b></label>
        <input type="range" min="0" max="100" step="5" value="${k.chance}" data-bd-k="chance">
        <label class="bd-l">Кто кому</label>
        <div class="bd-row wrap">${ROLES.map(([v, l]) => chip(k.role === v, 'k-set', `data-f="role" data-v="${v}"`, v === 'both' ? l : `${esc(nm)} ${l}`)).join('')}</div>
        <label class="bd-l">Когда — фазы <small>пусто — по каталогу${k.modes.length ? '; пусто и есть вайбы — только в вайбах' : ''}</small></label>
        <div class="bd-row wrap">${PHASES.map(([v, l]) => chip(k.phases.includes(v), 'k-tog', `data-f="phases" data-v="${v}"`, l)).join('')}</div>
        ${cfg().modesOn !== false ? `<label class="bd-l">Вайбы вне постели <small>к месту, пока у ${esc(nm)} он горит (по Life)</small></label>
        <div class="bd-row wrap">${d.modes.map(m => chip(k.modes.includes(m.id), 'k-tog', `data-f="modes" data-v="${m.id}"`, `${esc(m.ico)} ${esc(m.name)}`)).join('')}</div>` : ''}
        <label class="bd-check"><input type="checkbox" data-bd-k="outside" ${k.outside ? 'checked' : ''}> вне постели — намёками в обычных сценах</label>
        <label class="bd-l">Оттенки Life <small>пусто — любой</small></label>
        <div class="bd-row wrap">${TONES.map(([v, l]) => chip(k.tones.includes(v), 'k-tog', `data-f="tones" data-v="${v}"`, l, 'sm')).join('')}</div>
        <label class="bd-l">Замок по доверию <b data-bd-out="trust">${k.trust ? `≥ ${k.trust}` : 'нет'}</b> <small>шкала «Доверие» пары в Life</small></label>
        <input type="range" min="0" max="100" step="5" value="${k.trust}" data-bd-k="trust">
        ${others.length ? `<label class="bd-l">Ступени — с кем как</label>${others.map(o => `<div class="bd-with"><span>${avatar(o, 'xs')} ${esc(short(o))}</span><div class="bd-row">${WITH.map(([v, l]) => chip(C.withStatus(k, o) === v, 'k-with', `data-o="${esc(o)}" data-v="${v}"`, l, 'sm')).join('')}</div></div>`).join('')}` : ''}
        <label class="bd-l">Теги</label>
        <div class="bd-row wrap">${d.tags.map(t => tagChip(t, k.tags.includes(t.id), 'k-tog', `data-f="tags" data-v="${t.id}"`)).join('')}<button class="bd-chip add sm" data-bd="tag-new" data-for="k">＋ тег</button></div>
        <label class="bd-l">Как это у ${esc(nm)}</label>
        <textarea class="bd-in" rows="4" data-bd-k="text" placeholder="его манерой: что делает, как, что говорит. Можно {{char}} и {{user}}">${esc(k.text)}</textarea>
        <div class="bd-row"><button class="bd-btn" data-bd="k-describe">${ui.busy.has(`d:${k.id}`) ? '⏳ Пишу…' : '✨ Как у него + примеры'}</button></div>
        <label class="bd-l">Примеры — как звучит в посте</label>
        ${k.ex.map((e, n) => `<div class="bd-ex"><span>${esc(e)}</span><button data-bd="k-ex-del" data-n="${n}">✕</button></div>`).join('') || '<div class="bd-hint">Нет. ✨ напишет Грок, или ⭐ — тапни абзац живого поста и «в пример».</div>'}
        <div class="bd-add2"><input class="bd-in" data-bd-new="ex" placeholder="строка прозой"><button class="bd-btn" data-bd="k-ex-add">＋</button></div>
        <div class="bd-actions"><button class="bd-btn danger" data-bd="k-del">Удалить</button><button class="bd-btn primary" data-bd="sheet-close">Готово</button></div>`;
    sheetSet(`${catKink(k.k) ? '📖' : '✦'} ${esc(k.name)}`, html, again);
}

function catalogSheet() {
    const p = curP();
    const have = new Set(p.kinks.map(k => k.k).filter(Boolean));
    openSheet('📖 Каталог', `<div class="bd-hint">Тап — добавить и открыть. Описания нейтральные; ✨ в карточке перепишет «как у него».</div>
        <input class="bd-in bd-search" type="search" data-bd-q="cat" placeholder="🔍 поиск по каталогу">
        ${CATS.filter(([id]) => id !== 'own').map(([id, name, ic]) => `<div class="bd-catg"><label class="bd-l">${ic} ${esc(name)}</label><div class="bd-row wrap">${KINKS.filter(k => k.cat === id).map(k => `<span data-q="${esc(norm(`${k.name} ${k.d}`))}">${chip(have.has(k.id), 'cat-add', `data-v="${k.id}" title="${esc(k.d)}"`, esc(k.name))}</span>`).join('')}</div></div>`).join('')}`);
}

function limitSheet() {
    const p = curP();
    const have = new Set(p.base.hard.map(h => h.k).filter(Boolean));
    openSheet('⛔ Граница', `${LIMITS.map(l => `<button class="bd-lim${have.has(l.id) ? ' on' : ''}" data-bd="hard-pick" data-v="${l.id}"><b>${esc(l.name)}</b><small>${esc(l.d)}${l.re ? ' · сторож видит по словам' : ''}</small></button>`).join('')}
        <label class="bd-l">Своя</label><div class="bd-add2"><input class="bd-in" data-bd-new="hard" placeholder="чего никогда"><button class="bd-btn" data-bd="hard-own">＋</button></div>`);
}

function fmData() {
    let fm = null;
    try { fm = JSON.parse(localStorage.getItem('fm_v2') || 'null'); } catch { fm = null; }
    if (!fm) { try { fm = A?.settings?.()?.fmBackup?.data || null; } catch { fm = null; } }
    return fm;
}
function moveSheet() {
    const list = C.fmProfiles(fmData());
    const people = cast();
    const label = (src) => {
        const c = ctx();
        if (src.startsWith('char:')) return c.characters?.find(x => x.avatar === src.slice(5))?.name || src.slice(5);
        if (src.startsWith('group:')) return `группа «${c.groups?.find(g => String(g.id) === src.slice(6))?.name || src.slice(6)}»`;
        return 'общий набор';
    };
    let traits = [];
    try { traits = Object.entries(A?.chatMeta?.()?.lust?.traits || {}).filter(([n]) => !isMinor(n)); } catch { traits = []; }
    openSheet('↪ Перенести', `
        <label class="bd-l">Из Fetish Manager</label>
        ${list.length ? list.map((x, n) => `<div class="bd-move"><div><b>${esc(label(x.src))}</b><small>${x.kinks.map(k => esc(k.name)).join(', ')}</small></div>
            <select class="bd-in" data-bd-new="fm-${n}">${people.map(pn => `<option value="${esc(pn)}"${same(pn, ui.who) ? ' selected' : ''}>${esc(short(pn))}</option>`).join('')}</select>
            <button class="bd-btn" data-bd="fm-take" data-n="${n}">Взять</button></div>`).join('') : '<div class="bd-hint">В этом браузере данных Fetish Manager нет (и копии в Life тоже).</div>'}
        <label class="bd-l">Из Character Chemistry</label>
        <div class="bd-move"><div><b>⚗ Character Chemistry</b><small>файл экспорта (библиотека или профиль) или настройки из этой таверны</small></div><button class="bd-btn" data-bd="ccm-open">Открыть</button></div>
        <label class="bd-l">Из Life «Внутри» → «в постели» — в основу</label>
        ${(() => { const rows = cast().filter(n => !same(n, userName())).map(n => [n, lifeBed(n)]).filter(([, l]) => l.length); return rows.length ? rows.map(([n, l]) => `<div class="bd-move"><div><b>${esc(short(n))}</b><small>${l.map(esc).join(' · ')}</small></div><button class="bd-btn" data-bd="life-bed" data-v="${esc(n)}">В основу</button></div>`).join('') : '<div class="bd-hint">В «Внутри» у них про постель ничего не записано.</div>'; })()}
        <div class="bd-hint">Когда у него в Будуаре есть основа, границы или фетиши, Life «Внутри» эти строки модели не шлёт — иначе две записи спорят. Нужное перенеси в основу.</div>
        <label class="bd-l">Из Life «В постели» (этот чат)</label>
        ${traits.length ? traits.map(([n, l]) => `<div class="bd-move"><div><b>${esc(short(n))}</b><small>${arr(l).filter(x => !x.off).map(x => esc(x.t)).join(' · ')}</small></div><button class="bd-btn" data-bd="life-take" data-v="${esc(n)}">Взять</button></div>`).join('') : '<div class="bd-hint">В этом чате Life ничего не записал.</div>'}
        <div class="bd-hint">После переноса Life перестаёт слать свою строку «Вкусы в постели» — шлёт Будуар, подробнее. Старый Fetish Manager убери из расширений (команда — в чате с Claude), иначе он кинет свой кубик поверх.</div>`);
}

function eraSheet() {
    const p = curP();
    const base = norm(p.key.split('@')[0]);
    const list = Object.values(S.get().profiles).filter(x => x.key !== p.key && !x.minor && norm(x.key.split('@')[0]) === base);
    openSheet('🕰 Из другой эпохи', `<div class="bd-hint">Копия целиком: основа, фетиши, романтика, вайбы. Ступени с людьми и высказанные мечты не копируются — в другой эпохе у них всё заново.</div>
        ${list.map(x => `<button class="bd-lim" data-bd="copy-from" data-v="${esc(x.key)}"><b>${esc(eraLabel(x.key) || 'основная ролка')}</b><small>${x.kinks.length} фетишей · ${x.base.hard.length} границ · 💗 ${x.romance.cards.length}</small></button>`).join('')}`);
}
// ───────────── 🎛 Пульт сцены ─────────────

/** Кто сейчас в сцене (для пульта и заметки). */
export function scenePeople(hot = false) {
    if (silent()) return [];
    const user = userName();
    const all = cast();
    let present = [];
    try { present = arr(A?.worldState?.()?.scene?.characters_present).map(canon).filter(Boolean); } catch { /* */ }
    let inBed = [];
    try { inBed = arr(A?.chatMeta?.()?.lust?.cur?.who).map(w => canon(w?.name || w)).filter(Boolean); } catch { /* */ }
    const known = (n) => all.some(x => same(x, n)) || present.some(x => same(x, n));
    let list = all.filter(n => !present.length || present.some(x => same(x, n)) || same(n, user));
    if (hot) {
        if (inBed.length) list = inBed.filter(known);
        else {
            // Летописец ещё не сказал, кто в постели: её пара, если она рядом (в сцене или говорила только что); нет — кто говорил последним
            const spoke = [];
            try { for (const m of (ctx().chat || []).slice(-10).reverse()) if (m?.name && !m.is_user && !m.is_system) spoke.push(canon(m.name)); } catch { /* */ }
            const near = (n) => [...present, ...spoke].some(x => same(x, n));
            const mate = mateOf(user);
            const chars = all.filter(n => (list.includes(n) || near(n)) && mateNow().I.can(user, n));
            const him = chars.find(n => same(n, mate) && near(n)) || chars.find(n => same(n, spoke[0])) || chars.find(n => same(n, mate)) || chars[0];
            list = [user, him].filter(Boolean);
        }
    }
    return list.filter(n => !isMinor(n)).filter((n, i) => list.findIndex(x => same(x, n)) === i);
}

function moodSnap() { try { return A?.senses?.mood?.() || {}; } catch { return {}; } }
function heatSnap() { try { const h = A?.chatMeta?.()?.heat?.cur; return h ? { live: true, phase: h.phase || 'act' } : null; } catch { return null; } }

/** Сколько его фетишей годится прямо сейчас (без кубика) и лимит за ответ. */
function availNow(n, p, ph, mood, st, pn) {
    const vib = cfg().modesOn !== false && !same(n, userName()) ? C.vibesOf(S.get().modes, lifeSig(n)) : [];
    const phase = ph !== 'out' ? ph : (vib.some(id => p.kinks.some(k => k.modes.includes(id))) ? 'mode' : 'out');
    let trust = null;
    try { const r = pn ? A?.senses?.rel?.(n, pn) : null; trust = Number.isFinite(r?.trust) ? r.trust : null; } catch { /* */ }
    const cx = { phase, modes: vib, tone: mood.tone || '', partner: pn ? { name: pn, p: prof(pn, false) } : null, trust, scene: { focus: arr(st.focus[p.key]), off: arr(st.off[p.key]), adj: st.adj || {}, first: st.first?.key === p.key ? st.first : null } };
    return { n: p.kinks.filter(k => C.eligible(p, k, cx).ok).length, lim: C.limitOf(p, cfg()), phase };
}

/** Вайбы человека — как их видит Life (ставит Life: «Внутри» и «Поведение на сцену»; тут только видно). */
function vibeRow(n) {
    if (cfg().modesOn === false || same(n, userName())) return '';
    const sig = lifeSig(n);
    const ids = C.vibesOf(S.get().modes, sig);
    return `<div class="bd-vibe"><span>${ids.length ? ids.map(id => `${esc(modeIco(id))} ${esc(modeName(id))}`).join(' · ') : '◦ без вайба'}</span><small>Life: ${sig.length ? esc(sig.map(lifeLabel).join(', ')) : 'ничего'}</small></div>`;
}

/** 📜 в шапке пульта: сколько правил в силе у тех, кто в сцене; тап — список. */
function rulesChip(people) {
    const all = S.get().rules.length;
    const n = cfg().rulesOn === false ? 0 : RL.rulesFor(S.get().rules, people).length;
    return chip(false, 'rl-go', '', all ? `📜 правила · ${n}` : '📜 правила', 'sm ghost');
}

/** Что ушло модели в последний ответ и что пост поменял. */
function lastHtml() {
    const ch = ctx().chat || [];
    let i = ch.length - 1;
    while (i >= 0 && (ch[i]?.is_user || ch[i]?.is_system)) i--;
    if (i < 0) return '';
    const m = ch[i];
    const sw = m.swipe_id ?? 0;
    const r = chat().ind?.[i]?.[sw];
    const L = chat().log?.[i]?.[sw];
    const rows = [];
    if (r?.rules) rows.push(`<div>📜 правила в сексе — ${num(r.rules, 0)} <small>в самом конце промпта</small></div>`);
    for (const x of arr(r?.picks)) rows.push(`<div>🎲 <b>${esc(short(x.who))}</b> — ${esc(x.name)} <small>${x.focus ? 'взвела в пульте' : x.first ? 'впервые' : x.hint ? `намёк вне постели, кубик ${x.roll}` : `кубик ${x.roll} из ${x.ch}`}${x.mode ? ` · ${esc(modeIco(x.mode))}` : ''}</small></div>`);
    for (const [key, ids0] of Object.entries(r?.modes || {})) { const ids = Array.isArray(ids0) ? ids0 : ids0 ? [ids0] : []; if (!ids.length) continue; rows.push(`<div>${ids.map(id => esc(modeIco(id))).join('')} <b>${esc(short(S.get().profiles[key]?.name || key))}</b> — ${esc(ids.map(modeName).join(', '))} <small>по Life — модель знала, как это у него</small></div>`); }
    for (const e of arr(L?.on ? L.list : [])) {
        if (e.t === 'seen' && e.from !== e.to) rows.push(`<div>💞 ${e.to === 'once' ? 'впервые' : 'теперь их обычное'}: ${esc(e.name)} <small>${esc(short(e.who))}</small></div>`);
    }
    return `<div class="bd-pult-f bd-last"><b>🎲 Последний ответ · #${i}</b><small>что ушло модели из Будуара и что поменял пост · свайп и удаление откатывают</small>${rows.join('') || '<div class="bd-hint">Из Будуара в этот ответ ничего не уходило.</div>'}</div>`;
}

export function pultHtml(compact = false) {
    if (!A?.hasChat?.() || !S.isReady()) return compact ? '' : '<div class="bd-empty">Загружаю…</div>';
    const mood = moodSnap();
    const heat = heatSnap();
    const ph = C.phaseNow(mood, heat);
    const hot = ph !== 'out';
    const st = chat().scene;
    const people = scenePeople(hot);
    const mute = arr(chat().mute);
    const out = [];
    const capped = mood.tone ? C.capTone(mood.tone, { manual: !!mood.toneManual, people: people.map(n => ({ p: prof(n, false) })), scene: sceneNow(), settings: cfg() }) : '';
    out.push(`<div class="bd-pult-h"><span>${hot ? `🔥 ${esc(phaseName(ph))}` : mood.bondOn ? '💗 близость' : '◦ вне постели'}</span>${mood.tone ? `<span>оттенок: ${esc(toneName(mood.tone))}${capped && capped !== mood.tone ? ` → <b>${esc(toneName(capped))}</b> (колпак основы)` : ''}</span>` : ''}${rulesChip(people)}${!compact ? `${helpBtn('pult')}<button class="bd-chip ghost sm" data-bd="p-reset">сбросить сцену</button>` : ''}</div>`);
    for (const n of people) {
        const p = prof(n, false);
        const isUser = same(n, userName());
        const key = p?.key || keyOf(n);
        const muted = mute.includes(key);
        const pn = partnerIn(n, people, hot);
        const kk = p ? p.kinks.filter(k => (k.state === 'yes' || k.state === 'maybe') && k.on !== false) : [];
        const firsts = p ? p.kinks.filter(k => k.state !== 'no' && k.on !== false && pn && C.withStatus(k, pn) === 'never') : [];
        const mr = hot || compact ? '' : vibeRow(n);
        if (!kk.length && !firsts.length && !mr) continue;
        const fo = p ? arr(st.focus[p.key]) : [];
        const of = p ? arr(st.off[p.key]) : [];
        const av = p && !compact ? availNow(n, p, ph, mood, st, pn) : null;
        out.push(`<div class="bd-pult-p${muted ? ' muted' : ''}"><div class="bd-pult-n">${avatar(n, 'xs')}<b>${esc(short(n))}</b>${!isUser ? chip(muted, 'p-mute', `data-key="${esc(key)}"`, muted ? '🔕 без Будуара' : '🔔', 'sm ghost') : ''}<small>${muted ? 'в этом чате ему уходят только границы и правила' : av ? `доступно сейчас: ${av.n} · за ответ до ${av.lim}` : 'тап: 🔥 в фокус → 🚫 сегодня нет → как обычно'}</small></div>
            ${mr}
            ${kk.length ? `<div class="bd-row wrap">${kk.map(k => {
                const s = fo.includes(k.id) ? 'focus' : of.includes(k.id) ? 'off' : '';
                const adj = num(st.adj[k.id], 0);
                return `<span class="bd-pc ${s}"><button data-bd="p-cycle" data-key="${esc(p.key)}" data-id="${k.id}">${s === 'focus' ? '🔥 ' : s === 'off' ? '🚫 ' : ''}${esc(k.name)}${adj ? ` <i>${adj > 0 ? '+' : ''}${adj}</i>` : ''}</button>${s === 'focus' ? `<button class="adj" data-bd="p-adj" data-id="${k.id}" data-v="-1">−</button><button class="adj" data-bd="p-adj" data-id="${k.id}" data-v="1">＋</button>` : ''}</span>`;
            }).join('')}</div>` : ''}
            ${firsts.length ? `<div class="bd-row wrap"><small class="bd-hint">впервые:</small>${firsts.map(k => chip(st.first?.key === p.key && st.first?.kid === k.id, 'p-first', `data-key="${esc(p.key)}" data-id="${k.id}"`, `✨ ${esc(k.name)}`, 'sm')).join('')}</div>` : ''}
        </div>`);
    }
    if (out.length === 1) out.push(`<div class="bd-hint">${people.length ? 'У тех, кто в сцене, пока нет фетишей «да/может» — открой Будуар.' : 'В сцене никого.'}</div>`);
    if (!compact && cfg().modesOn !== false) out.push(`<div class="bd-pult-f"><b>🎭 Вайбы</b><small>горят по Life: «Внутри» и Пульт мастера → «Поведение на сцену»; тап — что к нему и как это у него</small><div class="bd-row wrap">${S.get().modes.map(m => chip(false, 'mode-open', `data-v="${m.id}"`, `${esc(m.ico)} ${esc(m.name)}`, 'sm')).join('')}${chip(false, 'mode-new', '', '＋ свой', 'sm add')}</div></div>`);
    // фантазии на потом
    const d = S.get();
    let place = '';
    try { place = A?.worldState?.()?.scene?.location || ''; } catch { /* */ }
    const fants = C.fantasiesHere(d.fantasies, { place, names: people });
    if (fants.length || !compact) {
        out.push(`<div class="bd-pult-f"><b>✨ Её фантазии на потом</b><small>${place ? `сейчас: ${esc(place)}` : ''} · тап — к месту в следующий ответ</small>
            <div class="bd-row wrap">${fants.map(f => `<span class="bd-pc${st.cue.includes(f.id) ? ' focus' : ''}${f.hit ? ' hit' : ''}"><button data-bd="p-cue" data-id="${f.id}">${f.hit ? '📍 ' : ''}${esc(f.t)}</button>${!compact ? `<button class="adj" data-bd="f-done" data-id="${f.id}" title="было">✓</button><button class="adj" data-bd="f-del" data-id="${f.id}">✕</button>` : ''}</span>`).join('') || '<span class="bd-hint">пусто</span>'}</div>
            ${!compact ? `<div class="bd-add2"><input class="bd-in" data-bd-new="f-t" placeholder="фантазия сцены"><input class="bd-in" data-bd-new="f-w" placeholder="где к месту: скиталец, озеро…"><button class="bd-btn" data-bd="f-add">＋</button></div>` : ''}
        </div>`);
    }
    if (!compact) out.push(lastHtml());
    if (compact) out.push('<div class="bd-row"><button class="bd-chip ghost" data-bd="open">🌹 Открыть Будуар</button></div>');
    return `<div class="bd-pult${compact ? ' compact' : ''}">${out.join('')}</div>`;
}

/** Life до 1.5 зовёт это в листе «💗» — теперь там пульт романтики (rui.js). */
export const bondHtml = () => RU.rpultHtml(true);
export const rpultHtml = (compact = false) => RU.rpultHtml(compact);

// ───────────── ⚖ Химия ─────────────

/** С кем смотреть химию: пара — первой и выбрана сразу; открыла другого — его пара, а не та, что смотрела до этого. */
function chemWith(p) {
    const people = pairable(p.name);
    if (ui.chemFor !== p.key || !people.some(n => same(n, ui.chemB))) {
        ui.chemFor = p.key;
        const mate = mateOf(p.name);
        ui.chemB = people.find(n => same(n, mate)) || people.find(n => same(n, userName())) || people[0] || '';
    }
    return people;
}

function viewChem(p) {
    const people = chemWith(p);
    if (!people.length) return '<div class="bd-empty">Химия — на двоих: нужен второй человек в чате.</div>';
    const q = prof(ui.chemB);
    const ch = C.chemistry(p, q);
    const a = short(p.name);
    const b = short(q.name);
    const st = (s) => (s ? `${stLabel(s)[2]} ${stLabel(s)[1]}` : '—');
    const block = (title, sub, list, cls) => `<div class="bd-card bd-chem ${cls}">${sec(title, `${list.length}${sub ? ` · ${sub}` : ''}`)}${list.map(r => `<div class="bd-crow"><b>${esc(r.name)}</b><span>${esc(a)}: ${st(r.a)}</span><span>${esc(b)}: ${st(r.b)}</span></div>`).join('') || '<div class="bd-hint">—</div>'}</div>`;
    return `<div class="bd-row wrap">${people.map(n => chip(same(n, ui.chemB), 'chem-b', `data-v="${esc(n)}"`, `${esc(short(p.name))} × ${esc(short(n))}`)).join('')}</div>
        ${block('🟢 Совпадают', 'оба «да»', ch.match, 'ok')}
        ${block('🟡 Договариваются', 'да и может', ch.talk, 'mid')}
        ${block('🔴 Нельзя', 'у одного «нет» — модель это не тронет, но может стать разговором', ch.clash, 'bad')}
        ${block('✨ Мечты', 'чего ещё не было', ch.dream, 'dream')}
        ${block('◦ Только у одного', 'второй ничего не сказал', ch.one, 'one')}`;
}

// ───────────── 🎰 Машина ─────────────

function viewMachine(p) {
    const m = ui.mach;
    const has18 = AI.has18(cfg());
    return `<div class="bd-card">
        ${sec('Фетиш-машина', has18 ? `Грок · профиль «${esc(cfg().model18)}»` : 'профиль Грока не выбран — ⚙')}
        <div class="bd-hint">Придумывает фетиши под ${esc(short(p.name))}: по карточке, лору, телу и истории. Не повторяет записанное и не лезет за границы.</div>
        <label class="bd-l">Настрой</label>
        <div class="bd-row wrap">${C.VIBES.map(([v, l]) => chip(m.vibes.includes(v), 'm-vibe', `data-v="${v}"`, esc(l))).join('')}</div>
        <label class="bd-l">Сколько</label>
        <div class="bd-row">${[3, 4, 5, 6].map(n => chip(m.n === n, 'm-n', `data-v="${n}"`, String(n))).join('')}
            <label class="bd-check"><input type="checkbox" data-bd-m="dice" ${m.dice ? 'checked' : ''}> 🎲 сила — кубиком d20</label></div>
        <div class="bd-actions"><button class="bd-btn primary wide" data-bd="m-roll" ${m.busy ? 'disabled' : ''}>${m.busy ? '🎰 Кручу…' : m.cards.length ? '🎰 Ещё' : '🎰 Крутить'}</button></div>
    </div>
    ${m.cards.map((c, n) => `<div class="bd-card bd-mc${c.taken ? ' taken' : ''}">
        <div class="bd-k-h"><b>${esc(c.k.name)}</b>${c.d20 ? `<span class="bd-d20${c.d20 === 20 ? ' crit' : c.d20 === 1 ? ' fail' : ''}">d20: ${c.d20}</span>` : ''}</div>
        <div class="bd-k-m">${dots(c.k.power)}<span>${esc(catName(c.k.cat))}</span><span>${stLabel(c.k.state)[2]} ${stLabel(c.k.state)[1]}</span></div>
        <p>${esc(c.k.text)}</p>
        ${c.k.ex[0] ? `<p class="bd-mc-ex">«${esc(c.k.ex[0].replace(/^[«"]+|[»"]+$/g, ''))}»</p>` : ''}
        ${c.why ? `<small>${esc(c.why)}</small>` : ''}
        <div class="bd-row">${c.taken ? `<span class="bd-hint">✓ в профиле — ${esc(stLabel(c.taken)[1])}</span>` : `${chip(false, 'm-take', `data-n="${n}" data-v="yes"`, '✅ да')}${chip(false, 'm-take', `data-n="${n}" data-v="maybe"`, '🤔 может')}${chip(false, 'm-take', `data-n="${n}" data-v="fantasy"`, '✨ фантазия')}${chip(false, 'm-drop', `data-n="${n}"`, '✕', 'ghost')}`}</div>
    </div>`).join('')}`;
}

// ───────────── 🌐 Общее ─────────────

// ───────────── 🎭 вайб: на что в Life горит, «у него», фетиши ─────────────

function modeSheet(id = '', again = false) {
    const d = S.get();
    const m = id ? C.modeById(d, id) : null;
    const p = curP();
    ui.sheet = { kind: 'mode', id: m?.id || '' };
    const dr = m || (ui.modeDraft ||= { name: '', ico: '✦', life: [] });
    const nm = p ? short(p.name) : '';
    const note = (m && p?.modeNotes[m.id]) || { note: '' };
    const kinks = p ? p.kinks.filter(k => k.state !== 'no') : [];
    const L = lifeLists();
    const lc = (sig, label) => chip(dr.life.includes(sig), 'mode-life', `data-v="${sig}"`, esc(label), 'sm');
    const groups = BEH_G.map(([g, gl]) => [gl, L.beh.filter(b => (b[2] || 'inner') === g)]).filter(([, l]) => l.length);
    const html = `
        ${!m ? '<div class="bd-hint">Свой вайб: название, иконка и на что в Life он загорается. Например: «Скучает» — тоскует, тянется; «Ревнует» — ревнует.</div>' : ''}
        <label class="bd-l">Название</label>
        <input class="bd-in big" data-bd-mode="name" value="${esc(dr.name)}" placeholder="например: скучает">
        <label class="bd-l">Иконка</label>
        <div class="bd-row wrap bd-icos">${MODE_ICOS.map(ic => chip(dr.ico === ic, 'mode-ico', `data-v="${ic}"`, ic, 'sm')).join('')}</div>
        <label class="bd-l">Горит, когда в Life <small>хоть одно из отмеченного</small></label>
        <div class="bd-hint">Ставит Life: состояние во «Внутри» — Летописец сам по постам (или ты руками), «Поведение на сцену» — ты в Пульте мастера.</div>
        <div class="bd-lifeg"><small>Внутри — состояние</small><div class="bd-row wrap">${L.st.map(([v, l]) => lc(`st:${v}`, l)).join('')}</div></div>
        ${groups.map(([gl, list]) => `<div class="bd-lifeg"><small>Поведение — ${esc(gl)}</small><div class="bd-row wrap">${list.map(([v, l]) => lc(`beh:${v}`, l)).join('')}</div></div>`).join('')}
        ${m && p ? `<div class="bd-sub"><b>${esc(m.ico)} У ${esc(nm)}</b>
            <label class="bd-l">Как это у ${esc(nm)} <small>уходит модели, пока вайб горит</small></label>
            <textarea class="bd-in" rows="3" data-bd-mnote="note" placeholder="его манерой: как флиртует, что говорит, что делает руками">${esc(note.note)}</textarea>
            <label class="bd-l">Фетиши к этому вайбу <small>тап — привязать; что всплывёт — решает кубик</small></label>
            <div class="bd-row wrap">${kinks.map(k => chip(k.modes.includes(m.id), 'mode-kink', `data-id="${k.id}"`, esc(k.name), 'sm')).join('') || '<span class="bd-hint">фетишей пока нет</span>'}</div></div>` : ''}
        <div class="bd-actions">${!m ? '<button class="bd-btn primary" data-bd="mode-create">Завести вайб</button>' : `${m.factory ? '<button class="bd-btn ghost" data-bd="mode-reset">Вернуть как было</button>' : '<button class="bd-btn danger" data-bd="mode-del">Удалить вайб</button>'}<button class="bd-btn primary" data-bd="sheet-close">Готово</button>`}</div>`;
    sheetSet(m ? `${esc(m.ico)} ${esc(m.name)}` : '🎭 Свой вайб', html, again);
}

// ───────────── 📚 Все профили ─────────────

function viewLib() {
    const d = S.get();
    const tf = ui.libTag && tagById(ui.libTag) ? ui.libTag : '';
    const here = new Set(cast().map(n => keyOf(n)));
    const all = Object.values(d.profiles).filter(p => !p.minor);
    const list = all.filter(p => !tf || p.tags.includes(tf)).sort((a, b) => (Number(here.has(b.key)) - Number(here.has(a.key))) || a.name.localeCompare(b.name, 'ru'));
    return `<div class="bd-card">
        ${sec('📚 Все профили', `${all.length} · все люди и эпохи из файла Будуара`, 'lib')}
        <input class="bd-in bd-search" type="search" data-bd-q="lib" placeholder="🔍 поиск: имя, эпоха, тег" value="${esc(ui.libQ)}">
        <div class="bd-row">${chip(!tf, 'lib-tag', 'data-v=""', 'все', 'sm')}${d.tags.map(t => tagChip(t, tf === t.id, 'lib-tag', `data-v="${t.id}"`)).join('')}<button class="bd-chip ghost sm" data-bd="tags-open">🏷 теги</button></div>
        <div class="bd-lib">${list.map(p => libCard(p, here.has(p.key))).join('') || '<div class="bd-hint">Профилей пока нет.</div>'}</div>
        <div class="bd-hint bd-q-none" hidden>Ничего не нашлось.</div>
        <div class="bd-actions"><button class="bd-btn" data-bd="lib-new">＋ Профиль по имени</button><button class="bd-btn ghost" data-bd="ccm-open">⚗ Из Character Chemistry</button></div>
    </div>
    ${filesCard()}`;
}
function libCard(p, here) {
    const n = (s) => p.kinks.filter(k => k.state === s).length;
    const tags = p.tags.map(tagById).filter(Boolean);
    const q = norm([p.name, eraLabel(p.key), ...tags.map(t => t.name)].join(' '));
    const hide = ui.libQ && !norm(ui.libQ).split(' ').every(w => q.includes(w));
    return `<div class="bd-libc" data-q="${esc(q)}"${hide ? ' hidden' : ''}><button class="bd-libc-m" data-bd="lib-open" data-key="${esc(p.key)}">${avatarOf(p)}<span class="bd-libc-t"><b>${esc(p.name)}</b><small>${eraLabel(p.key) ? `🕰 ${esc(eraLabel(p.key))}` : 'основная ролка'}${here ? ' · <i>в этом чате</i>' : ''}</small><small>✅ ${n('yes')} · 🤔 ${n('maybe')} · ✨ ${n('fantasy')} · ⛔ ${p.base.hard.length} · 💗 ${p.romance.cards.length}${p.max !== null ? ` · за ответ ${p.max}` : ''}</small>${tags.length ? `<span class="bd-row wrap">${tags.map(tagPill).join('')}</span>` : ''}</span></button><button class="bd-x sm" data-bd="lib-more" data-key="${esc(p.key)}" aria-label="Ещё">⋯</button></div>`;
}
function filesCard() {
    return `<div class="bd-card">${sec('Копия файлом', 'всё целиком: профили (страсть и романтика), правила, вайбы, теги, фантазии и мечты')}
        <div class="bd-actions"><button class="bd-btn" data-bd="all-export">⬇ Скачать всё</button><button class="bd-btn" data-bd="all-import">⬆ Загрузить и слить</button><button class="bd-btn danger" data-bd="all-replace">Заменить всё из файла</button></div>
        <div class="bd-hint">«Слить» — новое добавится, своё не тронется. «Заменить» — сначала кладу на сервер копию нынешнего (<code>${esc(cfg().file.replace(/\.json$/, ''))}.before-import.json</code>), потом заменяю.</div></div>`;
}
function profSheet(key, again = false) {
    const d = S.get();
    const p = d.profiles[key];
    if (!p) return;
    ui.sheet = { kind: 'prof', key };
    const base = baseCast().some(n => keyOf(n) === key);
    const extra = arr(chat().extra).some(x => x.key === key);
    const html = `<div class="bd-prof-h">${avatarOf(p, 'md')}<div><b>${esc(p.name)}</b><small>${eraLabel(p.key) ? `🕰 ${esc(eraLabel(p.key))}` : 'основная ролка'} · ключ <code>${esc(p.key)}</code></small></div></div>
        <div class="bd-actions">
            <button class="bd-btn primary" data-bd="lib-open" data-key="${esc(key)}">Открыть</button>
            ${base ? '<span class="bd-hint">он и так в этом чате</span>' : extra ? `<button class="bd-btn ghost" data-bd="lib-detach" data-key="${esc(key)}">📎 Убрать из этого чата</button>` : `<button class="bd-btn" data-bd="lib-attach" data-key="${esc(key)}">📎 В этот чат</button>`}
            <button class="bd-btn ghost" data-bd="lib-export" data-key="${esc(key)}">⬇ В файл</button>
            <button class="bd-btn danger" data-bd="lib-del" data-key="${esc(key)}">Удалить профиль</button>
        </div>
        <div class="bd-hint">«В этот чат» — его профиль виден здесь, как у остальных: Будуар шлёт его, когда Life видит его в сцене. Для NPC без карточки — самое то.</div>`;
    sheetSet(`📚 ${esc(short(p.name))}`, html, again);
}

// ───────────── 🏷 теги, 🖼 аватар ─────────────

function tagsSheet(again = false) {
    const d = S.get();
    ui.sheet = { kind: 'tags' };
    const html = `<div class="bd-hint">Свои метки цветом — на профили и фетиши. Тап по цвету — перекрасить; ✕ — убрать тег отовсюду.</div>
        ${d.tags.map(t => `<div class="bd-tagrow"><input class="bd-in" data-bd-tagname="${t.id}" value="${esc(t.name)}"><div class="bd-row">${TAG_COLORS.map(c => `<button class="bd-swatch${t.color === c ? ' on' : ''}" style="--c:${c}" data-bd="tag-color" data-id="${t.id}" data-v="${c}" aria-label="цвет"></button>`).join('')}</div><button class="bd-x sm" data-bd="tag-del" data-id="${t.id}" aria-label="Убрать">✕</button></div>`).join('') || '<div class="bd-hint">Тегов пока нет.</div>'}
        <div class="bd-add2"><input class="bd-in" data-bd-new="tag" placeholder="новый тег: 40-е, AU, после миссии…"><button class="bd-btn" data-bd="tag-add">＋</button></div>`;
    sheetSet('🏷 Теги', html, again);
}
function avaSheet(again = false) {
    const p = curP();
    if (!p) return;
    ui.sheet = { kind: 'ava' };
    const html = `<div class="bd-hint">Свой аватар профиля — для тех, у кого нет карточки, или если хочется другой. Квадрат 128 px, лежит в файле Будуара.</div>
        <div class="bd-ava-big">${avatarOf(p, 'xl')}</div>
        <div class="bd-actions"><button class="bd-btn" data-bd="ava-file">📁 Фото или файл</button><button class="bd-btn" data-bd="ava-paste">📋 Из буфера</button>${p.ava ? '<button class="bd-btn danger" data-bd="ava-del">Убрать свой</button>' : ''}</div>
        <label class="bd-l">Или вставь картинку сюда <small>долгий тап → «Вставить»</small></label>
        <div class="bd-paste" contenteditable="true" data-bd-paste="ava"></div>
        <label class="bd-l">По ссылке <small>сайт должен разрешать загрузку</small></label>
        <div class="bd-add2"><input class="bd-in" data-bd-new="ava-url" placeholder="https://…"><button class="bd-btn" data-bd="ava-url">↓</button></div>`;
    sheetSet('🖼 Аватар', html, again);
}

// ───────────── ⚗ из Character Chemistry ─────────────

const ccmHere = () => { try { const x = ctx().extensionSettings?.character_chemistry_manager; return x && Array.isArray(x.characters) && x.characters.length ? x : null; } catch { return null; } };
const CCM_WORD = { flirt: 'Flirt → 😏 флирт', spicy: 'Spicy → 🔥 искра и прелюдия', sex: 'Sex → процесс и пик', aftercare: 'Aftercare → после' };
const lifeRules = () => typeof A?.rules?.add === 'function';
function ccmSheet(P = null, again = false) {
    ui.sheet = { kind: 'ccm' };
    ui.ccm = P;
    const people = cast();
    const opts = (name) => {
        const hit = people.find(n => same(n, name) || norm(n).includes(norm(name)) || norm(name).includes(norm(short(n))));
        return `${people.map(n => `<option value="${esc(n)}"${hit && same(hit, n) ? ' selected' : ''}>${esc(short(n))}</option>`).join('')}<option value="new:${esc(name)}"${hit ? '' : ' selected'}>＋ новый: ${esc(short(name))}</option>`;
    };
    const html = `
        ${P ? `${P.chars.map((c, n) => `<div class="bd-move"><div><b>${esc(c.name)}</b><small>${c.list.length} ${plural(c.list.length, 'промпт', 'промпта', 'промптов')} · ${[...new Set(c.list.map(x => CCM_WORD[x.mid] || `свой режим «${str(x.def?.name || x.mid, 30)}» → вайб`))].map(esc).join(', ')}</small></div>
                <select class="bd-in" data-bd-new="ccm-${n}">${opts(c.name)}</select><button class="bd-btn" data-bd="ccm-take" data-n="${n}">Взять</button></div>`).join('') || '<div class="bd-hint">Людей с промптами в файле нет.</div>'}
            ${P.common.length ? `<div class="bd-move"><div><b>🌐 Общие промпты</b><small>${P.common.length} шт. → в Life → Правила сцены («всегда», шанс как был)${lifeRules() ? '' : ' — нужен Life 1.3.2+'}</small></div><button class="bd-btn" data-bd="ccm-common">Взять</button></div>` : ''}
            <div class="bd-hint">Flirt → вайб «😏 Флирт», Spicy → «🔥 Искра» и прелюдия, Sex → процесс и пик, Aftercare → «после»; свои режимы → свои вайбы (на состояния Life — по словам названия и условия, проверь). Сила 1–10 → 1–5, шанс — как был, выключенные — на паузе. Аватар и теги — тоже. Дубли не плодятся.</div>` : '<div class="bd-hint">Выбери файл экспорта Character Chemistry (библиотека или профиль) — или возьми из этой таверны, если расширение здесь стояло.</div>'}
        <div class="bd-actions"><button class="bd-btn" data-bd="ccm-file">📁 Файл экспорта</button>${ccmHere() ? '<button class="bd-btn" data-bd="ccm-here">Из этой таверны</button>' : ''}</div>`;
    sheetSet('⚗ Из Character Chemistry', html, again);
}

// ───────────── ⚙ ─────────────

function viewCfg() {
    const s = cfg();
    const profs = AI.profiles();
    const opt = (v, cur, t) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(t)}</option>`;
    const tog = (k, l, sub = '') => `<label class="bd-check"><input type="checkbox" data-bd-cfg="${k}" ${s[k] ? 'checked' : ''}> ${l}${sub ? ` <small>${sub}</small>` : ''}</label>`;
    const rng = (k, l, min, max, step) => `<label class="bd-l">${l} <b data-bd-out="cfg-${k}">${s[k]}${k.endsWith('Chance') || k === 'romDay' ? '%' : ''}</b></label><input type="range" min="${min}" max="${max}" step="${step}" value="${s[k]}" data-bd-cfg="${k}">`;
    let fmOn = false;
    try { fmOn = !!document.getElementById('fm-ext-settings') || !!document.getElementById('fm-mini-btn'); } catch { /* */ }
    let ccmOn = false;
    try { ccmOn = !!document.getElementById('ccm-mini') || !!document.getElementById('ccm-extension-settings'); } catch { /* */ }
    return `<div class="bd-card">
        ${sec('Модель 18+', 'машина, «как у него», примеры, сбор профиля')}
        <select class="bd-in" data-bd-cfg="model18">${opt('', s.model18, '— не выбран (тогда умная модель Life) —')}${profs.map(p => opt(p.name, s.model18, p.name)).join('')}</select>
        <input class="bd-in" data-bd-cfg="model18Name" value="${esc(s.model18Name)}" placeholder="модель внутри профиля, необязательно (x-ai/grok-…)">
        <label class="bd-l">Собирать профиль по карточке</label>
        <select class="bd-in" data-bd-cfg="collectBy">${opt('18', s.collectBy, 'Грок (профиль выше)')}${opt('deep', s.collectBy, 'умной моделью Life')}</select>
    </div>
    <div class="bd-card">
        ${sec('Как работает')}
        ${tog('guard', '⚠ Сторож границ под постом', 'Летописец сверяет пост с «никогда»')}
        ${tog('guardRe', 'Страховка по словам', 'удушье, пощёчина, кровь, связанные руки — регексом')}
        ${tog('rulesOn', '📜 Правила в сексе уходят модели', 'выкл — лежат в списке, но молчат')}
        ${tog('rulesGuard', '📜 Сторож правил', 'пропущено — чип под постом; работает вместе со сторожем границ')}
        ${tog('cap', 'Колпак на оттенок Life', 'авто «жёстко/зло» при «без грубости» → стиль основы')}
        ${tog('body', 'Тело сегодня', 'срок, раны, рука, Камни')}
        ${tog('trig', 'Триггеры → границы')}
        ${tog('fit', '🌸 Тело к телу', 'размер и теснота кубиком на сцену, первый раз — плашка и боль по кубику')}
        ${tog('outside', 'Намёки вне постели')}
        ${rng('outsideChance', 'Шанс намёка', 0, 60, 5)}
        ${tog('wishes', 'Тайные желания всплывают')}
        ${rng('wishChance', 'Шанс', 0, 30, 1)}
        ${rng('focusMax', 'Фетишей на человека за ответ (общий лимит)', 1, 5, 1)}
        <label class="bd-l">Если выпало больше лимита</label>
        <select class="bd-in" data-bd-cfg="pickBy">${opt('power', s.pickBy, 'сильные первыми')}${opt('fair', s.pickBy, 'честно поровну — сила не влияет')}</select>
    </div>
    <div class="bd-card">
        ${sec('💗 Романтика', 'основа, карточки, ступени, сторож — по моментам Life', 'rcards')}
        ${tog('romOn', 'Романтика уходит модели', 'выкл — ни основы, ни карточек, ни границ романтики')}
        ${rng('romMax', 'Карточек на человека за ответ (в «своих» моментах)', 1, 4, 1)}
        ${rng('romDay', 'Между делом: от шанса карточки остаётся, %', 0, 100, 5)}
        ${tog('romGuard', '⚠ Сторож «никогда» романтики', 'Летописец + слова: крик на неё, сюсюканье, «слова-никогда» в кавычках')}
        ${tog('romWishes', 'Тайные мечты о двоих всплывают')}
        ${rng('romWishChance', 'Шанс', 0, 30, 1)}
        <label class="bd-l">Кто пишет романтику <small>машина, сбор по карточке, «как у него»</small></label>
        <select class="bd-in" data-bd-cfg="romBy">${opt('deep', s.romBy, 'умная модель Life')}${opt('18', s.romBy, 'Грок (профиль «Модель 18+»)')}</select>
    </div>
    <div class="bd-card">
        ${sec('🎭 Вайбы', 'флирт, искра, свои — горят по Life', 'modes')}
        ${tog('modesOn', 'Вайбы включены', 'что к вайбу привязано, уходит модели, пока он горит')}
        <div class="bd-hint">Состояние ставит Life: «Внутри» (Летописец по постам или ты руками) и Пульт мастера → «Поведение на сцену». Общие заметки сцены с 🎲 шансом — в Life → Мир → Правила сцены. Что ушло модели — в Life «Что записал пост» и тут в Пульте → «Последний ответ».${S.get().common.length ? ` <b>Ждут переезда в Правила сцены: ${S.get().common.length}</b> — обнови Life до 1.3.2.` : ''}</div>
    </div>
    <div class="bd-card">
        ${sec('Хранение')}
        <div class="bd-hint">Профили — файлом на сервере <code>user/files/${esc(s.file)}</code> (не в settings.json), копия — в этом браузере; состояние сцены — в чате и копией в браузере. Последняя запись: ${S.get().at ? new Date(S.get().at).toLocaleString('ru') : '—'}.</div>
        ${fmOn ? '<div class="bd-warn">Старый Fetish Manager ещё включён — он кидает свой кубик поверх Будуара. Перенеси (🔥 → ↪) и убери его командой из чата с Claude.</div>' : ''}
        ${ccmOn ? '<div class="bd-warn">Character Chemistry ещё включён — он шлёт свои промпты поверх Будуара. Перенеси (📚 → ⚗) и выключи его.</div>' : ''}
        <div class="bd-hint">Будуар ${esc(C.VERSION)} · Life ${esc(A?.version || globalThis.LifeBridge?.version || '?')}</div>
    </div>
    ${filesCard()}`;
}

// ───────────── ⭐ образец из поста: «✎ править» Life → тап по абзацу → «🌹 В Будуар» ─────────────

/** Абзац живого поста — образцом «как это звучит у него» к фетишу или жесту. who — чей абзац (говорящий). */
export async function fromLine(i, line, sent = '', who = '') {
    const t = txt(line);
    if (!t) { toast('info', 'Пустой абзац'); return; }
    const was = isOpen();
    await open(ui.wing === 'romance' ? 'romance' : 'passion', who);
    if (!isOpen()) return;
    ui.line = { i: num(i, 0), line: t, sent: txt(sent), who: ui.who, only: false, solo: !was };
    lineSheet();
}

function lineSheet(again = false) {
    const L = ui.line;
    if (!L) return;
    const p = prof(L.who);
    const t = L.only && L.sent ? L.sent : L.line;
    const score = (k) => similar(t, `${k.name} ${k.text} ${catKink(k.k)?.d || ''} ${k.ex.join(' ')}`);
    const kinks = p.kinks.filter(k => k.state !== 'no').map(k => ({ k, s: score(k) })).sort((a, b) => b.s - a.s);
    const near = new Set(kinks.filter(x => x.s >= 0.06).slice(0, 3).map(x => x.k.id));
    const rcs = RU.lineCards(p, t);
    const rnear = new Set(rcs.filter(x => x.s >= 0.06).slice(0, 3).map(x => x.k.id));
    const people = cast();
    const romFirst = ui.wing === 'romance';
    ui.sheet = { kind: 'line' };
    const rblock = rcs.length ? `<label class="bd-l">К романтике${rnear.size ? ' <small>⭐ — похоже по словам</small>' : ''}</label><div class="bd-ln-list">${rcs.map(({ k }) => `<button class="bd-ln rom${rnear.has(k.id) ? ' near' : ''}" data-bd="ln-g" data-id="${esc(k.id)}"><span>${rnear.has(k.id) ? '⭐ ' : '💗 '}${esc(str(k.name, 70))}</span><small>${(RSTATES.find(x => x[0] === k.state) || RSTATES[0])[2]} · ${k.ex.length ? `${k.ex.length} обр.` : 'без образцов'}</small></button>`).join('')}</div>` : '';
    const html = `
        <div class="bd-hint">Пост #${L.i} — образцом «как это звучит у ${esc(short(p.name))}». Модели уходит один из образцов, когда фетиш или карточка романтики выпали на кубике (до ~420 знаков, по концу фразы). Подрежь, если длинно.</div>
        <textarea class="bd-in" rows="5" data-bd-new="line-t">${esc(t)}</textarea>
        ${L.sent && L.sent !== L.line ? `<div class="bd-row">${chip(L.only, 'ln-only', '', L.only ? '✓ только фраза под пальцем' : 'только фраза под пальцем', 'sm')}</div>` : ''}
        ${people.length > 1 ? `<label class="bd-l">Чей образец</label><div class="bd-row wrap">${people.map(n => chip(same(n, L.who), 'ln-who', `data-v="${esc(n)}"`, `${avatar(n, 'xs')} ${esc(short(n))}`, 'sm')).join('')}</div>` : ''}
        ${romFirst ? rblock : ''}
        <label class="bd-l">К фетишу${near.size ? ' <small>⭐ — похоже по словам</small>' : ''}</label>
        ${kinks.length ? `<div class="bd-ln-list">${kinks.map(({ k }) => `<button class="bd-ln${near.has(k.id) ? ' near' : ''}" data-bd="ln-k" data-id="${esc(k.id)}"><span>${near.has(k.id) ? '⭐ ' : ''}${esc(k.name)}</span><small>${stLabel(k.state)[2]} · ${k.ex.length ? `${k.ex.length} обр.` : 'без образцов'}</small></button>`).join('')}</div>` : '<div class="bd-hint">Фетишей пока нет — заведи новый ниже.</div>'}
        ${romFirst ? '' : rblock}
        <label class="bd-l">Или новое</label>
        <div class="bd-add2"><input class="bd-in" data-bd-new="line-name" placeholder="как назвать: фетиш или романтика"><button class="bd-btn" data-bd="ln-new">＋ фетиш</button><button class="bd-btn" data-bd="ln-newg">＋ 💗 романтика</button></div>`;
    if (again) { const b = document.querySelector('#bd-app .bd-sheet-b'); if (b) { const typed = b.querySelector('[data-bd-new="line-name"]')?.value || ''; b.innerHTML = html; if (typed) b.querySelector('[data-bd-new="line-name"]').value = typed; return; } }
    openSheet('⭐ Образец из поста', html);
}

function lineDone(msg) {
    const solo = !!ui.line?.solo;
    ui.line = null;
    S.save();
    try { A?.updatePrompt?.(); } catch { /* */ }
    toast('success', msg);
    closeSheet();
    if (solo) close(); else render();
}

// ───────────── под постом: сторож и «что ушло» ─────────────

export function paint(el, id) {
    const m = ctx().chat?.[id];
    el.querySelector(':scope .bd-ind')?.remove();   // строка 0.2 под постом — в 0.3 её нет (есть чипы Life)
    const g = cfg().guard ? guardOf(id, m) : null;
    const old = el.querySelector(':scope .bd-guard');
    const list = arr(g?.list).map((x, n) => ({ ...x, n })).filter(x => !x.off);
    if (!list.length || list.every(x => x.done)) { old?.remove(); return; }
    const live = list.filter(x => !x.done);
    const open = ui.open.has(id);
    const all = (xs, k) => xs.every(x => x.kind === k);
    const by = (x) => (x.who ? ` — ${esc(short(x.who))}` : '');
    // 0.6: граница — «такого не бывает», правило — «это обязано быть»; вперемешку — у каждого своё слово
    const word = (x) => (x.kind === 'rom' ? 'никогда' : x.kind === 'rule' ? 'пропущено правило' : 'граница');
    const mixed = live.some(x => word(x) !== word(live[0]));
    const html = !open
        ? `<div class="bd-guard${all(live, 'rom') ? ' rom' : all(live, 'rule') ? ' rule' : ''}"><button class="bd-guard-chip" data-bd="gd-open" data-mes="${id}">${all(live, 'rule') ? '📜' : '⚠'} ${mixed ? '' : `<b>${word(live[0])}:</b> `}${live.map(x => `${mixed ? `${word(x)}: ` : ''}${esc(x.lim)}${by(x)}`).join(' · ')}</button></div>`
        : `<div class="bd-guard open${all(list, 'rom') ? ' rom' : all(list, 'rule') ? ' rule' : ''}"><div class="bd-guard-h"><b>${all(list, 'rom') ? '⚠ Нарушено «никогда»' : all(list, 'rule') ? '📜 Пропущено правило' : list.some(x => x.kind === 'rule') ? '⚠ Границы и правила' : '⚠ Нарушена граница'}</b><button data-bd="gd-open" data-mes="${id}">свернуть</button></div>
            ${list.map(x => `<div class="bd-guard-i${x.done ? ' done' : ''}"><div><b>${esc(x.kind === 'rule' ? x.t || x.lim : x.lim)}</b> — ${x.kind === 'rom' ? '💗 никогда' : x.kind === 'rule' ? '📜 правило' : 'граница'}${x.who ? `${x.kind === 'rule' ? ' ·' : ''} ${esc(short(x.who))}` : ''}${x.src === 're' ? ' <small>(по словам)</small>' : ''}</div><q>${esc(x.q)}</q>
            <div class="bd-row">${x.done ? '<span>✓ переписано</span>' : ui.busy.has(`g:${id}:${x.n}`) ? '<span>переписываю…</span>' : `<button class="bd-btn primary" data-bd="gd-fix" data-mes="${id}" data-n="${x.n}">${x.kind === 'rule' ? 'Поправить' : 'Переписать без этого'}</button><button class="bd-btn ghost" data-bd="gd-no" data-mes="${id}" data-n="${x.n}">${x.kind === 'rule' ? 'Всё в порядке' : 'Не нарушение'}</button>`}</div></div>`).join('')}</div>`;
    const sig = String(html.length) + live.length;
    if (old && old.dataset.sig === sig) return;
    old?.remove();
    const hostEl = el.querySelector('.mes_block') || el;
    const t = document.createElement('div');
    t.innerHTML = html;
    const node = t.firstElementChild;
    node.dataset.sig = sig;
    const anchor = hostEl.querySelector(':scope > .mes_text');
    if (anchor) anchor.after(node); else hostEl.append(node);
}
export function paintAll() {
    document.querySelectorAll('#chat > .mes[mesid]').forEach(el => { try { paint(el, Number(el.getAttribute('mesid'))); } catch { /* */ } });
}

// 0.3: плавающей 🌹 нет — у Life своя кнопка и плитка «🌹 Будуар» в Пульте (а чужие плавающие Life и так прячет).

function pickFile(accept, onFile) {
    document.querySelectorAll('.bd-filepick').forEach(x => x.remove());
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    inp.className = 'bd-filepick';
    inp.style.display = 'none';
    inp.addEventListener('change', () => { const f = inp.files?.[0]; inp.remove(); if (f) Promise.resolve(onFile(f)).catch(e => toast('warning', esc(String(e?.message || e)))); });
    (document.querySelector('#bd-app') || document.body).append(inp);
    inp.click();
}
async function readJson(f) {
    if (f.size > 25 * 1024 * 1024) throw new Error('Файл больше 25 МБ');
    try { return JSON.parse(await f.text()); } catch { throw new Error('Это не JSON'); }
}
function downloadJson(obj, name) {
    const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    (document.querySelector('#bd-app') || document.body).append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const fileName = (s) => String(s || 'buduar').replace(/[^0-9A-Za-zА-Яа-яЁё _-]+/g, '').trim().replace(/\s+/g, ' ') || 'buduar';
async function makeAvatar(blob) {
    if (!blob || !/^image\//.test(blob.type || 'image/')) throw new Error('Нужна картинка');
    if (blob.size > 20 * 1024 * 1024) throw new Error('Картинка больше 20 МБ');
    const url = URL.createObjectURL(blob);
    try {
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Не открылась картинка')); img.src = url; });
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        if (!side) throw new Error('Картинка пустая');
        const cv = document.createElement('canvas');
        cv.width = cv.height = Math.min(128, side);
        const g = cv.getContext('2d');
        // лица на портретах обычно вверху — квадрат берём ближе к верху, а не ровно из середины
        g.drawImage(img, (img.naturalWidth - side) / 2, Math.max(0, (img.naturalHeight - side) * 0.25), side, side, 0, 0, cv.width, cv.height);
        let data = cv.toDataURL('image/webp', 0.82);
        if (!/^data:image\/webp/.test(data)) data = cv.toDataURL('image/jpeg', 0.86);
        return data;
    } finally { URL.revokeObjectURL(url); }
}
async function setAva(blob) {
    const p = curP();
    if (!p) return;
    p.ava = await makeAvatar(blob);
    changed();
    repaintSheet();
    toast('success', `Аватар ${esc(short(p.name))} — свой`);
}
/** Вставка картинки в поле аватара (долгий тап → «Вставить»). */
export function onPaste(ev) {
    const el = ev.target?.closest?.('[data-bd-paste]');
    if (!el) return;
    const item = [...(ev.clipboardData?.items || [])].find(i => i.kind === 'file' && /^image\//.test(i.type));
    ev.preventDefault();
    if (!item) { toast('info', 'В буфере нет картинки'); return; }
    setAva(item.getAsFile()).catch(e => toast('warning', esc(String(e?.message || e))));
}

// ───────────── тапы ─────────────

function cur() { return curP(); }
function kinkOfSheet() { const s = ui.sheet; const p = s ? S.get().profiles[s.key] : null; return { p, k: p?.kinks.find(x => x.id === s?.id) }; }
const val = (sel, root = document) => root.querySelector(sel)?.value?.trim() || '';
const changed = (repaint = true) => { dropMate(); S.save(); try { A?.updatePrompt?.(); } catch { /* */ } if (repaint) renderSoon(); };
const chatChanged = () => { dropMate(); saveChat(); try { A?.updatePrompt?.(); A?.renderSoon?.(); } catch { /* */ } renderSoon(); };
const noKid = (n) => { if (!isMinor(n)) return false; toast('info', `${esc(short(canon(n)))} младше 18 — в Будуаре такого профиля нет`); return true; };
const keyFor = (name) => {
    const hit = cast().find(n => same(n, name));
    return hit ? { key: keyOf(hit), name: hit } : { key: keyOf(name), name: canon(name) };
};
async function ensureOpen(tab = '') { if (!isOpen()) await open(tab); return isOpen(); }

export async function onClick(ev) {
    const el = ev.target.closest('[data-bd]');
    if (!el) return;
    const act = el.dataset.bd;
    ev.preventDefault();
    ev.stopPropagation();
    const root = el.closest('.bd-sheet') || el.closest('.bd-card') || el.closest('.bd-pult') || document;
    try { await handle(act, el, root); } catch (e) { console.warn('[Будуар]', act, e); toast('warning', esc(String(e?.message || e))); }
}

async function handle(act, el, root) {
    const d = S.get();
    const id = el.dataset.id;
    switch (act) {
        case 'close': close(); return;
        case 'open': open(); return;
        case 'sheet-close': ui.line = null; closeSheet(); render(); return;
        case 'help': {
            const h = HELP[el.dataset.v];
            if (!h) return;
            if (isOpen()) openSheet(`❓ ${esc(h[0])}`, `<div class="bd-help-t">${esc(h[1])}</div>`);
            else toast('info', esc(h[1]), `❓ ${esc(h[0])}`, { timeOut: 9000 });
            return;
        }
        case 'ln-only': if (ui.line) { ui.line.only = !ui.line.only; lineSheet(true); } return;
        case 'ln-who': if (ui.line) { ui.line.who = canon(el.dataset.v); lineSheet(true); } return;
        case 'ln-k': case 'ln-g': {
            const L = ui.line;
            if (!L) return;
            const t = val('[data-bd-new="line-t"]', root);
            if (!t) { toast('info', 'Образец пустой — оставь хоть фразу'); return; }
            const p = prof(L.who);
            if (act === 'ln-k') {
                const k = p.kinks.find(x => x.id === id);
                if (!k) return;
                k.ex = C.addEx(k.ex, t);
                lineDone(`⭐ образец к «${esc(k.name)}» — ${esc(short(p.name))}`);
            } else {
                const k = p.romance.cards.find(x => x.id === id);
                if (!k) return;
                k.ex = C.addEx(k.ex, t);
                lineDone(`💗 образец к «${esc(str(k.name, 40))}» — ${esc(short(p.name))}`);
            }
            return;
        }
        case 'ln-new': case 'ln-newg': {
            const L = ui.line;
            if (!L) return;
            const t = val('[data-bd-new="line-t"]', root);
            const name = val('[data-bd-new="line-name"]', root);
            if (!name) { toast('info', 'Назови — как этот фетиш или карточка романтики зовётся'); return; }
            const p = prof(L.who);
            if (act === 'ln-newg') {
                const k = R.rAddCustom(p, str(name, 60), { ex: t ? [t] : [], src: 'post', chance: 40 });
                if (!k) return;
                ui.line = null;
                ui.who = p.name;
                ui.key = '';
                ui.tab = 'romance';
                ui.wing = 'romance';
                changed();
                toast('success', `⭐ новая карточка романтики «${esc(k.name)}» — настрой силу, кубик и когда`, '💌 Романтика');
                RU.cardSheet(p.key, k.id);
                return;
            }
            const k = C.fixKink({ name: str(name, 60), state: 'yes', power: 3, chance: 40, ex: t ? [t] : [], src: 'post' });
            if (!k) return;
            p.kinks.push(k);
            ui.line = null;
            ui.who = p.name;
            ui.key = '';
            ui.tab = 'passion';
            changed();
            toast('success', `⭐ новый фетиш «${esc(k.name)}» — настрой силу, кубик и когда`);
            kinkSheet(p.key, k.id);
            return;
        }
        case 'tab': ui.tab = el.dataset.v; render(); return;
        case 'wing': {
            const w = el.dataset.v === 'romance' ? 'romance' : 'passion';
            if (ui.wing === w) return;
            ui.wing = w;
            ui.tab = ['lib', 'cfg'].includes(ui.tab) ? ui.tab : (TWIN[ui.tab] || (w === 'romance' ? 'romance' : 'passion'));
            closeSheet();
            render();
            return;
        }
        case 'who': ui.who = el.dataset.v; ui.key = ''; ui.mach.cards = []; ui.mateBack = null; render(); return;
        // 0.6.1: 💞 с кем он
        case 'mate-open': mateSheet(); return;
        case 'mate-set': { const p = cur(); p.mate = el.dataset.v || ''; changed(); repaintSheet(); return; }
        case 'mate-redo': await retarget(); return;
        case 'mate-keep': { const p = cur(); settleMate(p); changed(); return; }
        case 'mate-ok': ui.mateBack = null; render(); return;
        case 'mate-undo': {
            const b = ui.mateBack;
            if (!b) return;
            M.undoRetarget(b.list);
            if (d.profiles[b.key]) d.profiles[b.key].forWho = b.from;   // снова «под того» — плашка вернётся, можно переписать ещё раз
            ui.mateBack = null;
            changed();
            return;
        }
        case 'lib-back': ui.tab = 'lib'; render(); return;
        case 'filter': ui.filter = el.dataset.v; render(); return;
        case 'tag-f': ui.tagF = el.dataset.v || ''; render(); return;
        case 'k-more': ui.kAll = true; render(); return;
        case 'prof-tog': ui.profOpen = !ui.profOpen; render(); return;
        case 'p-max': { const p = cur(); p.max = el.dataset.v === '' ? null : clamp(num(el.dataset.v, 2), 0, 9); changed(); return; }
        case 'p-tag': { const p = cur(); p.tags = p.tags.includes(id) ? p.tags.filter(x => x !== id) : [...p.tags, id]; changed(); return; }
        case 'p-mute': {
            const st = chat();
            const key = el.dataset.key;
            st.mute = st.mute.includes(key) ? st.mute.filter(x => x !== key) : [...st.mute, key];
            toast('info', st.mute.includes(key) ? '🔕 В этом чате ему от Будуара — только границы и правила' : '🔔 Снова шлю всё');
            chatChanged();
            return;
        }
        case 'preset': C.applyPreset(cur(), el.dataset.v); toast('success', `Основа ${esc(short(cur().name))}: «${esc(PRESETS.find(x => x.id === el.dataset.v)?.name || '')}»`); changed(); return;
        case 'style': cur().base.style = el.dataset.v; changed(); return;
        case 'fit-reroll': { const f = cur().base.fit; f.sizeRoll = ''; f.tightRoll = ''; toast('info', '🎲 Бросится заново на следующей сцене'); changed(); return; }
        case 'fit-first-back': { const f = cur().base.fit; f.first = 'yes'; f.firstWith = ''; f.firstAt = ''; changed(); return; }
        case 'libido': cur().base.libido.lvl = clamp(num(el.dataset.v, 3), 1, 5); changed(); return;
        case 'hard-add': limitSheet(); return;
        case 'hard-pick': { const p = cur(); const has = p.base.hard.find(h => h.k === el.dataset.v); if (has) p.base.hard = p.base.hard.filter(h => h !== has); else C.addLimit(p, el.dataset.v); changed(); limitSheet(); return; }
        case 'hard-own': { const t = val('[data-bd-new="hard"]', root); if (t) { C.addLimit(cur(), t); changed(); closeSheet(); } return; }
        case 'hard-del': { const p = cur(); p.base.hard = p.base.hard.filter(h => h.id !== id); changed(); return; }
        case 'soft-add': { const t = val('[data-bd-new="soft-t"]', root); if (!t) return; cur().base.soft.push({ id: `s${Date.now().toString(36)}`, t, cond: val('[data-bd-new="soft-c"]', root) }); changed(); return; }
        case 'soft-del': { const p = cur(); p.base.soft = p.base.soft.filter(x => x.id !== id); changed(); return; }
        // 📜 правила в сексе
        case 'rl-go': await open('rules'); return;
        case 'rl-list': rulesSheet(); return;
        case 'rl-all': ui.rulesAll = true; render(); return;
        case 'rl-add': {
            const box = root.querySelector('[data-bd-new="rule"]');
            if (!box?.value.trim()) return;
            const n = RL.addRules(d, RL.parseRules(box.value, { whoOf }));
            draftSet('rule', '');
            box.value = '';
            changed();
            toast(n ? 'success' : 'info', n > 1 ? `📜 Добавила: ${n}` : n ? '📜 Правило в списке' : 'Такое правило уже есть');
            return;
        }
        case 'rl-open': ruleSheet(id); return;
        case 'rl-who': case 'rl-when': {
            const r = d.rules.find(x => x.id === ui.sheet?.id);
            if (!r) return;
            takeRules();
            const f = act === 'rl-who' ? 'who' : 'when';
            const v = el.dataset.v;
            r[f] = !v ? [] : r[f].includes(v) ? r[f].filter(x => x !== v) : [...r[f], v];
            changed();
            repaintSheet();
            return;
        }
        case 'rl-del': { const rid = ui.sheet?.id; if (!confirm('Удалить правило?')) return; d.rules = d.rules.filter(x => x.id !== rid); ui.sheet = null; closeSheet(); changed(); return; }
        case 'wish-add': { const t = val('[data-bd-new="wish"]', root); if (!t) return; cur().wishes.push({ id: `w${Date.now().toString(36)}`, t, hidden: true, voiced: false, mes: null }); changed(); return; }
        case 'wish-del': { const p = cur(); p.wishes = p.wishes.filter(x => x.id !== id); changed(); return; }
        case 'wish-kink': { const p = cur(); const w = p.wishes.find(x => x.id === id); if (w) { C.addCustom(p, str(w.t, 50), { state: 'fantasy', text: w.t, src: 'wish' }); p.wishes = p.wishes.filter(x => x !== w); toast('success', 'В фетишах — фантазией: первый раз можно взвести в пульте'); changed(); } return; }
        case 'k-open': kinkSheet(cur().key, id); return;
        case 'k-set': { const { k } = kinkOfSheet(); if (!k) return; const f = el.dataset.f; k[f] = f === 'power' ? clamp(num(el.dataset.v, 3), 1, 5) : el.dataset.v; changed(false); repaintSheet(); renderSoon(); return; }
        case 'k-tog': { const { k } = kinkOfSheet(); if (!k) return; const f = el.dataset.f; const v = el.dataset.v; k[f] = k[f].includes(v) ? k[f].filter(x => x !== v) : [...k[f], v]; changed(false); repaintSheet(); renderSoon(); return; }
        case 'k-with': { const { k } = kinkOfSheet(); if (!k) return; k.with[C.nk(el.dataset.o)] = el.dataset.v; changed(false); repaintSheet(); renderSoon(); return; }
        case 'k-ex-add': { const { k } = kinkOfSheet(); const t = val('[data-bd-new="ex"]', root); if (k && t) { k.ex.push(t); changed(false); repaintSheet(); } return; }
        case 'k-ex-del': { const { k } = kinkOfSheet(); if (k) { k.ex.splice(num(el.dataset.n, 0), 1); changed(false); repaintSheet(); } return; }
        case 'k-del': { const { p, k } = kinkOfSheet(); if (p && k && confirm(`Убрать «${k.name}»?`)) { p.kinks = p.kinks.filter(x => x !== k); closeSheet(); changed(); } return; }
        case 'k-describe': await describe(); return;
        case 'cat-open': catalogSheet(); return;
        case 'cat-add': { const k = C.addFromCatalog(cur(), el.dataset.v); changed(false); if (k) kinkSheet(cur().key, k.id); return; }
        case 'own-add': { const n = prompt('Название фетиша:'); if (!str(n)) return; const k = C.addCustom(cur(), n); changed(false); if (k) kinkSheet(cur().key, k.id); return; }
        case 'collect': await collect(); return;
        case 'move-open': moveSheet(); return;
        case 'fm-take': {
            const x = C.fmProfiles(fmData())[num(el.dataset.n, 0)];
            const who = val(`[data-bd-new="fm-${el.dataset.n}"]`, root) || ui.who;
            if (!x) return;
            const n = C.mergeKinks(prof(who), x.kinks);
            toast('success', `${esc(short(who))}: из Fetish Manager — ${n} ${plural(n, 'фетиш', 'фетиша', 'фетишей')}`);
            changed();
            return;
        }
        case 'life-take': {
            const who = el.dataset.v;
            if (noKid(who)) return;
            const traits = arr(A?.chatMeta?.()?.lust?.traits?.[who]);
            const n = C.fromLifeTraits(prof(who), traits);
            toast('success', `${esc(short(who))}: из Life — ${n}`);
            changed();
            return;
        }
        case 'life-bed': {
            const who = el.dataset.v;
            const p = prof(who);
            const add = lifeBed(who).filter(t => !norm(p.base.note).includes(norm(t)));
            if (!add.length) { toast('info', 'Это уже в основе'); return; }
            p.base.note = [p.base.note, ...add].filter(Boolean).join('; ');
            toast('success', `${esc(short(who))}: в основу из Life «Внутри» — ${add.length}. Глянь, не спорит ли с «никогда».`);
            changed();
            return;
        }
        case 'copy-era': eraSheet(); return;
        case 'copy-from': {
            const src = d.profiles[el.dataset.v];
            const p = cur();
            if (!src || !confirm(`Заменить профиль ${short(p.name)} в этой эпохе копией?`)) return;
            d.profiles[p.key] = C.copyProfile(src, p.key, p.name);
            closeSheet();
            changed();
            return;
        }
        // 🎭 вайбы
        case 'mode-open': if (await ensureOpen(ui.tab)) modeSheet(el.dataset.v); return;
        case 'mode-new': ui.modeDraft = { name: '', ico: '✦', life: [] }; if (await ensureOpen(ui.tab)) modeSheet(''); return;
        case 'mode-life': {
            const m = ui.sheet?.id ? C.modeById(d, ui.sheet.id) : null;
            const t = m || ui.modeDraft;
            const v = el.dataset.v;
            if (!t || !/^(st|beh):[a-z]+$/.test(v)) return;
            t.life = t.life.includes(v) ? t.life.filter(x => x !== v) : [...t.life, v];
            if (m) { changed(false); renderSoon(); }
            repaintSheet();
            return;
        }
        case 'mode-ico': {
            const m = ui.sheet?.id ? C.modeById(d, ui.sheet.id) : null;
            if (m) { m.ico = el.dataset.v; changed(false); renderSoon(); } else if (ui.modeDraft) ui.modeDraft.ico = el.dataset.v;
            repaintSheet();
            return;
        }
        case 'mode-kink': {
            const p = cur();
            const k = p?.kinks.find(x => x.id === id);
            const mid = ui.sheet?.id;
            if (!k || !mid) return;
            k.modes = k.modes.includes(mid) ? k.modes.filter(x => x !== mid) : [...k.modes, mid];
            changed(false);
            repaintSheet();
            renderSoon();
            return;
        }
        case 'mode-create': {
            const dr = ui.modeDraft || {};
            const name = str(val('[data-bd-mode="name"]', root) || dr.name, 40);
            if (!name) { toast('info', 'Назови вайб'); return; }
            if (d.modes.some(m => norm(m.name) === norm(name))) { toast('info', 'Такой вайб уже есть'); return; }
            if (!arr(dr.life).length) { toast('info', 'Отметь, на что в Life он загорается: состояние «Внутри» или «Поведение на сцену»'); return; }
            const m = { id: C.newModeId(), name, ico: dr.ico || '✦', life: [...dr.life], factory: false };
            d.modes.push(m);
            ui.modeDraft = null;
            changed();
            toast('success', `${esc(m.ico)} Вайб «${esc(name)}» — привяжи к нему фетиши и напиши, как это у него`);
            modeSheet(m.id);
            return;
        }
        case 'mode-reset': { const mid = ui.sheet?.id; if (mid && C.dropMode(d, mid)) { changed(); repaintSheet(); toast('info', 'Как было'); } return; }
        case 'mode-del': {
            const mid = ui.sheet?.id;
            const m = C.modeById(d, mid);
            if (!m || m.factory || !confirm(`Удалить вайб «${m.name}»? Отвяжется от фетишей и заметок «как у него».`)) return;
            C.dropMode(d, mid);
            closeSheet();
            changed();
            return;
        }
        // 📚 все профили
        case 'lib-tag': ui.libTag = el.dataset.v || ''; render(); return;
        case 'lib-open': {
            const key = el.dataset.key;
            const hit = cast().find(n => keyOf(n) === key);
            if (hit) { ui.who = hit; ui.key = ''; } else ui.key = key;
            ui.tab = ui.wing === 'romance' ? 'romance' : 'passion';
            closeSheet();
            render();
            return;
        }
        case 'lib-more': profSheet(el.dataset.key); return;
        case 'lib-attach': {
            const p = d.profiles[el.dataset.key];
            if (!p || noKid(p.name)) return;
            if (cast().some(n => same(n, p.name))) { toast('info', `${esc(short(p.name))} уже в этом чате`); return; }
            chat().extra.push({ key: p.key, name: p.name });
            chatChanged();
            repaintSheet();
            toast('success', `📎 ${esc(short(p.name))} — в этом чате`);
            return;
        }
        case 'lib-detach': { const st = chat(); st.extra = st.extra.filter(x => x.key !== el.dataset.key); chatChanged(); repaintSheet(); return; }
        case 'lib-export': { const j = C.exportProfile(d, el.dataset.key); if (j) downloadJson(j, `Будуар — ${fileName(j.profile.name)}.json`); return; }
        case 'lib-del': {
            const p = d.profiles[el.dataset.key];
            if (!p || !confirm(`Удалить профиль «${p.name}»${eraLabel(p.key) ? ` (${eraLabel(p.key)})` : ''}? Основа, фетиши, нежность — всё. Копия файлом — ⬇ рядом.`)) return;
            delete d.profiles[p.key];
            const st = chat();
            st.extra = st.extra.filter(x => x.key !== p.key);
            st.mute = st.mute.filter(x => x !== p.key);
            if (ui.key === p.key) ui.key = '';
            saveChat();
            closeSheet();
            changed();
            return;
        }
        case 'lib-new': {
            const n = prompt('Имя — как в истории (для NPC без карточки тоже):');
            if (!str(n) || noKid(n)) return;
            const to = keyFor(str(n, 80));
            if (!d.profiles[to.key]) d.profiles[to.key] = C.newProfile(to.key, to.name);
            ui.key = cast().some(x => keyOf(x) === to.key) ? '' : to.key;
            if (!ui.key) ui.who = to.name;
            ui.tab = ui.wing === 'romance' ? 'romance' : 'passion';
            changed();
            return;
        }
        case 'tags-open': tagsSheet(); return;
        case 'tag-new': {
            const n = prompt('Название тега:');
            if (!str(n)) return;
            const t = C.addTag(d, n);
            if (!t) return;
            if (el.dataset.for === 'k') { const { k } = kinkOfSheet(); if (k && !k.tags.includes(t.id)) k.tags.push(t.id); }
            else if (el.dataset.for === 'r') { const s0 = ui.sheet; const k = s0?.kind === 'rcard' ? d.profiles[s0.key]?.romance.cards.find(x => x.id === s0.id) : null; if (k && !k.tags.includes(t.id)) k.tags.push(t.id); }
            else { const p = cur(); if (p && !p.tags.includes(t.id)) p.tags.push(t.id); }
            changed(false);
            repaintSheet();
            renderSoon();
            return;
        }
        case 'tag-add': { const n = val('[data-bd-new="tag"]', root); if (!n) return; C.addTag(d, n); changed(false); repaintSheet(); renderSoon(); return; }
        case 'tag-color': { const t = d.tags.find(x => x.id === id); if (t) { t.color = el.dataset.v; changed(false); repaintSheet(); renderSoon(); } return; }
        case 'tag-del': { const t = d.tags.find(x => x.id === id); if (!t || !confirm(`Убрать тег «${t.name}» отовсюду?`)) return; C.dropTag(d, id); if (ui.tagF === id) ui.tagF = ''; if (ui.libTag === id) ui.libTag = ''; changed(false); repaintSheet(); renderSoon(); return; }
        // 🖼 аватар
        case 'ava-open': avaSheet(); return;
        case 'ava-file': pickFile('image/*', (f) => setAva(f)); return;
        case 'ava-paste': {
            try {
                const items = await navigator.clipboard.read();
                for (const it of items) { const t = it.types.find(x => /^image\//.test(x)); if (t) { await setAva(await it.getType(t)); return; } }
                toast('info', 'В буфере нет картинки');
            } catch { toast('info', 'Буфер не дался — вставь картинку в поле ниже долгим тапом'); }
            return;
        }
        case 'ava-url': {
            const u = val('[data-bd-new="ava-url"]', root);
            if (!/^https?:\/\//i.test(u)) { toast('info', 'Нужна ссылка https://…'); return; }
            let r;
            try { r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch { toast('warning', 'Сайт не даёт скачать картинку — сохрани её и выбери файлом'); return; }
            if (!r.ok) { toast('warning', `Сайт ответил ${r.status}`); return; }
            await setAva(await r.blob());
            return;
        }
        case 'ava-del': { const p = cur(); if (p) { p.ava = ''; changed(); repaintSheet(); } return; }
        // файлы
        case 'p-export': { const p = cur(); const j = p && C.exportProfile(d, p.key); if (j) downloadJson(j, `Будуар — ${fileName(p.name)}.json`); return; }
        case 'p-import': {
            const p = cur();
            if (!p) return;
            pickFile('application/json,.json', async (f) => {
                const j = await readJson(f);
                if (j?.format === C.FILE_ALL) { toast('info', 'Это файл всего Будуара — загрузи его в 📚 → «Загрузить и слить»'); return; }
                let n = 0;
                const r = C.importOwn(S.get(), j, { keyFor: () => ({ key: p.key, name: p.name }) });
                if (r) n = r.n;
                else { const P = C.ccmParse(j); if (!P?.chars.length) { toast('warning', 'Не узнала файл: нужен профиль Будуара или Character Chemistry'); return; } n = C.ccmTake(S.get(), P, 0, p.key, p.name); }
                changed();
                toast('success', `${esc(short(p.name))}: из файла нового — ${n}`);
            });
            return;
        }
        case 'all-export': downloadJson(C.exportAll(d), `Будуар ${new Date().toISOString().slice(0, 10)}.json`); return;
        case 'all-import': case 'all-replace': {
            const replace = act === 'all-replace';
            pickFile('application/json,.json', async (f) => {
                const j = await readJson(f);
                if (replace) {
                    if (j?.format !== C.FILE_ALL) { toast('warning', 'Заменить можно только файлом всего Будуара (⬇ «Скачать всё»)'); return; }
                    if (!confirm('Заменить ВСЕ профили, режимы и общее содержимым файла? Нынешнее положу на сервер копией.')) return;
                    await S.backupAs('before-import');
                }
                const r = C.importOwn(S.get(), j, { replace, keyFor });
                if (r) {
                    changed();
                    toast('success', r.replaced ? `Заменено: профилей ${r.profiles}` : r.kind === 'one' ? `Профиль из файла — нового ${r.n}` : `Слито: новых профилей ${r.profiles}, нового всего ${r.n}`);
                    return;
                }
                const P = C.ccmParse(j);
                if (P) { ui.tab = 'lib'; render(); ccmSheet(P); return; }
                toast('warning', 'Не узнала файл: нужен экспорт Будуара или Character Chemistry');
            });
            return;
        }
        // ⚗ Character Chemistry
        case 'ccm-open': if (await ensureOpen('lib')) ccmSheet(ui.ccm); return;
        case 'ccm-file': pickFile('application/json,.json', async (f) => { const P = C.ccmParse(await readJson(f)); if (!P) { toast('warning', 'Это не файл Character Chemistry'); return; } ccmSheet(P); }); return;
        case 'ccm-here': { const P = C.ccmParse(ccmHere()); if (!P) { toast('info', 'Здесь Character Chemistry пуст'); return; } ccmSheet(P); return; }
        case 'ccm-take': {
            const n = num(el.dataset.n, 0);
            const v = val(`[data-bd-new="ccm-${n}"]`, root);
            if (!ui.ccm || !v) return;
            const to = v.startsWith('new:') ? keyFor(v.slice(4)) : { key: keyOf(v), name: canon(v) };
            // Life 1.7: режимы не про близость — в «🧭 Инстинкты» Life (настроение → импульс), а не в вайбы
            const life = globalThis.LifeInstincts?.takeCcm ? (def, pr) => globalThis.LifeInstincts.takeCcm(to.name, def, pr) : null;
            let toLife = 0;
            const added = C.ccmTake(d, ui.ccm, n, to.key, to.name, life ? (def, pr) => { const k = life(def, pr); toLife += k; return 0; } : null);
            changed();
            try { if (toLife) { saveCfg(); globalThis.LifeBridge?.api?.updatePrompt?.(); } } catch { /* */ }
            toast('success', `${esc(short(to.name))}: из Character Chemistry — ${added} ${plural(added, 'фетиш', 'фетиша', 'фетишей')}${toLife ? `; в инстинкты Life — ${toLife}` : ''}`);
            return;
        }
        case 'ccm-common': {
            if (!lifeRules()) { toast('warning', 'Общие промпты уходят в Life → Правила сцены (там 🎲 шанс) — нужен Life 1.3.2+'); return; }
            let n = 0;
            for (const r of C.ccmCommonRules(ui.ccm)) { try { if (A.rules.add(r)) n++; } catch (e) { console.warn('[Будуар] правило', e); } }
            toast('success', `Life → Правила сцены: из Character Chemistry — ${n}${n ? ' (всегда, шанс как был)' : ' — всё это там уже есть'}`);
            return;
        }
        // языки любви, растапливает/ранит (крыло романтики), химия, машина
        case 'lang': cur().romance.lang[el.dataset.f] = clamp(num(el.dataset.v, 0), 0, 5); changed(); return;
        case 'line-add': { const k = el.dataset.k; const t = val(`[data-bd-new="${k}"]`, root); if (!t) return; cur().romance[k === 'melt' ? 'melts' : 'hurts'].push({ id: `l${Date.now().toString(36)}`, t }); changed(); return; }
        case 'line-del': { const k = el.dataset.k === 'melt' ? 'melts' : 'hurts'; const p = cur(); p.romance[k] = p.romance[k].filter(x => x.id !== id); changed(); return; }
        case 'chem-b': ui.chemB = el.dataset.v; render(); return;
        case 'm-vibe': { const v = el.dataset.v; ui.mach.vibes = ui.mach.vibes.includes(v) ? ui.mach.vibes.filter(x => x !== v) : [...ui.mach.vibes, v]; render(); return; }
        case 'm-n': ui.mach.n = num(el.dataset.v, 4); render(); return;
        case 'm-roll': await machine(); return;
        case 'm-take': { const c = ui.mach.cards[num(el.dataset.n, 0)]; if (!c) return; const p = cur(); c.k.state = el.dataset.v; C.mergeKinks(p, [c.k]); c.taken = el.dataset.v; changed(); return; }
        case 'm-drop': ui.mach.cards.splice(num(el.dataset.n, 0), 1); render(); return;
        // пульт
        case 'p-cycle': {
            const st = chat().scene;
            const key = el.dataset.key;
            const fo = arr(st.focus[key]);
            const of = arr(st.off[key]);
            if (fo.includes(id)) { st.focus[key] = fo.filter(x => x !== id); st.off[key] = [...of, id]; }
            else if (of.includes(id)) { st.off[key] = of.filter(x => x !== id); delete st.adj[id]; }
            else st.focus[key] = [...fo, id];
            saveChat(); changed(); A?.renderSoon?.();
            return;
        }
        case 'p-adj': { const st = chat().scene; st.adj[id] = clamp(num(st.adj[id], 0) + num(el.dataset.v, 0), -3, 3); saveChat(); changed(); return; }
        case 'p-first': { const st = chat().scene; st.first = st.first?.kid === id ? null : { key: el.dataset.key, kid: id }; saveChat(); changed(); toast('info', st.first ? 'Следующий ответ — впервые: бережно, с вопросами' : 'Снято'); return; }
        case 'p-cue': { const st = chat().scene; st.cue = st.cue.includes(id) ? st.cue.filter(x => x !== id) : [...st.cue, id]; saveChat(); changed(); return; }
        case 'p-reset': { const s = chat(); s.scene = {}; chat(); saveChat(); changed(); toast('info', 'Сцена сброшена: фокусы, «сегодня нет», впервые (вайбы ведёт Life)'); return; }
        case 'f-add': { const t = val('[data-bd-new="f-t"]', root); if (!t) return; d.fantasies.push({ id: `f${Date.now().toString(36)}`, t, who: [], where: val('[data-bd-new="f-w"]', root), done: false }); changed(); return; }
        case 'f-del': d.fantasies = d.fantasies.filter(f => f.id !== id); changed(); return;
        case 'f-done': { const f = d.fantasies.find(x => x.id === id); if (f) f.done = true; changed(); return; }
        // сторож
        case 'gd-open': { const i = num(el.dataset.mes, -1); if (ui.open.has(i)) ui.open.delete(i); else ui.open.add(i); paintAll(); return; }
        case 'gd-no': { const g = guardOf(num(el.dataset.mes, -1)); const x = g?.list?.[num(el.dataset.n, 0)]; if (x) { x.off = true; saveChat(); } paintAll(); return; }
        case 'gd-fix': await guardFix(num(el.dataset.mes, -1), num(el.dataset.n, 0)); return;
        default: if (act.startsWith('r-')) await RU.handle(act, el, root); return;
    }
}

/** Поиск на месте — без перерисовки (на айфоне клавиатура не прыгает). */
function filterNow(scope, q) {
    const words = norm(q).split(' ').filter(Boolean);
    const inSheet = scope === 'cat' || scope === 'rcat';
    const root = inSheet ? document.querySelector('#bd-app .bd-sheet-b') : document.querySelector('#bd-app .bd-body');
    if (!root) return;
    const sel = scope === 'kinks' || scope === 'rcards' ? '.bd-k[data-q]' : scope === 'lib' ? '.bd-libc[data-q]' : '[data-q]';
    let shown = 0;
    root.querySelectorAll(sel).forEach(x => { const hit = words.every(w => (x.dataset.q || '').includes(w)); x.hidden = !hit; if (hit) shown++; });
    if (inSheet) root.querySelectorAll('.bd-catg').forEach(g => { g.hidden = !g.querySelector('[data-q]:not([hidden])'); });
    const none = root.querySelector('.bd-q-none');
    if (none) none.hidden = !words.length || shown > 0;
}

export function onInput(ev) {
    const el = ev.target;
    if (DRAFT[el.dataset.bdNew]) { draftSet(el.dataset.bdNew, el.value); return; }
    if (el.dataset.bdQ) {
        const scope = el.dataset.bdQ;
        if (scope === 'kinks') {
            ui.q = el.value;
            // длинный список показан не весь — сначала показать весь, фокус вернуть в поиск
            if (ui.q && document.querySelector('#bd-app [data-bd="k-more"]')) {
                ui.kAll = true;
                const pos = el.selectionStart;
                render();
                const n = document.querySelector('#bd-app [data-bd-q="kinks"]');
                if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } }
            }
        }
        if (scope === 'lib') ui.libQ = el.value;
        if (scope === 'rcards') {
            ui.rq = el.value;
            if (ui.rq && document.querySelector('#bd-app [data-bd="r-more"]')) {
                ui.rAll = true;
                const pos = el.selectionStart;
                render();
                const n = document.querySelector('#bd-app [data-bd-q="rcards"]');
                if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } }
            }
        }
        filterNow(scope, el.value);
        return;
    }
    if (RU.onInput(el)) return;
    if (el.dataset.bdK && el.type === 'range') {
        const out = el.closest('.bd-sheet')?.querySelector(`[data-bd-out="${el.dataset.bdK}"]`);
        if (out) out.textContent = el.dataset.bdK === 'trust' ? (Number(el.value) ? `≥ ${el.value}` : 'нет') : `${el.value}%`;
    }
    if (el.dataset.bdCfg && el.type === 'range') {
        document.querySelectorAll(`[data-bd-out="cfg-${el.dataset.bdCfg}"]`).forEach(out => { out.textContent = `${el.value}${el.dataset.bdCfg.endsWith('Chance') ? '%' : ''}`; });
    }
}

export function onChange(ev) {
    const el = ev.target;
    const d = S.get();
    if (RU.onChange(el)) return;
    if (el.dataset.bdIn) {
        const p = cur();
        const path = el.dataset.bdIn.split('.');
        let o = p.base;
        for (const k of path.slice(0, -1)) o = o[k];
        o[path[path.length - 1]] = txt(el.value);
        changed(false);
        return;
    }
    if (el.dataset.bdRl) {
        const r = d.rules.find(x => x.id === ui.sheet?.id);
        if (!r) return;
        if (el.dataset.bdRl === 'on') { r.on = !!el.checked; changed(); } else ruleText(el.value);
        return;
    }
    if (el.dataset.bdK) {
        const { k } = kinkOfSheet();
        if (!k) return;
        const f = el.dataset.bdK;
        if (f === 'outside') k.outside = !!el.checked;
        else if (f === 'on') k.on = !!el.checked;
        else if (f === 'chance' || f === 'trust') k[f] = clamp(num(el.value, 0), 0, 100);
        else if (f === 'name') k.name = str(el.value) || k.name;
        else k[f] = txt(el.value);
        changed(false);
        renderSoon();
        return;
    }
    if (el.dataset.bdMode) {
        const f = el.dataset.bdMode;
        const m = ui.sheet?.kind === 'mode' && ui.sheet.id ? C.modeById(d, ui.sheet.id) : null;
        const t = m || ui.modeDraft;
        if (!t || f !== 'name') return;
        t.name = str(el.value, 40) || t.name;
        if (m) { changed(false); renderSoon(); }
        return;
    }
    if (el.dataset.bdMnote) {
        const p = cur();
        const mid = ui.sheet?.id;
        if (!p || !mid) return;
        const n = p.modeNotes[mid] || (p.modeNotes[mid] = { cond: '', note: '' });
        if (el.dataset.bdMnote !== 'note') return;
        n.note = txt(el.value);
        if (!n.cond && !n.note) delete p.modeNotes[mid];
        changed(false);
        renderSoon();
        return;
    }
    if (el.dataset.bdTagname) {
        const t = d.tags.find(x => x.id === el.dataset.bdTagname);
        const n = str(el.value, 40);
        if (!t) return;
        if (!n || d.tags.some(x => x !== t && norm(x.name) === norm(n))) { el.value = t.name; toast('info', 'Имя тега — непустое и своё'); return; }
        t.name = n;
        changed(false);
        renderSoon();
        return;
    }
    if (el.dataset.bdM === 'dice') { ui.mach.dice = !!el.checked; return; }
    if (el.dataset.bdCfg) {
        const s = cfg();
        const k = el.dataset.bdCfg;
        s[k] = el.type === 'checkbox' ? !!el.checked : el.type === 'range' ? num(el.value, s[k]) : str(el.value);
        saveCfg();
        try { A?.updatePrompt?.(); } catch { /* */ }
        if (k === 'guard') paintAll();
        if (k === 'modesOn' || k === 'rulesOn') renderSoon();
    }
}

// ───────────── модели ─────────────

async function describe() {
    const { p, k } = kinkOfSheet();
    if (!p || !k) return;
    const key = `d:${k.id}`;
    if (ui.busy.has(key)) return;
    ui.busy.add(key);
    repaintSheet();
    try {
        const about = await AI.aboutOf(A, p.name, { intim: true, max: 5000 });
        const j = await AI.askSmart(A, C.describeMessages({ who: p.name, k, about, partner: mateFor(p), era: eraLabel(p.key) }), cfg().tokens18, cfg(), { what: 'как у него', check: (x) => typeof x?.text === 'string' && x.text.trim().length > 10 }, '18');
        k.text = txt(j.text);
        for (const e of arr(j.ex)) if (txt(e) && !k.ex.includes(txt(e))) k.ex.push(txt(e));
        k.ex = k.ex.slice(-8);
        changed(false);
    } finally { ui.busy.delete(key); repaintSheet(); renderSoon(); }
}

async function collect() {
    if (ui.busy.has('collect')) return;
    const p = cur();
    ui.busy.add('collect');
    render();
    try {
        const about = await AI.aboutOf(A, p.name, { intim: true, max: 9000 });
        let traits = [];
        try { const t = A?.chatMeta?.()?.lust?.traits || {}; const k = Object.keys(t).find(n => same(n, p.name)); traits = arr(t[k]).filter(x => !x.off); } catch { /* */ }
        const mate = mateFor(p);
        const j = await AI.askSmart(A, C.collectMessages({ who: p.name, about, traits, p, partner: mate, era: eraLabel(p.key) }), Math.max(cfg().tokens18, 4500), cfg(), { what: 'профиль по карточке', check: (x) => x && (x.base || x.kinks) }, cfg().collectBy);
        noteMade(p);
        const n = C.applyCollected(p, j);
        toast(n ? 'success' : 'info', n ? `${esc(short(p.name))}: нового — ${n}. Проверь основу и фетиши.` : 'Нового в карточке и лоре не нашлось.');
        changed();
    } finally { ui.busy.delete('collect'); render(); }
}

/** Профиль теперь под настоящую пару; стоял не тот по ошибке прошлых версий — и ступени «с ним» отходят ей. */
function settleMate(p) {
    const w = wrongMate(p);
    if (!w) return;
    if (!p.forWho) M.moveSteps(p, w.from, w.to);
    p.forWho = w.to;
}
/** 0.6.1: строки, собранные не под того, — под настоящую пару, одним запросом; остальное не трогаю, вернуть — кнопкой. */
async function retarget() {
    const p = cur();
    const w = wrongMate(p);
    if (!w || ui.busy.has('retarget')) return;
    ui.busy.add('retarget');
    render();
    try {
        const slots = M.textSlots(p);
        let list = [];
        if (slots.length) {
            const about = await AI.aboutOf(A, p.name, { intim: true, max: 7000 });
            const j = await AI.askSmart(A, M.retargetMessages({ who: p.name, from: w.from, to: w.to, slots, about, era: eraLabel(p.key) }), Math.max(cfg().tokens18, 4500), cfg(), { what: 'переписать под пару', check: (x) => Array.isArray(x?.lines) }, cfg().collectBy);
            if (S.get().profiles[p.key] !== p) return;   // пока модель писала, профиль заменили — чужое не трогаю
            list = M.applyRetarget(slots, j);
        }
        settleMate(p);
        const n = list.length;
        ui.mateBack = n ? { key: p.key, from: w.from, to: w.to, n, list } : null;
        toast(n ? 'success' : 'info', n ? `${esc(short(p.name))}: под ${esc(short(w.to))} переписано — ${n}` : `Строк под «${esc(short(w.from))}» не нашлось — всё и так верно`);
        changed();
    } finally { ui.busy.delete('retarget'); render(); }
}

async function machine() {
    const m = ui.mach;
    if (m.busy) return;
    const p = cur();
    const pn = mateFor(p);
    m.busy = true;
    render();
    try {
        if (!AI.has18(cfg())) throw new Error('Фетиш-машина крутится на Гроке: выбери его профиль в ⚙');
        const about = await AI.aboutOf(A, p.name, { intim: true, max: 7000 });
        const j = await AI.askJson18(C.machineMessages({ who: p.name, about, p, partner: pn, pp: pn ? prof(pn, false) : null, vibes: m.vibes, n: m.n, era: eraLabel(p.key), rules: S.get().rules }), cfg().tokens18, cfg(), { what: 'фетиш-машина', check: (x) => Array.isArray(x?.cards) && x.cards.length });
        const cards = C.parseMachine(j, { dice: m.dice }).filter(c => !p.kinks.some(k => norm(k.name) === norm(c.k.name)));
        m.cards = [...cards, ...m.cards].slice(0, 18);
        if (!cards.length) toast('info', 'Машина повторилась — крутани ещё');
    } finally { m.busy = false; render(); }
}

async function guardFix(i, n) {
    const g = guardOf(i);
    const x = g?.list?.[n];
    if (!x || !A?.fix?.quote) { toast('warning', 'Переписать кусок может только Life 1.2+ — обнови Life'); return; }
    const key = `g:${i}:${n}`;
    if (ui.busy.has(key)) return;
    ui.busy.add(key);
    paintAll();
    try {
        const p = Object.values(S.get().profiles).find(y => same(y.name, x.who));
        if (x.kind === 'rule') {
            const un = short(userName());
            await A.fix.quote(i, x.q, `Здесь пропущено обязательное правило их секса: «${x.t || x.lim}». Перепиши абзац так, чтобы оно было выполнено, — делом, взглядом или короткой репликой, в характере, не лекцией и не остановкой сцены. За ${un} слов и решений не придумывай. Остальное сохрани — события, темп, чувства, реплики, разметку.`, x.who || undefined);
        } else if (x.kind === 'rom') {
            const rs = p ? R.RSTYLES.find(z => z.id === p.romance.base.style) : null;
            const lim = p?.romance.base.hard.find(h => h.id === x.hid);
            const d0 = lim ? (rlimitById(lim.k)?.d || lim.t) : '';
            await A.fix.quote(i, x.q, `Здесь нарушено «никогда» в том, как ${short(x.who)} с ней обращается: «${x.lim}»${d0 ? ` — ${d0}` : ''}. Перепиши абзац без этого: то же чувство — по-другому, в его характере${rs?.d ? ` (${rs.d})` : ''}; сохрани остальное — события, реплики по смыслу, разметку.`, x.who);
        } else {
            const st = p ? styleById(p.base.style) : null;
            await A.fix.quote(i, x.q, `Здесь нарушена граница «${x.lim}» — этого в их постели не бывает. Перепиши абзац без этого: замени на допустимое${st?.d ? ` (${st.d})` : ''}, сохрани остальное — темп, чувства, реплики, разметку.`, x.who);
        }
        x.done = true;
        saveChat();
        toast('success', 'Переписано');
    } catch (e) {
        toast('warning', esc(String(e?.message || e)));
    } finally { ui.busy.delete(key); paintAll(); }
}

// 0.4 — крылу романтики (rui.js) — помощники и состояние панели
RU.init({
    ui, api: () => A, cfg, ctx, S, AI, C,
    chip, sec, field2, dots, helpBtn, avatar, avatarOf, eraLabel, tagById, tagPill, tagChip,
    cur: () => curP(), prof, cast, same, canon, userName, keyOf, mateOf, mateFor, pairable, chemWith, mateChip, mateFix, noteMade, scenePeople, chat, saveChat,
    open, openSheet, closeSheet, sheetSet, repaintSheet, render, renderSoon, toast,
    changed: (repaint = true) => changed(repaint), val: (sel, root = document) => val(sel, root),
});
