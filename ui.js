// ✦ Будуар — интерфейс: панель на весь экран (🔥 Страсть · 💗 Нежность · ⚖ Химия · 🎰 Машина · 🎛 Пульт · 🌐 Общее · 📚 · ⚙),
// листы-редакторы, пульт сцены (он же — в Пульте близости Life), сторож и «что ушло» под постом, плавающая 🌹.
// Все тапы — data-bd, один слушатель на документе: так кнопки работают и в своей панели, и внутри листов Life.

import * as C from './core.js';
import * as S from './store.js';
import * as AI from './ai.js';
import { str, txt, arr, num, clamp, esc, norm, short, plural, similar } from './kit.js';
import { KINKS, CATS, LIMITS, STYLES, PRESETS, PHASES, TONES, STATES, ROLES, WITH, LANGS, WHERE, GESTURES, MODE_ICOS, TAG_COLORS, catKink, limitById, styleById, catName, toneName, phaseName } from './catalog.js';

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

const ui = { tab: 'passion', who: '', key: '', line: null, filter: 'all', q: '', tagF: '', kAll: false, cf: 'all', libQ: '', libTag: '', profOpen: false, modeDraft: null, ccm: null, mach: { vibes: ['canon'], n: 4, dice: true, busy: false, cards: [] }, chemB: '', open: new Set(), busy: new Set() };

// ───────────── подсказки ❓ ─────────────

const HELP = {
    base: ['Основа', 'Стабильный минимум: держится всегда, пока идёт интим. Стиль — как он по умолчанию. «Никогда» уходит модели в самый конец промпта и сверяется сторожем под постом. «Только если» снимается только её прямой просьбой в посте.'],
    kinks: ['Фетиши', 'У каждого: да / может / фантазия / нет; сила — насколько заметно в ответе (это не шанс!); частота — кубик перед ответом; когда — фазы Life и режимы. ⏸ — пауза: лежит в профиле, но кубик его не трогает. Сколько уходит за ответ — лимит в «Профиле» или общий в ⚙.'],
    modes: ['Режимы', 'Состояние каждого вне постели: флирт, искра или свой. Меняет его Летописец Life — тем же запросом, что сторож, без меток в тексте поста. Или ты — в пульте: тогда режим держится, пока не вернёшь «Авто». К режиму можно привязать фетиши и написать «как это у него». Свайп и удаление поста откатывают смену режима. Секс, прелюдию и «после» ведёт Life — это не режимы.'],
    common: ['Общее', 'Заметки для всей сцены, не чьи-то: у каждой свой кубик, сила и когда (фазы и режимы; пусто — всегда). За ответ уходит не больше лимита — честно поровну, сила на выбор не влияет.'],
    pult: ['Пульт сцены', 'Режим: 🤖 Авто — меняет Летописец; тап по режиму — держится 🔒, пока не вернёшь Авто. 🔕 — в этом чате ему не слать ничего, кроме границ. Фетиш: тап — 🔥 в фокус (без броска), ещё тап — 🚫 сегодня нет, ещё — как обычно; ± — сила на эту сцену.'],
    lib: ['Все профили', 'Все люди и эпохи из файла Будуара, не только из этого чата. Тап — открыть и править; ⋯ — в этот чат, файл, аватар, удалить. Копия всего — файлом внизу.'],
    tags: ['Теги', 'Свои метки цветом — на профили и фетиши. Тап по тегу в списке — фильтр. 🏷 — переименовать, перекрасить, убрать.'],
    limit: ['Фетишей за ответ', 'Сколько его фетишей уходит в один ответ. «Общий» — из ⚙. 0 — кубик молчит, идёт только то, что ты взвела в пульте (фокус, «впервые»). Границы уходят всегда.'],
};
const helpBtn = (k) => (HELP[k] ? `<button class="bd-help" data-bd="help" data-v="${k}" aria-label="Подсказка">?</button>` : '');

// ───────────── люди, ключи, профили ─────────────

export const canon = (n) => { try { return A?.canonName?.(n) || str(n); } catch { return str(n); } };
export const same = (a, b) => { try { return A?.sameName ? A.sameName(a, b) : norm(a) === norm(b); } catch { return norm(a) === norm(b); } };
export const userName = () => canon(ctx().name1 || '');
function baseCast() {
    const out = [];
    const add = (n) => { n = canon(n); if (n && !out.some(x => same(x, n))) out.push(n); };
    add(ctx().name1);
    try { (A?.groupMembers?.() || []).forEach(add); } catch { /* */ }
    try { const c = ctx(); if (!c.groupId && c.characters?.[c.characterId]?.name) add(c.characters[c.characterId].name); } catch { /* */ }
    return out;
}
/** Кто в этом чате: персона, группа или карточка — и прикреплённые к чату из «📚 Все профили». */
export function cast() {
    const out = baseCast();
    try { for (const x of arr(chat().extra)) if (x?.name && !out.some(n => same(n, x.name))) out.push(x.name); } catch { /* */ }
    return out;
}
export function keyOf(who) {
    try { const x = arr(chat().extra).find(e => same(e.name, who)); if (x?.key) return x.key; } catch { /* */ }
    try { const k = A?.lore?.key?.(who); if (str(k)) return str(k); } catch { /* */ }
    return canon(who);
}
export function prof(who, make = true) {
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

// ───────────── режимы и теги — имена для всех ─────────────

export const modeName = (id) => (id === 'none' || !id ? 'ничего' : C.modeById(S.get(), id)?.name || id);
export const modeIco = (id) => (id === 'none' || !id ? '◦' : C.modeById(S.get(), id)?.ico || '✦');
const tagById = (id) => S.get().tags.find(t => t.id === id) || null;
const tagPill = (t) => `<span class="bd-tagp" style="--c:${esc(t.color)}">${esc(t.name)}</span>`;
const tagChip = (t, on, act, attrs) => `<button class="bd-chip sm bd-tagc${on ? ' on' : ''}" style="--c:${esc(t.color)}" data-bd="${act}" ${attrs}>${esc(t.name)}</button>`;
/** Для трекера Life: у кого какой режим. */
export function modesLabel() {
    if (cfg().modesOn === false || !S.isReady()) return '';
    const st = chat();
    const out = [];
    for (const n of scenePeople(false)) {
        if (same(n, userName())) continue;
        const m = C.modeState(st, keyOf(n));
        if (m.id !== 'none') out.push(`${modeIco(m.id)} ${short(n)}`);
    }
    return out.join(' · ');
}
/** Поставить режим руками (id 'auto' — вернуть Летописцу, 'none' — ничего). */
export function setMode(who, id) {
    const st = chat();
    if (!st.mode || typeof st.mode !== 'object') st.mode = {};
    const key = keyOf(who);
    const cur = C.modeState(st, key);
    if (id === 'auto') st.mode[key] = { ...cur, auto: true };
    else if (id === 'none' || C.modeById(S.get(), id)) st.mode[key] = { id, auto: false, mes: null };
    else return false;
    saveChat();
    try { A?.updatePrompt?.(); A?.renderSoon?.(); } catch { /* */ }
    renderSoon();
    fabSync();
    return true;
}

// ───────────── состояние чата: сцена, режимы, журнал, сторож ─────────────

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
            if (b && typeof b === 'object' && num(b.at, 0) > num(s.at, 0) + 1000) Object.assign(s, { scene: b.scene, mode: b.mode, extra: b.extra, mute: b.mute, at: b.at });
        } catch { /* */ }
    }
    if (!s.scene || typeof s.scene !== 'object') s.scene = {};
    const sc = s.scene;
    for (const x of ['focus', 'off', 'adj']) if (!sc[x] || typeof sc[x] !== 'object') sc[x] = {};
    for (const x of ['cue', 'lift', 'cueG']) if (!Array.isArray(sc[x])) sc[x] = [];
    for (const x of ['guard', 'mode', 'log', 'ind']) if (!s[x] || typeof s[x] !== 'object' || Array.isArray(s[x])) s[x] = {};
    for (const x of ['extra', 'mute']) if (!Array.isArray(s[x])) s[x] = [];
    // сторож 0.1 лежал по номеру поста без свайпа — теперь по свайпу
    for (const [i, g] of Object.entries(s.guard)) if (g && Array.isArray(g.list)) s.guard[i] = { [c.chat?.[i]?.swipe_id ?? 0]: g };
    return s;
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
            all[k] = { scene: s.scene, mode: s.mode, extra: s.extra, mute: s.mute, at: s.at || Date.now() };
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

export async function open(tab = '', who = '') {
    if (!A) { toast('warning', 'Будуар живёт рядом с Life, а Life не найден (нужен мост LifeBridge)'); return; }
    if (!A.hasChat?.()) { toast('info', 'Сначала открой чат'); return; }
    await S.load(cfg().file);
    if (tab) ui.tab = tab;
    const people = cast();
    if (who) { ui.who = canon(who); ui.key = ''; }
    if (!ui.who || !people.some(n => same(n, ui.who))) ui.who = people.find(n => !same(n, userName())) || people[0] || '';
    if (ui.key && !S.get().profiles[ui.key]) ui.key = '';
    const dlg = host();
    if (dlg.open) closeSheet();   // открыли снаружи (плитка Life, 🌹, из поста) — старый лист не висит поверх
    render();
    if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
    const app = dlg.querySelector('#bd-app');
    app.classList.remove('on');
    requestAnimationFrame(() => requestAnimationFrame(() => app.classList.add('on')));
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

const TABS = [['passion', '🔥', 'Страсть'], ['tender', '💗', 'Нежность'], ['chem', '⚖', 'Химия'], ['machine', '🎰', 'Машина'], ['pult', '🎛', 'Пульт'], ['common', '🌐', 'Общее'], ['lib', '📚', ''], ['cfg', '⚙', '']];
/** Чей профиль сейчас открыт: из этого чата (ui.who) или из «📚 Все профили» (ui.key). */
function curP() { const d = S.get(); return ui.key && d.profiles[ui.key] ? d.profiles[ui.key] : (ui.who ? prof(ui.who) : null); }

export function render() {
    const app = document.querySelector('#bd-app');
    if (!app) return;
    const p = curP();
    const era = p ? eraLabel(p.key) : '';
    app.querySelector('.bd-top').innerHTML = `<span class="bd-logo">🌹</span><b>Будуар</b>${era ? `<small class="bd-era">🕰 ${esc(era)}</small>` : ''}<span class="bd-sp"></span><button class="bd-x" data-bd="close" aria-label="Закрыть">✕</button>`;
    const people = cast();
    const hidePeople = ['pult', 'cfg', 'common', 'lib'].includes(ui.tab);
    const lib = ui.key && p && !people.some(n => keyOf(n) === p.key) ? `<button class="bd-person on" data-bd="lib-back">${avatarOf(p)}<span>📚 ${esc(short(p.name))}</span></button>` : '';
    app.querySelector('.bd-people').innerHTML = hidePeople ? '' : lib + people.map(n => `<button class="bd-person${!lib && same(n, ui.who) ? ' on' : ''}" data-bd="who" data-v="${esc(n)}">${avatar(n)}<span>${esc(short(n))}${same(n, userName()) ? ' · ты' : ''}${arr(chat().mute).includes(keyOf(n)) ? ' 🔕' : ''}</span></button>`).join('');
    app.querySelector('.bd-tabs').innerHTML = TABS.map(([id, ic, l]) => `<button class="bd-tab${ui.tab === id ? ' on' : ''}" data-bd="tab" data-v="${id}">${ic}${l ? ` ${l}` : ''}</button>`).join('');
    const body = app.querySelector('.bd-body');
    const keep = body.scrollTop;
    let html = '';
    try {
        if (ui.tab === 'passion') html = p ? viewPassion(p) : empty();
        else if (ui.tab === 'tender') html = p ? viewTender(p) : empty();
        else if (ui.tab === 'chem') html = p ? viewChem(p) : empty();
        else if (ui.tab === 'machine') html = p ? viewMachine(p) : empty();
        else if (ui.tab === 'pult') html = pultHtml(false);
        else if (ui.tab === 'common') html = viewCommon();
        else if (ui.tab === 'lib') html = viewLib();
        else html = viewCfg();
    } catch (e) { console.warn('[Будуар] вид', e); html = `<div class="bd-empty">Что-то сломалось: ${esc(e?.message || e)}</div>`; }
    body.innerHTML = html;
    body.scrollTop = keep;
}
const empty = () => '<div class="bd-empty">В этом чате пока никого — открой чат с персонажем или группой.</div>';
const sec = (t, sub = '', help = '') => `<div class="bd-sec"><b>${t}${help ? ` ${helpBtn(help)}` : ''}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
const chip = (on, act, attrs, label, cls = '') => `<button class="bd-chip${on ? ' on' : ''}${cls ? ` ${cls}` : ''}" data-bd="${act}" ${attrs}>${label}</button>`;
const field = (path, v, label, ph) => `<label class="bd-f"><span>${esc(label)}</span><input class="bd-in" data-bd-in="${path}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
const dots = (n, max = 5) => `<span class="bd-dots">${'●'.repeat(n)}<i>${'●'.repeat(max - n)}</i></span>`;
const stLabel = (s) => (STATES.find(x => x[0] === s) || STATES[0]);

// ───────────── 🔥 Страсть: профиль, основа, режимы, фетиши, желания ─────────────

function partnerFor(who) {
    const people = cast();
    if (same(who, userName())) return people.find(n => !same(n, who)) || '';
    return people.find(n => same(n, userName())) || people.find(n => !same(n, who)) || '';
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
        <div class="bd-prof-h">${avatarOf(p, 'md')}<div><b>${esc(p.name)}</b><small>${eraLabel(p.key) ? `🕰 ${esc(eraLabel(p.key))} · ` : ''}✅ ${n('yes')} · 🤔 ${n('maybe')} · ✨ ${n('fantasy')} · ⛔ ${p.base.hard.length}${p.max !== null ? ` · за ответ: ${p.max}` : ''}${muted ? ' · 🔕 молчит в этом чате' : ''}</small>
            ${p.tags.length ? `<span class="bd-row wrap">${p.tags.map(tagById).filter(Boolean).map(tagPill).join('')}</span>` : ''}</div>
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
            ${here && !isUser ? `<button class="bd-btn ghost" data-bd="p-mute" data-key="${esc(p.key)}">${muted ? '🔔 Снова слать' : '🔕 Молчать в этом чате'}</button>` : ''}
        </div>` : ''}
    </div>`;
}

function modesCard(p) {
    if (cfg().modesOn === false) return '';
    const d = S.get();
    const isUser = same(p.name, userName());
    const st = C.modeState(chat(), p.key);
    return `<div class="bd-card">
        ${sec('🎭 Режимы', 'вне постели: флирт, искра, свои — как это у него и что к месту', 'modes')}
        <div class="bd-hint">${isUser ? 'За тебя режим не ведётся — за тебя пишешь ты. Но «как это у тебя» модель всё равно знает, если ты в режиме по пульту.' : `Сейчас в этом чате: ${esc(modeIco(st.id))} ${esc(modeName(st.id))} · ${st.auto ? 'меняет Летописец' : 'держится 🔒 — так задала ты'}`}</div>
        <div class="bd-modes-list">${d.modes.map(m => {
            const nt = p.modeNotes[m.id];
            const cnt = p.kinks.filter(k => k.modes.includes(m.id)).length;
            return `<button class="bd-mode-row" data-bd="mode-open" data-v="${m.id}"><span class="bd-mode-ico">${esc(m.ico)}</span><span class="bd-mode-t"><b>${esc(m.name)}${m.auto ? '' : ' <i>руками</i>'}</b><small>${nt?.note ? `у него: ${esc(str(nt.note, 110))}` : esc(str(nt?.cond || m.cond, 110))}</small></span>${cnt ? `<i class="bd-mode-n">${cnt} 🔗</i>` : ''}</button>`;
        }).join('')}</div>
        <div class="bd-actions"><button class="bd-btn" data-bd="mode-new">＋ Свой режим</button></div>
    </div>`;
}

function viewPassion(p) {
    const b = p.base;
    const pn = partnerFor(p.name);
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
    const others = Object.keys(d.profiles).filter(k => k !== p.key && norm(k.split('@')[0]) === norm(p.key.split('@')[0]));
    const paused = p.kinks.filter(k => k.on === false).length;
    return `
    ${profileCard(p)}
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
        <label class="bd-l">Тело — всегда</label>
        <textarea class="bd-in" rows="2" data-bd-in="bodyNote" placeholder="что учитывать всегда: старая травма плеча, железная рука слева…">${esc(b.bodyNote)}</textarea>
        <div class="bd-auto"><b>Тело сегодня</b> <small>само из Life${cfg().body ? '' : ' — выключено в ⚙'}</small><div>${today.lines.length ? today.lines.map(esc).join('<br>') : '<span class="bd-hint">ничего особенного</span>'}</div></div>
        <div class="bd-auto"><b>Триггеры → границы</b> <small>из Life${cfg().trig ? '' : ' — выключено в ⚙'}</small><div>${trigs.length ? trigs.map(t => `не задевать: ${esc(t)}`).join('<br>') : '<span class="bd-hint">нет</span>'}</div></div>
        <label class="bd-l">Слова в постели</label>
        ${field('words.call', b.words.call, `зовёт ${short(pn) || 'её'}`, '«куколка», по имени…')}
        ${field('words.never', b.words.never, 'никогда не скажет', '«детка», грубое слово…')}
        ${field('words.lang', b.words.lang, 'язык', 'по-русски шёпотом, бруклинский сленг…')}
        <label class="bd-l">Желание <small>сейчас: ${['', 'почти нет', 'слабое', 'обычное', 'сильное', 'очень сильное'][lib.lvl]}${lib.why.length ? ` — ${esc(lib.why.join(', '))}` : ''}</small></label>
        <div class="bd-row">${[1, 2, 3, 4, 5].map(n => chip(b.libido.lvl === n, 'libido', `data-v="${n}"`, String(n))).join('')}</div>
        ${field('libido.note', b.libido.note, 'желание', 'что питает или глушит')}
        ${field('after', b.after, 'после', 'обнять, вода, молчать…')}
        ${field('cold', b.cold, 'гасит', 'что гасит желание')}
        ${field('exp', b.exp, 'опыт', 'что было до этой истории')}
    </div>

    ${modesCard(p)}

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
    // пустая новая общая заметка — не оставлять
    if (ui.sheet?.kind === 'common') { const d = S.get(); const c = d.common.find(x => x.id === ui.sheet.id); if (c && !c.text && ui.sheet.fresh) { d.common = d.common.filter(x => x !== c); S.save(); } }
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
    else if (s?.kind === 'common') commonSheet(s.id, true);
    else if (s?.kind === 'tags') tagsSheet(true);
    else if (s?.kind === 'ava') avaSheet(true);
    else if (s?.kind === 'ccm') ccmSheet(ui.ccm, true);
    else if (s?.kind === 'prof') profSheet(s.key, true);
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
    const others = cast().filter(n => !same(n, p.name));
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
        <label class="bd-l">Когда — фазы <small>пусто — по каталогу${k.modes.length ? '; пусто и есть режимы — только в режимах' : ''}</small></label>
        <div class="bd-row wrap">${PHASES.map(([v, l]) => chip(k.phases.includes(v), 'k-tog', `data-f="phases" data-v="${v}"`, l)).join('')}</div>
        ${cfg().modesOn !== false ? `<label class="bd-l">Режимы вне постели <small>к месту, когда у ${esc(nm)} этот режим</small></label>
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
    try { traits = Object.entries(A?.chatMeta?.()?.lust?.traits || {}); } catch { traits = []; }
    openSheet('↪ Перенести', `
        <label class="bd-l">Из Fetish Manager</label>
        ${list.length ? list.map((x, n) => `<div class="bd-move"><div><b>${esc(label(x.src))}</b><small>${x.kinks.map(k => esc(k.name)).join(', ')}</small></div>
            <select class="bd-in" data-bd-new="fm-${n}">${people.map(pn => `<option value="${esc(pn)}"${same(pn, ui.who) ? ' selected' : ''}>${esc(short(pn))}</option>`).join('')}</select>
            <button class="bd-btn" data-bd="fm-take" data-n="${n}">Взять</button></div>`).join('') : '<div class="bd-hint">В этом браузере данных Fetish Manager нет (и копии в Life тоже).</div>'}
        <label class="bd-l">Из Character Chemistry</label>
        <div class="bd-move"><div><b>⚗ Character Chemistry</b><small>файл экспорта (библиотека или профиль) или настройки из этой таверны</small></div><button class="bd-btn" data-bd="ccm-open">Открыть</button></div>
        <label class="bd-l">Из Life «В постели» (этот чат)</label>
        ${traits.length ? traits.map(([n, l]) => `<div class="bd-move"><div><b>${esc(short(n))}</b><small>${arr(l).filter(x => !x.off).map(x => esc(x.t)).join(' · ')}</small></div><button class="bd-btn" data-bd="life-take" data-v="${esc(n)}">Взять</button></div>`).join('') : '<div class="bd-hint">В этом чате Life ничего не записал.</div>'}
        <div class="bd-hint">После переноса Life перестаёт слать свою строку «Вкусы в постели» — шлёт Будуар, подробнее. Старый Fetish Manager убери из расширений (команда — в чате с Claude), иначе он кинет свой кубик поверх.</div>`);
}

function eraSheet() {
    const p = curP();
    const base = norm(p.key.split('@')[0]);
    const list = Object.values(S.get().profiles).filter(x => x.key !== p.key && norm(x.key.split('@')[0]) === base);
    openSheet('🕰 Из другой эпохи', `<div class="bd-hint">Копия целиком: основа, фетиши, нежность, режимы. Ступени с людьми не копируются — в другой эпохе у них всё заново.</div>
        ${list.map(x => `<button class="bd-lim" data-bd="copy-from" data-v="${esc(x.key)}"><b>${esc(eraLabel(x.key) || 'основная ролка')}</b><small>${x.kinks.length} фетишей · ${x.base.hard.length} границ</small></button>`).join('')}`);
}
// ───────────── 🎛 Пульт сцены ─────────────

/** Кто сейчас в сцене (для пульта и заметки). */
export function scenePeople(hot = false) {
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
            const chars = list.filter(n => !same(n, user));
            let last = '';
            try { const ch = ctx().chat || []; for (let i = ch.length - 1; i >= 0 && !last; i--) if (!ch[i]?.is_user && !ch[i]?.is_system && ch[i]?.name) last = canon(ch[i].name); } catch { /* */ }
            const him = chars.find(n => same(n, last)) || chars[0];
            list = [user, him].filter(Boolean);
        }
    }
    return list.filter((n, i) => list.findIndex(x => same(x, n)) === i);
}

function moodSnap() { try { return A?.senses?.mood?.() || {}; } catch { return {}; } }
function heatSnap() { try { const h = A?.chatMeta?.()?.heat?.cur; return h ? { live: true, phase: h.phase || 'act' } : null; } catch { return null; } }

/** Сколько его фетишей годится прямо сейчас (без кубика) и лимит за ответ. */
function availNow(n, p, ph, mood, st) {
    const pn = partnerFor(n);
    const md = C.modeState(chat(), p.key);
    const phase = ph !== 'out' ? ph : (cfg().modesOn !== false && md.id !== 'none' && !same(n, userName()) ? 'mode' : 'out');
    let trust = null;
    try { const r = pn ? A?.senses?.rel?.(n, pn) : null; trust = Number.isFinite(r?.trust) ? r.trust : null; } catch { /* */ }
    const cx = { phase, mode: md.id, tone: mood.tone || '', partner: pn ? { name: pn, p: prof(pn, false) } : null, trust, scene: { focus: arr(st.focus[p.key]), off: arr(st.off[p.key]), adj: st.adj || {}, first: st.first?.key === p.key ? st.first : null } };
    return { n: p.kinks.filter(k => C.eligible(p, k, cx).ok).length, lim: C.limitOf(p, cfg()), phase };
}

/** Режим человека: 🤖 Авто (меняет Летописец) · ◦ ничего · флирт · искра · свои — тап держит 🔒. */
function modeRow(n, p) {
    if (cfg().modesOn === false || same(n, userName())) return '';
    const key = p?.key || keyOf(n);
    const st = C.modeState(chat(), key);
    const k = `data-key="${esc(key)}"`;
    return `<div class="bd-row wrap bd-modes">${chip(st.auto, 'm-set', `${k} data-v="auto"`, `🤖 Авто${st.auto ? ` · ${esc(modeIco(st.id))}` : ''}`, 'sm')}${chip(!st.auto && st.id === 'none', 'm-set', `${k} data-v="none"`, '◦ ничего', 'sm')}${S.get().modes.map(m => chip(st.id === m.id, 'm-set', `${k} data-v="${m.id}"`, `${esc(m.ico)} ${esc(m.name)}${st.id === m.id && !st.auto ? ' 🔒' : ''}`, `sm${st.id === m.id && st.auto ? ' soft' : ''}`)).join('')}</div>`;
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
    for (const x of arr(r?.picks)) rows.push(`<div>🎲 <b>${esc(short(x.who))}</b> — ${esc(x.name)} <small>${x.focus ? 'взвела в пульте' : x.first ? 'впервые' : x.hint ? `намёк вне постели, кубик ${x.roll}` : `кубик ${x.roll} из ${x.ch}`}${x.mode ? ` · ${esc(modeIco(x.mode))}` : ''}</small></div>`);
    for (const [key, id] of Object.entries(r?.modes || {})) rows.push(`<div>${esc(modeIco(id))} <b>${esc(short(S.get().profiles[key]?.name || key))}</b> — режим «${esc(modeName(id))}» <small>модель знала</small></div>`);
    for (const c of arr(r?.common)) rows.push(`<div>🌐 ${esc(c.name)} <small>кубик ${c.roll} из ${c.ch}</small></div>`);
    for (const e of arr(L?.on ? L.list : [])) {
        if (e.t === 'mode') rows.push(`<div>↪ <b>${esc(short(e.who))}</b>: ${esc(modeName(e.from))} → ${esc(modeName(e.to))} <small>Летописец, по посту</small></div>`);
        else if (e.t === 'seen' && e.from !== e.to) rows.push(`<div>💞 ${e.to === 'once' ? 'впервые' : 'теперь их обычное'}: ${esc(e.name)} <small>${esc(short(e.who))}</small></div>`);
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
    const capped = mood.tone ? C.capTone(mood.tone, { manual: !!mood.toneManual, people: people.map(n => ({ p: prof(n, false) })), scene: st, settings: cfg() }) : '';
    out.push(`<div class="bd-pult-h"><span>${hot ? `🔥 ${esc(phaseName(ph))}` : mood.bondOn ? '💗 близость' : '◦ вне постели'}</span>${mood.tone ? `<span>оттенок: ${esc(toneName(mood.tone))}${capped && capped !== mood.tone ? ` → <b>${esc(toneName(capped))}</b> (колпак основы)` : ''}</span>` : ''}${!compact ? `${helpBtn('pult')}<button class="bd-chip ghost sm" data-bd="p-reset">сбросить сцену</button>` : ''}</div>`);
    for (const n of people) {
        const p = prof(n, false);
        const isUser = same(n, userName());
        const key = p?.key || keyOf(n);
        const muted = mute.includes(key);
        const pn = partnerFor(n);
        const kk = p ? p.kinks.filter(k => (k.state === 'yes' || k.state === 'maybe') && k.on !== false) : [];
        const firsts = p ? p.kinks.filter(k => k.state !== 'no' && k.on !== false && pn && C.withStatus(k, pn) === 'never') : [];
        const mr = hot ? '' : modeRow(n, p);
        if (!kk.length && !firsts.length && !mr) continue;
        const fo = p ? arr(st.focus[p.key]) : [];
        const of = p ? arr(st.off[p.key]) : [];
        const av = p && !compact ? availNow(n, p, ph, mood, st) : null;
        out.push(`<div class="bd-pult-p${muted ? ' muted' : ''}"><div class="bd-pult-n">${avatar(n, 'xs')}<b>${esc(short(n))}</b>${!isUser ? chip(muted, 'p-mute', `data-key="${esc(key)}"`, muted ? '🔕 молчит' : '🔔', 'sm ghost') : ''}<small>${muted ? 'в этом чате ему уходят только границы' : av ? `доступно сейчас: ${av.n} · за ответ до ${av.lim}` : 'тап: 🔥 в фокус → 🚫 сегодня нет → как обычно'}</small></div>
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
    if (!compact && cfg().modesOn !== false) out.push(`<div class="bd-pult-f"><b>🎭 Режимы</b><small>тап — когда включается, «как у него», фетиши к режиму</small><div class="bd-row wrap">${S.get().modes.map(m => chip(false, 'mode-open', `data-v="${m.id}"`, `${esc(m.ico)} ${esc(m.name)}`, 'sm')).join('')}${chip(false, 'mode-new', '', '＋ свой', 'sm add')}</div></div>`);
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

/** Для трекера «💗 Близость» Life: жесты тех, кто в сцене, — тап: к месту в следующий ответ. */
export function bondHtml() {
    if (!A?.hasChat?.() || !S.isReady()) return '';
    const st = chat().scene;
    const rows = [];
    for (const n of scenePeople(false)) {
        const p = prof(n, false);
        if (!p?.romance.gestures.length) continue;
        rows.push(`<div class="bd-pult-p"><div class="bd-pult-n">${avatar(n, 'xs')}<b>${esc(short(n))}</b><small>его жесты — тап: к месту в следующий ответ</small></div><div class="bd-row wrap">${p.romance.gestures.map(g => chip(st.cueG.includes(g.id), 'g-cue', `data-id="${g.id}"`, esc(g.t), 'sm')).join('')}</div></div>`);
    }
    return rows.length ? `<div class="bd-pult compact"><div class="bd-pult-h"><span>🌹 Будуар — нежность</span></div>${rows.join('')}</div>` : '';
}

// ───────────── 💗 Нежность ─────────────

function viewTender(p) {
    const r = p.romance;
    return `
    <div class="bd-card">
        ${sec('Языки любви', 'как он показывает любовь — 0…5')}
        ${LANGS.map(([k, l]) => `<div class="bd-lang"><span>${esc(l)}</span><div class="bd-row">${[0, 1, 2, 3, 4, 5].map(n => chip(r.lang[k] === n, 'lang', `data-f="${k}" data-v="${n}"`, String(n), 'sm')).join('')}</div></div>`).join('')}
    </div>
    <div class="bd-card">
        ${sec('Свои жесты', 'всплывают кубиком: в сценах близости — чаще, в обычных — мелочью')}
        ${r.gestures.map(g => `<div class="bd-g"><div><b>${esc(g.t)}</b><small>${esc((WHERE.find(w => w[0] === g.where) || ['', ''])[1])} · 🎲 ${g.chance}% · ${dots(g.power)}</small></div><button data-bd="g-chance" data-id="${g.id}" title="чаще">＋</button><button data-bd="g-del" data-id="${g.id}">✕</button></div>`).join('') || '<div class="bd-hint">Пока нет.</div>'}
        <div class="bd-add2"><input class="bd-in" data-bd-new="g" placeholder="его жест"><select class="bd-in" data-bd-new="g-where">${WHERE.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select><button class="bd-btn" data-bd="g-add">＋</button></div>
        <details class="bd-more"><summary>Заготовки</summary><div class="bd-row wrap">${GESTURES.map(([t, w]) => chip(r.gestures.some(g => norm(g.t) === norm(t)), 'g-pick', `data-v="${esc(t)}" data-w="${w}"`, esc(t), 'sm')).join('')}</div></details>
        <div class="bd-actions"><button class="bd-btn" data-bd="romance-collect">${ui.busy.has('romance') ? '⏳ Собираю…' : '✨ Собрать, как он любит'}</button></div>
    </div>
    <div class="bd-card">
        ${sec('Растапливает')}
        ${lines(r.melts, 'melt')}
        ${sec('Ранит — не делать', 'эмоциональные границы: уходят модели в сценах близости')}
        ${lines(r.hurts, 'hurt')}
    </div>`;
}
const lines = (list, kind) => `${list.map(x => `<div class="bd-ex"><span>${esc(x.t)}</span><button data-bd="line-del" data-k="${kind}" data-id="${x.id}">✕</button></div>`).join('')}<div class="bd-add2"><input class="bd-in" data-bd-new="${kind}" placeholder="${kind === 'melt' ? 'что растапливает' : 'что ранит'}"><button class="bd-btn" data-bd="line-add" data-k="${kind}">＋</button></div>`;

// ───────────── ⚖ Химия ─────────────

function viewChem(p) {
    const people = cast().filter(n => !same(n, p.name));
    if (!people.length) return '<div class="bd-empty">Химия — на двоих: нужен второй человек в чате.</div>';
    if (!ui.chemB || !people.some(n => same(n, ui.chemB))) ui.chemB = people.find(n => same(n, userName())) || people[0];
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

function viewCommon() {
    const s = cfg();
    const d = S.get();
    const f = ui.cf;
    const list = d.common.filter(c => f === 'all' || (f === 'on' ? c.on : !c.on));
    const on = d.common.filter(c => c.on).length;
    return `<div class="bd-card">
        ${sec('🌐 Общее', 'заметки для всей сцены — не чьи-то; у каждой свой кубик', 'common')}
        <label class="bd-check"><input type="checkbox" data-bd-cfg="commonOn" ${s.commonOn ? 'checked' : ''}> уходят модели</label>
        <label class="bd-l">За ответ — не больше <b data-bd-out="cfg-commonMax">${s.commonMax}</b></label>
        <input type="range" min="0" max="5" step="1" value="${s.commonMax}" data-bd-cfg="commonMax">
        <div class="bd-row">${[['all', 'все', d.common.length], ['on', 'включённые', on], ['off', 'выключенные', d.common.length - on]].map(([v, l, n]) => chip(f === v, 'cf', `data-v="${v}"`, `${l} <i>${n}</i>`)).join('')}</div>
        <div class="bd-klist">${list.map(commonCard).join('') || `<div class="bd-hint">${d.common.length ? 'Под этот фильтр ничего.' : 'Пусто. Например: «одна деталь запаха в каждом ответе», «звуки дома за стеной», «медленно, никуда не торопиться».'}</div>`}</div>
        <div class="bd-actions"><button class="bd-btn primary" data-bd="c-add">＋ Общая заметка</button>${d.common.length ? '<button class="bd-btn danger" data-bd="c-clear">Удалить все</button>' : ''}</div>
    </div>`;
}
function commonCard(c) {
    const when = [...c.phases.map(phaseName), ...c.modes.map(id => `${modeIco(id)} ${modeName(id)}`)].join(' · ') || 'всегда';
    return `<div class="bd-k bd-c${c.on ? '' : ' paused'}">
        <span class="bd-k-h"><button class="bd-c-name" data-bd="c-open" data-id="${c.id}"><b>${esc(c.name)}</b></button><label class="bd-sw-t"><input type="checkbox" data-bd-con="${c.id}" ${c.on ? 'checked' : ''}><span>${c.on ? 'вкл' : 'выкл'}</span></label></span>
        <span class="bd-k-m">${dots(c.power)}<span>🎲 ${c.chance}%</span><span>${esc(when)}</span>${c.src === 'ccm' ? '<span>⚗</span>' : ''}</span>
        ${c.text ? `<button class="bd-k-t bd-c-t" data-bd="c-open" data-id="${c.id}">${esc(str(c.text, 180))}</button>` : ''}
    </div>`;
}
function commonSheet(id, again = false) {
    const d = S.get();
    const c = d.common.find(x => x.id === id);
    if (!c) return;
    ui.sheet = { kind: 'common', id, fresh: ui.sheet?.kind === 'common' && ui.sheet.id === id ? ui.sheet.fresh : !!ui.freshCommon };
    ui.freshCommon = false;
    const html = `
        <input class="bd-in big" data-bd-cm="name" value="${esc(c.name)}" placeholder="название">
        <label class="bd-check"><input type="checkbox" data-bd-cm="on" ${c.on ? 'checked' : ''}> включена</label>
        <label class="bd-l">Что модели <small>можно {{char}} и {{user}}</small></label>
        <textarea class="bd-in" rows="5" data-bd-cm="text" placeholder="например: в каждом ответе — одна деталь запаха или звука, к месту">${esc(c.text)}</textarea>
        <label class="bd-l">Сила <small>насколько заметно — не шанс</small></label>
        <div class="bd-row">${[1, 2, 3, 4, 5].map(n => chip(c.power === n, 'c-set', `data-f="power" data-v="${n}"`, String(n))).join('')}</div>
        <label class="bd-l">Шанс — кубик <b data-bd-out="cm-chance">${c.chance}%</b></label>
        <input type="range" min="0" max="100" step="5" value="${c.chance}" data-bd-cm="chance">
        <label class="bd-l">Когда <small>пусто — всегда; иначе — в этих фазах или когда у кого-то в сцене этот режим</small></label>
        <div class="bd-row wrap">${PHASES.map(([v, l]) => chip(c.phases.includes(v), 'c-tog', `data-f="phases" data-v="${v}"`, l)).join('')}</div>
        ${cfg().modesOn !== false ? `<div class="bd-row wrap">${d.modes.map(m => chip(c.modes.includes(m.id), 'c-tog', `data-f="modes" data-v="${m.id}"`, `${esc(m.ico)} ${esc(m.name)}`)).join('')}</div>` : ''}
        <div class="bd-actions"><button class="bd-btn danger" data-bd="c-del" data-id="${c.id}">Удалить</button><button class="bd-btn primary" data-bd="sheet-close">Готово</button></div>`;
    sheetSet('🌐 Общая заметка', html, again);
}

// ───────────── 🎭 режим: определение, «у него», фетиши ─────────────

function modeSheet(id = '', again = false) {
    const d = S.get();
    const m = id ? C.modeById(d, id) : null;
    const p = curP();
    ui.sheet = { kind: 'mode', id: m?.id || '' };
    const dr = m || (ui.modeDraft ||= { name: '', ico: '✦', cond: '', auto: true });
    const nm = p ? short(p.name) : '';
    const note = (m && p?.modeNotes[m.id]) || { cond: '', note: '' };
    const kinks = p ? p.kinks.filter(k => k.state !== 'no') : [];
    const html = `
        ${!m ? '<div class="bd-hint">Свой режим: название, иконка и когда он включается — по этому описанию его узнаёт Летописец. Например: «Ревнует», «После ссоры», «Скучает», «После миссии».</div>' : ''}
        <label class="bd-l">Название</label>
        <input class="bd-in big" data-bd-mode="name" value="${esc(dr.name)}" placeholder="например: ревнует">
        <label class="bd-l">Иконка</label>
        <div class="bd-row wrap bd-icos">${MODE_ICOS.map(ic => chip(dr.ico === ic, 'mode-ico', `data-v="${ic}"`, ic, 'sm')).join('')}</div>
        <label class="bd-l">Когда включается <small>для Летописца — у всех одно; у него можно своё ниже</small></label>
        <textarea class="bd-in" rows="3" data-bd-mode="cond" placeholder="состояние или ситуация, по которой видно, что режим начался">${esc(dr.cond)}</textarea>
        <label class="bd-check"><input type="checkbox" data-bd-mode="auto" ${dr.auto ? 'checked' : ''}> Летописец включает сам <small>выкл — только руками в пульте</small></label>
        ${m && p ? `<div class="bd-sub"><b>${esc(m.ico)} У ${esc(nm)}</b>
            <label class="bd-l">Своё условие <small>пусто — общее выше</small></label>
            <textarea class="bd-in" rows="2" data-bd-mnote="cond" placeholder="как понять, что это началось именно у него">${esc(note.cond)}</textarea>
            <label class="bd-l">Как это у ${esc(nm)} <small>уходит модели, пока режим идёт</small></label>
            <textarea class="bd-in" rows="3" data-bd-mnote="note" placeholder="его манерой: как флиртует, что говорит, что делает руками">${esc(note.note)}</textarea>
            <label class="bd-l">Фетиши к этому режиму <small>тап — привязать; что всплывёт — решает кубик</small></label>
            <div class="bd-row wrap">${kinks.map(k => chip(k.modes.includes(m.id), 'mode-kink', `data-id="${k.id}"`, esc(k.name), 'sm')).join('') || '<span class="bd-hint">фетишей пока нет</span>'}</div></div>` : ''}
        <div class="bd-actions">${!m ? '<button class="bd-btn primary" data-bd="mode-create">Завести режим</button>' : `${m.factory ? '<button class="bd-btn ghost" data-bd="mode-reset">Вернуть как было</button>' : '<button class="bd-btn danger" data-bd="mode-del">Удалить режим</button>'}<button class="bd-btn primary" data-bd="sheet-close">Готово</button>`}</div>`;
    sheetSet(m ? `${esc(m.ico)} ${esc(m.name)}` : '🎭 Свой режим', html, again);
}

// ───────────── 📚 Все профили ─────────────

function viewLib() {
    const d = S.get();
    const tf = ui.libTag && tagById(ui.libTag) ? ui.libTag : '';
    const here = new Set(cast().map(n => keyOf(n)));
    const list = Object.values(d.profiles).filter(p => !tf || p.tags.includes(tf)).sort((a, b) => (Number(here.has(b.key)) - Number(here.has(a.key))) || a.name.localeCompare(b.name, 'ru'));
    return `<div class="bd-card">
        ${sec('📚 Все профили', `${Object.keys(d.profiles).length} · все люди и эпохи из файла Будуара`, 'lib')}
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
    return `<div class="bd-libc" data-q="${esc(q)}"${hide ? ' hidden' : ''}><button class="bd-libc-m" data-bd="lib-open" data-key="${esc(p.key)}">${avatarOf(p)}<span class="bd-libc-t"><b>${esc(p.name)}</b><small>${eraLabel(p.key) ? `🕰 ${esc(eraLabel(p.key))}` : 'основная ролка'}${here ? ' · <i>в этом чате</i>' : ''}</small><small>✅ ${n('yes')} · 🤔 ${n('maybe')} · ✨ ${n('fantasy')} · ⛔ ${p.base.hard.length} · 💗 ${p.romance.gestures.length}${p.max !== null ? ` · за ответ ${p.max}` : ''}</small>${tags.length ? `<span class="bd-row wrap">${tags.map(tagPill).join('')}</span>` : ''}</span></button><button class="bd-x sm" data-bd="lib-more" data-key="${esc(p.key)}" aria-label="Ещё">⋯</button></div>`;
}
function filesCard() {
    return `<div class="bd-card">${sec('Копия файлом', 'всё целиком: профили, режимы, общее, теги, фантазии')}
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
function ccmSheet(P = null, again = false) {
    ui.sheet = { kind: 'ccm' };
    ui.ccm = P;
    const people = cast();
    const opts = (name) => {
        const hit = people.find(n => same(n, name) || norm(n).includes(norm(name)) || norm(name).includes(norm(short(n))));
        return `${people.map(n => `<option value="${esc(n)}"${hit && same(hit, n) ? ' selected' : ''}>${esc(short(n))}</option>`).join('')}<option value="new:${esc(name)}"${hit ? '' : ' selected'}>＋ новый: ${esc(short(name))}</option>`;
    };
    const html = `
        ${P ? `${P.chars.map((c, n) => `<div class="bd-move"><div><b>${esc(c.name)}</b><small>${c.list.length} ${plural(c.list.length, 'промпт', 'промпта', 'промптов')} · ${[...new Set(c.list.map(x => CCM_WORD[x.mid] || `свой режим «${str(x.def?.name || x.mid, 30)}»`))].map(esc).join(', ')}</small></div>
                <select class="bd-in" data-bd-new="ccm-${n}">${opts(c.name)}</select><button class="bd-btn" data-bd="ccm-take" data-n="${n}">Взять</button></div>`).join('') || '<div class="bd-hint">Людей с промптами в файле нет.</div>'}
            ${P.common.length ? `<div class="bd-move"><div><b>🌐 Общие промпты</b><small>${P.common.length} шт. → в «🌐 Общее»</small></div><button class="bd-btn" data-bd="ccm-common">Взять</button></div>` : ''}
            <div class="bd-hint">Flirt → режим «😏 Флирт», Spicy → «🔥 Искра» и прелюдия, Sex → процесс и пик, Aftercare → «после»; свои режимы заводятся как свои (с условием). Сила 1–10 → 1–5, шанс — как был, выключенные — на паузе. Аватар и теги — тоже. Дубли не плодятся.</div>` : '<div class="bd-hint">Выбери файл экспорта Character Chemistry (библиотека или профиль) — или возьми из этой таверны, если расширение здесь стояло.</div>'}
        <div class="bd-actions"><button class="bd-btn" data-bd="ccm-file">📁 Файл экспорта</button>${ccmHere() ? '<button class="bd-btn" data-bd="ccm-here">Из этой таверны</button>' : ''}</div>`;
    sheetSet('⚗ Из Character Chemistry', html, again);
}

// ───────────── ⚙ ─────────────

function viewCfg() {
    const s = cfg();
    const profs = AI.profiles();
    const opt = (v, cur, t) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(t)}</option>`;
    const tog = (k, l, sub = '') => `<label class="bd-check"><input type="checkbox" data-bd-cfg="${k}" ${s[k] ? 'checked' : ''}> ${l}${sub ? ` <small>${sub}</small>` : ''}</label>`;
    const rng = (k, l, min, max, step) => `<label class="bd-l">${l} <b data-bd-out="cfg-${k}">${s[k]}${k.endsWith('Chance') ? '%' : ''}</b></label><input type="range" min="${min}" max="${max}" step="${step}" value="${s[k]}" data-bd-cfg="${k}">`;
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
        ${tog('cap', 'Колпак на оттенок Life', 'авто «жёстко/зло» при «без грубости» → стиль основы')}
        ${tog('body', 'Тело сегодня', 'срок, раны, рука, Камни')}
        ${tog('trig', 'Триггеры → границы')}
        ${tog('outside', 'Намёки вне постели')}
        ${rng('outsideChance', 'Шанс намёка', 0, 60, 5)}
        ${rng('gestureChance', 'Шанс мелочи нежности', 0, 60, 2)}
        ${tog('wishes', 'Тайные желания всплывают')}
        ${rng('wishChance', 'Шанс', 0, 30, 1)}
        ${rng('focusMax', 'Фетишей на человека за ответ (общий лимит)', 1, 5, 1)}
        <label class="bd-l">Если выпало больше лимита</label>
        <select class="bd-in" data-bd-cfg="pickBy">${opt('power', s.pickBy, 'сильные первыми')}${opt('fair', s.pickBy, 'честно поровну — сила не влияет')}</select>
    </div>
    <div class="bd-card">
        ${sec('🎭 Режимы', 'флирт, искра, свои — у каждого в сцене', 'modes')}
        ${tog('modesOn', 'Режимы включены')}
        ${tog('modesAuto', 'Меняет Летописец', 'тем же запросом, что сторож; выкл — только руками в пульте')}
        ${sec('🌐 Общее', '', 'common')}
        ${tog('commonOn', 'Общие заметки уходят модели')}
        ${rng('commonMax', 'Общих за ответ', 0, 5, 1)}
    </div>
    <div class="bd-card">
        ${sec('Под постом')}
        ${tog('indMode', 'Смена режима', 'маленькая строка под постом — модели не уходит')}
        ${tog('indRolls', 'Что выпало на кубике', 'то же есть в «Что записал пост» и в Пульте → «Последний ответ»')}
        ${sec('Плавающая 🌹')}
        ${tog('fab', 'Кнопка на экране', 'тянется пальцем; тап — пульт; цифра — у скольких сейчас режим или фокус')}
        ${s.fab ? '<button class="bd-btn ghost" data-bd="fab-reset">Вернуть кнопку на место</button>' : ''}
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
    await open(ui.tab === 'tender' ? 'tender' : 'passion', who);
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
    const gest = arr(p.romance?.gestures);
    const people = cast();
    ui.sheet = { kind: 'line' };
    const html = `
        <div class="bd-hint">Пост #${L.i} — образцом «как это звучит у ${esc(short(p.name))}». Модели уходит один из образцов, когда фетиш выпал на кубике (до ~420 знаков, по концу фразы). Подрежь, если длинно.</div>
        <textarea class="bd-in" rows="5" data-bd-new="line-t">${esc(t)}</textarea>
        ${L.sent && L.sent !== L.line ? `<div class="bd-row">${chip(L.only, 'ln-only', '', L.only ? '✓ только фраза под пальцем' : 'только фраза под пальцем', 'sm')}</div>` : ''}
        ${people.length > 1 ? `<label class="bd-l">Чей образец</label><div class="bd-row wrap">${people.map(n => chip(same(n, L.who), 'ln-who', `data-v="${esc(n)}"`, `${avatar(n, 'xs')} ${esc(short(n))}`, 'sm')).join('')}</div>` : ''}
        <label class="bd-l">К фетишу${near.size ? ' <small>⭐ — похоже по словам</small>' : ''}</label>
        ${kinks.length ? `<div class="bd-ln-list">${kinks.map(({ k }) => `<button class="bd-ln${near.has(k.id) ? ' near' : ''}" data-bd="ln-k" data-id="${esc(k.id)}"><span>${near.has(k.id) ? '⭐ ' : ''}${esc(k.name)}</span><small>${stLabel(k.state)[2]} · ${k.ex.length ? `${k.ex.length} обр.` : 'без образцов'}</small></button>`).join('')}</div>` : '<div class="bd-hint">Фетишей пока нет — заведи новый ниже.</div>'}
        ${gest.length ? `<label class="bd-l">К жесту нежности</label><div class="bd-ln-list">${gest.map(g => `<button class="bd-ln" data-bd="ln-g" data-id="${esc(g.id)}"><span>💗 ${esc(str(g.t, 70))}</span><small>${g.ex.length ? `${g.ex.length} обр.` : 'без образцов'}</small></button>`).join('')}</div>` : ''}
        <label class="bd-l">Или новое</label>
        <div class="bd-add2"><input class="bd-in" data-bd-new="line-name" placeholder="как назвать: фетиш или жест"><button class="bd-btn" data-bd="ln-new">＋ фетиш</button><button class="bd-btn" data-bd="ln-newg">＋ жест</button></div>`;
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
    paintInd(el, id, m);
    const g = cfg().guard ? guardOf(id, m) : null;
    const old = el.querySelector(':scope .bd-guard');
    const list = arr(g?.list).map((x, n) => ({ ...x, n })).filter(x => !x.off);
    if (!list.length || list.every(x => x.done)) { old?.remove(); return; }
    const live = list.filter(x => !x.done);
    const open = ui.open.has(id);
    const html = !open
        ? `<div class="bd-guard"><button class="bd-guard-chip" data-bd="gd-open" data-mes="${id}">⚠ <b>граница:</b> ${live.map(x => `${esc(x.lim)} — ${esc(short(x.who))}`).join(' · ')}</button></div>`
        : `<div class="bd-guard open"><div class="bd-guard-h"><b>⚠ Нарушена граница</b><button data-bd="gd-open" data-mes="${id}">свернуть</button></div>
            ${list.map(x => `<div class="bd-guard-i${x.done ? ' done' : ''}"><div><b>${esc(x.lim)}</b> — граница ${esc(short(x.who))}${x.src === 're' ? ' <small>(по словам)</small>' : ''}</div><q>${esc(x.q)}</q>
            <div class="bd-row">${x.done ? '<span>✓ переписано</span>' : ui.busy.has(`g:${id}:${x.n}`) ? '<span>переписываю…</span>' : `<button class="bd-btn primary" data-bd="gd-fix" data-mes="${id}" data-n="${x.n}">Переписать без этого</button><button class="bd-btn ghost" data-bd="gd-no" data-mes="${id}" data-n="${x.n}">Не нарушение</button>`}</div></div>`).join('')}</div>`;
    const sig = String(html.length) + live.length;
    if (old && old.dataset.sig === sig) return;
    old?.remove();
    const hostEl = el.querySelector('.mes_block') || el;
    const t = document.createElement('div');
    t.innerHTML = html;
    const node = t.firstElementChild;
    node.dataset.sig = sig;
    const anchor = hostEl.querySelector(':scope > .bd-ind') || hostEl.querySelector(':scope > .mes_text');
    if (anchor) anchor.after(node); else hostEl.append(node);
}
/** Строка под постом: смена режима (как у Character Chemistry) и, если включено, что выпало. Модели не уходит. */
function paintInd(el, id, m) {
    const s = cfg();
    const old = el.querySelector(':scope .bd-ind');
    if (!m || m.is_user || !s.on || (!s.indMode && !s.indRolls) || !S.isReady()) { old?.remove(); return; }
    const sw = m.swipe_id ?? 0;
    const st = chat();
    const bits = [];
    if (s.indMode) { const L = st.log?.[id]?.[sw]; for (const e of arr(L?.on ? L.list : [])) if (e.t === 'mode') bits.push(`${esc(modeIco(e.to))} ${esc(short(e.who))} · ${esc(modeName(e.to))}`); }
    if (s.indRolls) { const r = st.ind?.[id]?.[sw]; for (const x of arr(r?.picks)) bits.push(`🎲 ${esc(short(x.who))}: ${esc(x.name)}`); for (const c of arr(r?.common)) bits.push(`🌐 ${esc(c.name)}`); }
    if (!bits.length) { old?.remove(); return; }
    const html = `<div class="bd-ind">🌹 ${bits.join(' · ')}</div>`;
    if (old && old.dataset.sig === html) return;
    old?.remove();
    const hostEl = el.querySelector('.mes_block') || el;
    const t = document.createElement('div');
    t.innerHTML = html;
    const node = t.firstElementChild;
    node.dataset.sig = html;
    const anchor = hostEl.querySelector(':scope > .mes_text');
    if (anchor) anchor.after(node); else hostEl.append(node);
}
export function paintAll() {
    document.querySelectorAll('#chat > .mes[mesid]').forEach(el => { try { paint(el, Number(el.getAttribute('mesid'))); } catch { /* */ } });
}

// ───────────── плавающая 🌹 (идея — огонёк Character Chemistry) ─────────────

/** Сколько людей в сцене сейчас «горят»: режим не «ничего», фокус или «впервые». */
function activeCount() {
    if (!S.isReady()) return 0;
    const st = chat();
    let n = 0;
    for (const who of scenePeople(false)) {
        const key = keyOf(who);
        const md = same(who, userName()) ? null : C.modeState(st, key);
        if ((md && md.id !== 'none') || arr(st.scene.focus[key]).length || st.scene.first?.key === key) n++;
    }
    return n;
}
const fabDev = () => (window.matchMedia?.('(max-width: 600px), (pointer: coarse)')?.matches ? 'mobile' : 'desktop');
function fabBounds(el) {
    const v = window.visualViewport;
    const L = v?.offsetLeft || 0;
    const T = v?.offsetTop || 0;
    const W = v?.width || window.innerWidth;
    const H = v?.height || window.innerHeight;
    const w = el.offsetWidth || 46;
    const h = el.offsetHeight || 46;
    return { l: L + 8, t: T + 8, w: Math.max(0, W - w - 16), h: Math.max(0, H - h - 16) };
}
function fabPlace(el) {
    const pos = cfg().fabPos?.[fabDev()] || { x: 1, y: 0.62 };
    const b = fabBounds(el);
    el.style.left = `${Math.round(b.l + b.w * clamp(pos.x, 0, 1))}px`;
    el.style.top = `${Math.round(b.t + b.h * clamp(pos.y, 0, 1))}px`;
}
function fabBind(el) {
    let drag = null;
    let block = 0;
    el.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        const r = el.getBoundingClientRect();
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: r.left, t: r.top, b: fabBounds(el), moved: false };
        try { el.setPointerCapture?.(e.pointerId); } catch { /* */ }
    });
    el.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 6) return;
        drag.moved = true;
        el.style.left = `${clamp(drag.l + dx, drag.b.l, drag.b.l + drag.b.w)}px`;
        el.style.top = `${clamp(drag.t + dy, drag.b.t, drag.b.t + drag.b.h)}px`;
        e.preventDefault();
    });
    el.addEventListener('pointerup', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        try { el.releasePointerCapture?.(e.pointerId); } catch { /* */ }
        if (drag.moved) {
            const b = fabBounds(el);
            const r = el.getBoundingClientRect();
            const s = cfg();
            s.fabPos[fabDev()] = { x: b.w ? clamp((r.left - b.l) / b.w, 0, 1) : 1, y: b.h ? clamp((r.top - b.t) / b.h, 0, 1) : 0.62 };
            saveCfg();
            block = Date.now() + 450;
        }
        drag = null;
    });
    el.addEventListener('pointercancel', () => { drag = null; fabPlace(el); });
    el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (Date.now() < block) return; open('pult'); });
    const re = () => { const x = document.getElementById('bd-fab'); if (x) fabPlace(x); };
    window.addEventListener('resize', re);
    window.visualViewport?.addEventListener('resize', re);
    window.visualViewport?.addEventListener('scroll', re);
}
export function fabSync() {
    const s = cfg();
    let el = document.getElementById('bd-fab');
    let has = false;
    try { has = !!A?.hasChat?.(); } catch { has = false; }
    const cb = document.getElementById('bd_fab');
    if (cb) cb.checked = !!s.fab;
    if (!(s.on && s.fab && has)) { el?.remove(); return; }
    if (!el) {
        el = document.createElement('button');
        el.id = 'bd-fab';
        el.type = 'button';
        el.setAttribute('aria-label', 'Будуар');
        el.innerHTML = '🌹<i class="bd-fab-n"></i>';
        document.body.append(el);
        fabBind(el);
    }
    let n = 0;
    try { n = activeCount(); } catch { n = 0; }
    el.querySelector('.bd-fab-n').textContent = n ? String(n) : '';
    el.classList.toggle('on', n > 0);
    fabPlace(el);
}

// ───────────── файлы: выбрать, скачать, аватар ─────────────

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
const changed = (repaint = true) => { S.save(); try { A?.updatePrompt?.(); } catch { /* */ } if (repaint) renderSoon(); };
const chatChanged = () => { saveChat(); try { A?.updatePrompt?.(); A?.renderSoon?.(); } catch { /* */ } renderSoon(); fabSync(); };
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
                const g = arr(p.romance?.gestures).find(x => x.id === id);
                if (!g) return;
                g.ex = C.addEx(g.ex, t);
                lineDone(`💗 образец к жесту «${esc(str(g.t, 40))}» — ${esc(short(p.name))}`);
            }
            return;
        }
        case 'ln-new': case 'ln-newg': {
            const L = ui.line;
            if (!L) return;
            const t = val('[data-bd-new="line-t"]', root);
            const name = val('[data-bd-new="line-name"]', root);
            if (!name) { toast('info', 'Назови — как этот фетиш или жест зовётся'); return; }
            const p = prof(L.who);
            if (act === 'ln-newg') {
                const g = C.fixGesture({ t: name, ex: t ? [t] : [] });
                if (!g) return;
                p.romance.gestures.push(g);
                lineDone(`💗 новый жест «${esc(str(g.t, 40))}» — ${esc(short(p.name))}`);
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
        case 'who': ui.who = el.dataset.v; ui.key = ''; ui.mach.cards = []; render(); return;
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
            toast('info', st.mute.includes(key) ? '🔕 В этом чате ему уходят только границы' : '🔔 Снова шлю всё');
            chatChanged();
            return;
        }
        case 'preset': C.applyPreset(cur(), el.dataset.v); toast('success', `Основа ${esc(short(cur().name))}: «${esc(PRESETS.find(x => x.id === el.dataset.v)?.name || '')}»`); changed(); return;
        case 'style': cur().base.style = el.dataset.v; changed(); return;
        case 'libido': cur().base.libido.lvl = clamp(num(el.dataset.v, 3), 1, 5); changed(); return;
        case 'hard-add': limitSheet(); return;
        case 'hard-pick': { const p = cur(); const has = p.base.hard.find(h => h.k === el.dataset.v); if (has) p.base.hard = p.base.hard.filter(h => h !== has); else C.addLimit(p, el.dataset.v); changed(); limitSheet(); return; }
        case 'hard-own': { const t = val('[data-bd-new="hard"]', root); if (t) { C.addLimit(cur(), t); changed(); closeSheet(); } return; }
        case 'hard-del': { const p = cur(); p.base.hard = p.base.hard.filter(h => h.id !== id); changed(); return; }
        case 'soft-add': { const t = val('[data-bd-new="soft-t"]', root); if (!t) return; cur().base.soft.push({ id: `s${Date.now().toString(36)}`, t, cond: val('[data-bd-new="soft-c"]', root) }); changed(); return; }
        case 'soft-del': { const p = cur(); p.base.soft = p.base.soft.filter(x => x.id !== id); changed(); return; }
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
            const traits = arr(A?.chatMeta?.()?.lust?.traits?.[who]);
            const n = C.fromLifeTraits(prof(who), traits);
            toast('success', `${esc(short(who))}: из Life — ${n}`);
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
        // 🎭 режимы
        case 'mode-open': if (await ensureOpen(ui.tab)) modeSheet(el.dataset.v); return;
        case 'mode-new': ui.modeDraft = { name: '', ico: '✦', cond: '', auto: true }; if (await ensureOpen(ui.tab)) modeSheet(''); return;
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
            const cond = txt(root.querySelector('[data-bd-mode="cond"]')?.value ?? dr.cond);
            const auto = root.querySelector('[data-bd-mode="auto"]')?.checked ?? dr.auto !== false;
            if (!name) { toast('info', 'Назови режим'); return; }
            if (d.modes.some(m => norm(m.name) === norm(name))) { toast('info', 'Такой режим уже есть'); return; }
            if (auto && !cond) { toast('info', 'Напиши, когда он включается — по этому Летописец его узнаёт (или сними «включает сам»)'); return; }
            const m = { id: C.newModeId(), name, ico: dr.ico || '✦', cond, auto, factory: false };
            d.modes.push(m);
            ui.modeDraft = null;
            changed();
            toast('success', `${esc(m.ico)} Режим «${esc(name)}» — привяжи к нему фетиши и напиши, как это у него`);
            modeSheet(m.id);
            return;
        }
        case 'mode-reset': { const mid = ui.sheet?.id; if (mid && C.dropMode(d, mid)) { changed(); repaintSheet(); toast('info', 'Как было'); } return; }
        case 'mode-del': {
            const mid = ui.sheet?.id;
            const m = C.modeById(d, mid);
            if (!m || m.factory || !confirm(`Удалить режим «${m.name}»? Отвяжется от фетишей и общих заметок; у кого он сейчас — станет «ничего».`)) return;
            C.dropMode(d, mid);
            const st = chat();
            for (const [k, v] of Object.entries(st.mode)) if (v?.id === mid) st.mode[k] = { id: 'none', auto: v.auto !== false };
            saveChat();
            closeSheet();
            changed();
            fabSync();
            return;
        }
        case 'm-set': {
            const st = chat();
            const key = el.dataset.key;
            const v = el.dataset.v;
            const c0 = C.modeState(st, key);
            if (v === 'auto') st.mode[key] = { ...c0, auto: true };
            else st.mode[key] = { id: v, auto: false, mes: null };
            chatChanged();
            return;
        }
        // 🌐 общее
        case 'cf': ui.cf = el.dataset.v; render(); return;
        case 'c-add': {
            const c = C.fixCommon({ name: 'Новая заметка', text: '', on: true, power: 3, chance: 60 });
            d.common.push(c);
            ui.freshCommon = true;
            changed(false);
            render();
            commonSheet(c.id);
            return;
        }
        case 'c-open': commonSheet(id); return;
        case 'c-set': { const c = d.common.find(x => x.id === ui.sheet?.id); if (!c) return; c[el.dataset.f] = clamp(num(el.dataset.v, 3), 1, 5); changed(false); repaintSheet(); renderSoon(); return; }
        case 'c-tog': { const c = d.common.find(x => x.id === ui.sheet?.id); if (!c) return; const f = el.dataset.f; const v = el.dataset.v; c[f] = c[f].includes(v) ? c[f].filter(x => x !== v) : [...c[f], v]; changed(false); repaintSheet(); renderSoon(); return; }
        case 'c-del': { if (!confirm('Удалить эту общую заметку?')) return; d.common = d.common.filter(x => x.id !== id); if (ui.sheet) ui.sheet.fresh = false; closeSheet(); changed(); return; }
        case 'c-clear': { if (!confirm(`Удалить все общие заметки (${d.common.length})? Профили не тронутся.`)) return; d.common = []; changed(); return; }
        // 📚 все профили
        case 'lib-tag': ui.libTag = el.dataset.v || ''; render(); return;
        case 'lib-open': {
            const key = el.dataset.key;
            const hit = cast().find(n => keyOf(n) === key);
            if (hit) { ui.who = hit; ui.key = ''; } else ui.key = key;
            ui.tab = 'passion';
            closeSheet();
            render();
            return;
        }
        case 'lib-more': profSheet(el.dataset.key); return;
        case 'lib-attach': {
            const p = d.profiles[el.dataset.key];
            if (!p) return;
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
            if (!str(n)) return;
            const to = keyFor(str(n, 80));
            if (!d.profiles[to.key]) d.profiles[to.key] = C.newProfile(to.key, to.name);
            ui.key = cast().some(x => keyOf(x) === to.key) ? '' : to.key;
            if (!ui.key) ui.who = to.name;
            ui.tab = 'passion';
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
            const added = C.ccmTake(d, ui.ccm, n, to.key, to.name);
            changed();
            toast('success', `${esc(short(to.name))}: из Character Chemistry — ${added} ${plural(added, 'фетиш', 'фетиша', 'фетишей')}`);
            return;
        }
        case 'ccm-common': { const n = C.ccmTakeCommon(d, ui.ccm); changed(); toast('success', `🌐 Общее: из Character Chemistry — ${n}`); return; }
        case 'fab-reset': { const s = cfg(); delete s.fabPos[fabDev()]; saveCfg(); fabSync(); toast('info', '🌹 на месте'); return; }
        // нежность, химия, машина
        case 'lang': cur().romance.lang[el.dataset.f] = clamp(num(el.dataset.v, 0), 0, 5); changed(); return;
        case 'g-add': { const t = val('[data-bd-new="g"]', root); if (!t) return; cur().romance.gestures.push({ id: `g${Date.now().toString(36)}`, t, power: 3, chance: 40, where: val('[data-bd-new="g-where"]', root) || 'any', ex: [] }); changed(); return; }
        case 'g-pick': { const p = cur(); const t = el.dataset.v; const has = p.romance.gestures.find(g => norm(g.t) === norm(t)); if (has) p.romance.gestures = p.romance.gestures.filter(g => g !== has); else p.romance.gestures.push({ id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 4)}`, t, power: 3, chance: 40, where: el.dataset.w || 'any', ex: [] }); changed(); return; }
        case 'g-del': { const p = cur(); p.romance.gestures = p.romance.gestures.filter(g => g.id !== id); changed(); return; }
        case 'g-chance': { const g = cur().romance.gestures.find(x => x.id === id); if (g) { g.chance = g.chance >= 90 ? 20 : g.chance + 20; g.power = clamp(g.power + (g.chance >= 80 ? 1 : 0), 1, 5); } changed(); return; }
        case 'romance-collect': await romanceCollect(); return;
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
            saveChat(); changed(); A?.renderSoon?.(); fabSync();
            return;
        }
        case 'p-adj': { const st = chat().scene; st.adj[id] = clamp(num(st.adj[id], 0) + num(el.dataset.v, 0), -3, 3); saveChat(); changed(); return; }
        case 'p-first': { const st = chat().scene; st.first = st.first?.kid === id ? null : { key: el.dataset.key, kid: id }; saveChat(); changed(); fabSync(); toast('info', st.first ? 'Следующий ответ — впервые: бережно, с вопросами' : 'Снято'); return; }
        case 'p-cue': { const st = chat().scene; st.cue = st.cue.includes(id) ? st.cue.filter(x => x !== id) : [...st.cue, id]; saveChat(); changed(); return; }
        case 'p-reset': { const s = chat(); s.scene = {}; chat(); saveChat(); changed(); fabSync(); toast('info', 'Сцена сброшена: фокусы, «сегодня нет», впервые (режимы — как были)'); return; }
        case 'g-cue': { const st = chat().scene; st.cueG = st.cueG.includes(id) ? st.cueG.filter(x => x !== id) : [...st.cueG, id]; saveChat(); changed(); return; }
        case 'f-add': { const t = val('[data-bd-new="f-t"]', root); if (!t) return; d.fantasies.push({ id: `f${Date.now().toString(36)}`, t, who: [], where: val('[data-bd-new="f-w"]', root), done: false }); changed(); return; }
        case 'f-del': d.fantasies = d.fantasies.filter(f => f.id !== id); changed(); return;
        case 'f-done': { const f = d.fantasies.find(x => x.id === id); if (f) f.done = true; changed(); return; }
        // сторож
        case 'gd-open': { const i = num(el.dataset.mes, -1); if (ui.open.has(i)) ui.open.delete(i); else ui.open.add(i); paintAll(); return; }
        case 'gd-no': { const g = guardOf(num(el.dataset.mes, -1)); const x = g?.list?.[num(el.dataset.n, 0)]; if (x) { x.off = true; saveChat(); } paintAll(); return; }
        case 'gd-fix': await guardFix(num(el.dataset.mes, -1), num(el.dataset.n, 0)); return;
        default: return;
    }
}

/** Поиск на месте — без перерисовки (на айфоне клавиатура не прыгает). */
function filterNow(scope, q) {
    const words = norm(q).split(' ').filter(Boolean);
    const root = scope === 'cat' ? document.querySelector('#bd-app .bd-sheet-b') : document.querySelector('#bd-app .bd-body');
    if (!root) return;
    const sel = scope === 'kinks' ? '.bd-k[data-q]' : scope === 'lib' ? '.bd-libc[data-q]' : '[data-q]';
    let shown = 0;
    root.querySelectorAll(sel).forEach(x => { const hit = words.every(w => (x.dataset.q || '').includes(w)); x.hidden = !hit; if (hit) shown++; });
    if (scope === 'cat') root.querySelectorAll('.bd-catg').forEach(g => { g.hidden = !g.querySelector('[data-q]:not([hidden])'); });
    const none = root.querySelector('.bd-q-none');
    if (none) none.hidden = !words.length || shown > 0;
}

export function onInput(ev) {
    const el = ev.target;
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
        filterNow(scope, el.value);
        return;
    }
    if (el.dataset.bdK && el.type === 'range') {
        const out = el.closest('.bd-sheet')?.querySelector(`[data-bd-out="${el.dataset.bdK}"]`);
        if (out) out.textContent = el.dataset.bdK === 'trust' ? (Number(el.value) ? `≥ ${el.value}` : 'нет') : `${el.value}%`;
    }
    if (el.dataset.bdCm === 'chance') { const out = el.closest('.bd-sheet')?.querySelector('[data-bd-out="cm-chance"]'); if (out) out.textContent = `${el.value}%`; }
    if (el.dataset.bdCfg && el.type === 'range') {
        document.querySelectorAll(`[data-bd-out="cfg-${el.dataset.bdCfg}"]`).forEach(out => { out.textContent = `${el.value}${el.dataset.bdCfg.endsWith('Chance') ? '%' : ''}`; });
    }
}

export function onChange(ev) {
    const el = ev.target;
    const d = S.get();
    if (el.dataset.bdIn) {
        const p = cur();
        const path = el.dataset.bdIn.split('.');
        let o = p.base;
        for (const k of path.slice(0, -1)) o = o[k];
        o[path[path.length - 1]] = txt(el.value);
        changed(false);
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
        if (!t) return;
        if (f === 'auto') t.auto = !!el.checked;
        else if (f === 'name') t.name = str(el.value, 40) || t.name;
        else t.cond = txt(el.value);
        if (m) { changed(false); renderSoon(); }
        return;
    }
    if (el.dataset.bdMnote) {
        const p = cur();
        const mid = ui.sheet?.id;
        if (!p || !mid) return;
        const n = p.modeNotes[mid] || (p.modeNotes[mid] = { cond: '', note: '' });
        n[el.dataset.bdMnote] = txt(el.value);
        if (!n.cond && !n.note) delete p.modeNotes[mid];
        changed(false);
        renderSoon();
        return;
    }
    if (el.dataset.bdCm) {
        const c = d.common.find(x => x.id === ui.sheet?.id);
        if (!c) return;
        const f = el.dataset.bdCm;
        if (f === 'on') c.on = !!el.checked;
        else if (f === 'chance') c.chance = clamp(num(el.value, 60), 0, 100);
        else if (f === 'name') c.name = str(el.value, 80) || c.name;
        else c.text = txt(el.value);
        if (ui.sheet && c.text) ui.sheet.fresh = false;
        changed(false);
        renderSoon();
        return;
    }
    if (el.dataset.bdCon) {
        const c = d.common.find(x => x.id === el.dataset.bdCon);
        if (c) { c.on = !!el.checked; changed(); }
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
        if (k === 'guard' || k === 'indMode' || k === 'indRolls') paintAll();
        if (k === 'fab' || k === 'modesOn') fabSync();
        if (['fab', 'modesOn', 'commonOn'].includes(k)) renderSoon();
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
        const j = await AI.askSmart(A, C.describeMessages({ who: p.name, k, about, partner: partnerFor(p.name), era: eraLabel(p.key) }), cfg().tokens18, cfg(), { what: 'как у него', check: (x) => typeof x?.text === 'string' && x.text.trim().length > 10 }, '18');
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
        const j = await AI.askSmart(A, C.collectMessages({ who: p.name, about, traits, p, partner: partnerFor(p.name), era: eraLabel(p.key) }), Math.max(cfg().tokens18, 4500), cfg(), { what: 'профиль по карточке', check: (x) => x && (x.base || x.kinks) }, cfg().collectBy);
        const n = C.applyCollected(p, j);
        toast(n ? 'success' : 'info', n ? `${esc(short(p.name))}: нового — ${n}. Проверь основу и фетиши.` : 'Нового в карточке и лоре не нашлось.');
        changed();
    } finally { ui.busy.delete('collect'); render(); }
}

async function romanceCollect() {
    if (ui.busy.has('romance')) return;
    const p = cur();
    ui.busy.add('romance');
    render();
    try {
        const about = await AI.aboutOf(A, p.name, { intim: false, max: 7000 });
        const j = await AI.askSmart(A, C.romanceMessages({ who: p.name, about, partner: partnerFor(p.name), p }), 2400, cfg(), { what: 'как он любит', check: (x) => x && (x.gestures || x.lang) }, 'deep');
        const n = C.applyRomance(p, j);
        toast('success', `${esc(short(p.name))}: нежности — ${n}`);
        changed();
    } finally { ui.busy.delete('romance'); render(); }
}

async function machine() {
    const m = ui.mach;
    if (m.busy) return;
    const p = cur();
    const pn = partnerFor(p.name);
    m.busy = true;
    render();
    try {
        if (!AI.has18(cfg())) throw new Error('Фетиш-машина крутится на Гроке: выбери его профиль в ⚙');
        const about = await AI.aboutOf(A, p.name, { intim: true, max: 7000 });
        const j = await AI.askJson18(C.machineMessages({ who: p.name, about, p, partner: pn, pp: pn ? prof(pn, false) : null, vibes: m.vibes, n: m.n, era: eraLabel(p.key) }), cfg().tokens18, cfg(), { what: 'фетиш-машина', check: (x) => Array.isArray(x?.cards) && x.cards.length });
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
        const st = p ? styleById(p.base.style) : null;
        await A.fix.quote(i, x.q, `Здесь нарушена граница «${x.lim}» — этого в их постели не бывает. Перепиши абзац без этого: замени на допустимое${st?.d ? ` (${st.d})` : ''}, сохрани остальное — темп, чувства, реплики, разметку.`, x.who);
        x.done = true;
        saveChat();
        toast('success', 'Переписано');
    } catch (e) {
        toast('warning', esc(String(e?.message || e)));
    } finally { ui.busy.delete(key); paintAll(); }
}
