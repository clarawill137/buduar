// ✦ Будуар — интерфейс: панель на весь экран (🔥 Страсть · 💗 Нежность · ⚖ Химия · 🎰 Машина · 🎛 Пульт · ⚙),
// листы-редакторы, пульт сцены (он же — в Пульте близости Life), сторож под постом. Все тапы — data-bd, один слушатель
// на документе: так кнопки работают и в своей панели, и внутри листов Life.

import * as C from './core.js';
import * as S from './store.js';
import * as AI from './ai.js';
import { str, txt, arr, num, clamp, esc, norm, short, plural, similar } from './kit.js';
import { KINKS, CATS, LIMITS, STYLES, PRESETS, PHASES, TONES, STATES, ROLES, WITH, LANGS, WHERE, GESTURES, catKink, limitById, styleById, catName, toneName, phaseName } from './catalog.js';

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

const ui = { tab: 'passion', who: '', line: null, filter: 'all', mach: { vibes: ['canon'], n: 4, dice: true, busy: false, cards: [] }, chemB: '', open: new Set(), busy: new Set() };

// ───────────── люди, ключи, профили ─────────────

export const canon = (n) => { try { return A?.canonName?.(n) || str(n); } catch { return str(n); } };
export const same = (a, b) => { try { return A?.sameName ? A.sameName(a, b) : norm(a) === norm(b); } catch { return norm(a) === norm(b); } };
export const userName = () => canon(ctx().name1 || '');
export function cast() {
    const out = [];
    const add = (n) => { n = canon(n); if (n && !out.some(x => same(x, n))) out.push(n); };
    add(ctx().name1);
    try { (A?.groupMembers?.() || []).forEach(add); } catch { /* */ }
    try { const c = ctx(); if (!c.groupId && c.characters?.[c.characterId]?.name) add(c.characters[c.characterId].name); } catch { /* */ }
    return out;
}
export function keyOf(who) {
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
    try { src = A?.avatarUrl?.(n, true) || ''; } catch { /* */ }
    return src ? `<img class="bd-ava ${cls}" src="${esc(src)}" alt="">` : `<span class="bd-ava bd-ava-t ${cls}">${esc(short(n).slice(0, 1))}</span>`;
}

// ───────────── состояние чата: сцена, сторож ─────────────

export function chat() {
    const c = ctx();
    const cm = c.chatMetadata || (c.chatMetadata = {});
    if (!cm.buduar || typeof cm.buduar !== 'object') cm.buduar = {};
    const s = cm.buduar;
    if (!s.scene || typeof s.scene !== 'object') s.scene = {};
    const sc = s.scene;
    for (const k of ['focus', 'off', 'adj']) if (!sc[k] || typeof sc[k] !== 'object') sc[k] = {};
    for (const k of ['cue', 'lift', 'cueG']) if (!Array.isArray(sc[k])) sc[k] = [];
    if (!s.guard || typeof s.guard !== 'object') s.guard = {};
    return s;
}
export function saveChat() {
    const c = ctx();
    try { if (typeof c.saveMetadataDebounced === 'function') c.saveMetadataDebounced(); else c.saveMetadata?.(); } catch { /* */ }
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
    if (who) ui.who = canon(who);
    if (!ui.who || !people.some(n => same(n, ui.who))) ui.who = people.find(n => !same(n, userName())) || people[0] || '';
    const dlg = host();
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

const TABS = [['passion', '🔥', 'Страсть'], ['tender', '💗', 'Нежность'], ['chem', '⚖', 'Химия'], ['machine', '🎰', 'Машина'], ['pult', '🎛', 'Пульт'], ['cfg', '⚙', '']];

export function render() {
    const app = document.querySelector('#bd-app');
    if (!app) return;
    const p = ui.who ? prof(ui.who) : null;
    const era = p ? eraLabel(p.key) : '';
    app.querySelector('.bd-top').innerHTML = `<span class="bd-logo">🌹</span><b>Будуар</b>${era ? `<small class="bd-era">🕰 ${esc(era)}</small>` : ''}<span class="bd-sp"></span><button class="bd-x" data-bd="close" aria-label="Закрыть">✕</button>`;
    const people = cast();
    app.querySelector('.bd-people').innerHTML = ui.tab === 'pult' || ui.tab === 'cfg' ? '' : people.map(n => `<button class="bd-person${same(n, ui.who) ? ' on' : ''}" data-bd="who" data-v="${esc(n)}">${avatar(n)}<span>${esc(short(n))}${same(n, userName()) ? ' · ты' : ''}</span></button>`).join('');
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
        else html = viewCfg();
    } catch (e) { console.warn('[Будуар] вид', e); html = `<div class="bd-empty">Что-то сломалось: ${esc(e?.message || e)}</div>`; }
    body.innerHTML = html;
    body.scrollTop = keep;
}
const empty = () => '<div class="bd-empty">В этом чате пока никого — открой чат с персонажем или группой.</div>';
const sec = (t, sub = '') => `<div class="bd-sec"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
const chip = (on, act, attrs, label, cls = '') => `<button class="bd-chip${on ? ' on' : ''}${cls ? ` ${cls}` : ''}" data-bd="${act}" ${attrs}>${label}</button>`;
const field = (path, v, label, ph) => `<label class="bd-f"><span>${esc(label)}</span><input class="bd-in" data-bd-in="${path}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
const dots = (n, max = 5) => `<span class="bd-dots">${'●'.repeat(n)}<i>${'●'.repeat(max - n)}</i></span>`;
const stLabel = (s) => (STATES.find(x => x[0] === s) || STATES[0]);

// ───────────── 🔥 Страсть: основа, фетиши, желания ─────────────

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

function viewPassion(p) {
    const b = p.base;
    const pn = partnerFor(p.name);
    const st = styleById(b.style);
    const today = bodyToday(p.name);
    const trigs = cfg().trig ? trigsOf(p.name) : [];
    const lib = C.libidoNow(p, today.facts);
    const f = ui.filter;
    const list = p.kinks.filter(k => f === 'all' || k.state === f);
    const others = Object.keys(S.get().profiles).filter(k => k !== p.key && norm(k.split('@')[0]) === norm(p.key.split('@')[0]));
    return `
    <div class="bd-card bd-base">
        ${sec('Основа', 'стабильный минимум — держится всегда, пока идёт интим')}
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

    <div class="bd-card">
        ${sec('Фетиши', `${p.kinks.length} · у каждого своя сила, частота и когда`)}
        <div class="bd-row wrap">${chip(f === 'all', 'filter', 'data-v="all"', 'все')}${STATES.map(([id, l, ic]) => chip(f === id, 'filter', `data-v="${id}"`, `${ic} ${l} <i>${p.kinks.filter(k => k.state === id).length}</i>`)).join('')}</div>
        <div class="bd-klist">${list.map(k => kinkCard(k, p, pn)).join('') || '<div class="bd-hint">Пусто. Каталог, своё, машина или «Собрать по карточке».</div>'}</div>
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
    const phs = C.kinkPhases(k).map(phaseName).join(' · ');
    return `<button class="bd-k s-${k.state}" data-bd="k-open" data-id="${k.id}">
        <span class="bd-k-h"><b>${esc(k.name)}</b><span class="bd-k-st">${si} ${sl}</span></span>
        <span class="bd-k-m">${dots(k.power)}<span>🎲 ${k.chance}%</span>${k.trust ? `<span>🔒 ${k.trust}</span>` : ''}${k.src === 'gen' ? '<span>🎰</span>' : k.src === 'shkaf' ? '<span>👔</span>' : k.src === 'fm' ? '<span>FM</span>' : ''}</span>
        <span class="bd-k-c">${esc(catName(k.cat))} · ${esc(phs)}${k.outside ? ' · вне постели' : ''}${wl ? ` · с ${esc(short(pn))}: ${esc(wl)}` : ''}</span>
        ${k.text ? `<span class="bd-k-t">${esc(str(k.text, 140))}</span>` : c ? `<span class="bd-k-t dim">${esc(c.d)}</span>` : ''}
    </button>`;
}

// ───────────── листы ─────────────

function sheetHost() { return document.querySelector('#bd-app .bd-sheet-host'); }
export function openSheet(title, html) {
    const h = sheetHost();
    if (!h) return null;
    h.innerHTML = `<div class="bd-sheet-back" data-bd="sheet-close"></div><div class="bd-sheet"><div class="bd-sheet-h"><b>${title}</b><button class="bd-x" data-bd="sheet-close">✕</button></div><div class="bd-sheet-b">${html}</div></div>`;
    h.classList.add('on');
    requestAnimationFrame(() => h.classList.add('in'));
    return h.querySelector('.bd-sheet-b');
}
export function closeSheet() {
    const h = sheetHost();
    if (!h?.classList.contains('on')) return false;
    h.classList.remove('in');
    setTimeout(() => { h.classList.remove('on'); h.innerHTML = ''; }, 200);
    ui.sheet = null;
    return true;
}
function repaintSheet() { if (ui.sheet?.kind === 'kink') kinkSheet(ui.sheet.key, ui.sheet.id, true); else if (ui.sheet?.kind === 'line') lineSheet(true); }

function kinkSheet(key, id, again = false) {
    const p = S.get().profiles[key];
    const k = p?.kinks.find(x => x.id === id);
    if (!k) return;
    ui.sheet = { kind: 'kink', key, id };
    const nm = short(p.name);
    const others = cast().filter(n => !same(n, p.name));
    const c = catKink(k.k);
    const html = `
        <input class="bd-in big" data-bd-k="name" value="${esc(k.name)}">
        ${c ? `<div class="bd-hint">${esc(c.d)}</div>` : ''}
        <div class="bd-row wrap">${STATES.map(([v, l, ic]) => chip(k.state === v, 'k-set', `data-f="state" data-v="${v}"`, `${ic} ${l}`)).join('')}</div>
        <label class="bd-l">Сила</label>
        <div class="bd-row">${[1, 2, 3, 4, 5].map(n => chip(k.power === n, 'k-set', `data-f="power" data-v="${n}"`, String(n))).join('')}<span class="bd-hint">${['', 'мимолётно', 'деталью', 'мотивом', 'ведёт кусок', 'в центре'][k.power]}</span></div>
        <label class="bd-l">Частота — кубик <b data-bd-out="chance">${k.chance}%</b></label>
        <input type="range" min="0" max="100" step="5" value="${k.chance}" data-bd-k="chance">
        <label class="bd-l">Кто кому</label>
        <div class="bd-row wrap">${ROLES.map(([v, l]) => chip(k.role === v, 'k-set', `data-f="role" data-v="${v}"`, v === 'both' ? l : `${esc(nm)} ${l}`)).join('')}</div>
        <label class="bd-l">Когда — фазы <small>пусто — по каталогу</small></label>
        <div class="bd-row wrap">${PHASES.map(([v, l]) => chip(k.phases.includes(v), 'k-tog', `data-f="phases" data-v="${v}"`, l)).join('')}</div>
        <label class="bd-check"><input type="checkbox" data-bd-k="outside" ${k.outside ? 'checked' : ''}> вне постели — намёками в обычных сценах</label>
        <label class="bd-l">Оттенки Life <small>пусто — любой</small></label>
        <div class="bd-row wrap">${TONES.map(([v, l]) => chip(k.tones.includes(v), 'k-tog', `data-f="tones" data-v="${v}"`, l, 'sm')).join('')}</div>
        <label class="bd-l">Замок по доверию <b data-bd-out="trust">${k.trust ? `≥ ${k.trust}` : 'нет'}</b> <small>шкала «Доверие» пары в Life</small></label>
        <input type="range" min="0" max="100" step="5" value="${k.trust}" data-bd-k="trust">
        ${others.length ? `<label class="bd-l">Ступени — с кем как</label>${others.map(o => `<div class="bd-with"><span>${avatar(o, 'xs')} ${esc(short(o))}</span><div class="bd-row">${WITH.map(([v, l]) => chip(C.withStatus(k, o) === v, 'k-with', `data-o="${esc(o)}" data-v="${v}"`, l, 'sm')).join('')}</div></div>`).join('')}` : ''}
        <label class="bd-l">Как это у ${esc(nm)}</label>
        <textarea class="bd-in" rows="4" data-bd-k="text" placeholder="его манерой: что делает, как, что говорит">${esc(k.text)}</textarea>
        <div class="bd-row"><button class="bd-btn" data-bd="k-describe">${ui.busy.has(`d:${k.id}`) ? '⏳ Пишу…' : '✨ Как у него + примеры'}</button></div>
        <label class="bd-l">Примеры — как звучит в посте</label>
        ${k.ex.map((e, n) => `<div class="bd-ex"><span>${esc(e)}</span><button data-bd="k-ex-del" data-n="${n}">✕</button></div>`).join('') || '<div class="bd-hint">Нет. ✨ напишет Грок, или ⭐ — тапни абзац живого поста и «в пример».</div>'}
        <div class="bd-add2"><input class="bd-in" data-bd-new="ex" placeholder="строка прозой"><button class="bd-btn" data-bd="k-ex-add">＋</button></div>
        <div class="bd-actions"><button class="bd-btn danger" data-bd="k-del">Удалить</button><button class="bd-btn primary" data-bd="sheet-close">Готово</button></div>`;
    if (again && ui.sheet) { const b = document.querySelector('#bd-app .bd-sheet-b'); if (b) { const y = b.scrollTop; b.innerHTML = html; b.scrollTop = y; return; } }
    openSheet(`${catKink(k.k) ? '📖' : '✦'} ${esc(k.name)}`, html);
}

function catalogSheet() {
    const p = prof(ui.who);
    const have = new Set(p.kinks.map(k => k.k).filter(Boolean));
    openSheet('📖 Каталог', `<div class="bd-hint">Тап — добавить и открыть. Описания нейтральные; ✨ в карточке перепишет «как у него».</div>
        ${CATS.filter(([id]) => id !== 'own').map(([id, name, ic]) => `<label class="bd-l">${ic} ${esc(name)}</label><div class="bd-row wrap">${KINKS.filter(k => k.cat === id).map(k => chip(have.has(k.id), 'cat-add', `data-v="${k.id}" title="${esc(k.d)}"`, esc(k.name))).join('')}</div>`).join('')}`);
}

function limitSheet() {
    const p = prof(ui.who);
    const have = new Set(p.base.hard.map(h => h.k).filter(Boolean));
    openSheet('⛔ Граница', `${LIMITS.map(l => `<button class="bd-lim${have.has(l.id) ? ' on' : ''}" data-bd="hard-pick" data-v="${l.id}"><b>${esc(l.name)}</b><small>${esc(l.d)}${l.re ? ' · сторож видит по словам' : ''}</small></button>`).join('')}
        <label class="bd-l">Своя</label><div class="bd-add2"><input class="bd-in" data-bd-new="hard" placeholder="чего никогда"><button class="bd-btn" data-bd="hard-own">＋</button></div>`);
}

function moveSheet() {
    let fm = null;
    try { fm = JSON.parse(localStorage.getItem('fm_v2') || 'null'); } catch { fm = null; }
    if (!fm) { try { fm = A?.settings?.()?.fmBackup?.data || null; } catch { fm = null; } }
    const list = C.fmProfiles(fm);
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
        <label class="bd-l">Из Life «В постели» (этот чат)</label>
        ${traits.length ? traits.map(([n, l]) => `<div class="bd-move"><div><b>${esc(short(n))}</b><small>${arr(l).filter(x => !x.off).map(x => esc(x.t)).join(' · ')}</small></div><button class="bd-btn" data-bd="life-take" data-v="${esc(n)}">Взять</button></div>`).join('') : '<div class="bd-hint">В этом чате Life ничего не записал.</div>'}
        <div class="bd-hint">После переноса Life перестаёт слать свою строку «Вкусы в постели» — шлёт Будуар, подробнее. Старый Fetish Manager убери из расширений (команда — в чате с Claude), иначе он кинет свой кубик поверх.</div>`);
}

function eraSheet() {
    const p = prof(ui.who);
    const base = norm(p.key.split('@')[0]);
    const list = Object.values(S.get().profiles).filter(x => x.key !== p.key && norm(x.key.split('@')[0]) === base);
    openSheet('🕰 Из другой эпохи', `<div class="bd-hint">Копия целиком: основа, фетиши, нежность. Ступени с людьми не копируются — в другой эпохе у них всё заново.</div>
        ${list.map(x => `<button class="bd-lim" data-bd="copy-from" data-v="${esc(x.key)}"><b>${esc(eraLabel(x.key) || 'основная ролка')}</b><small>${x.kinks.length} фетишей · ${x.base.hard.length} границ</small></button>`).join('')}`);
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

export function pultHtml(compact = false) {
    if (!A?.hasChat?.() || !S.isReady()) return compact ? '' : '<div class="bd-empty">Загружаю…</div>';
    const mood = moodSnap();
    const heat = heatSnap();
    const ph = C.phaseNow(mood, heat);
    const hot = ph !== 'out';
    const st = chat().scene;
    const people = scenePeople(hot);
    const out = [];
    const capped = mood.tone ? C.capTone(mood.tone, { manual: !!mood.toneManual, people: people.map(n => ({ p: prof(n, false) })), scene: st, settings: cfg() }) : '';
    out.push(`<div class="bd-pult-h"><span>${hot ? `🔥 ${esc(phaseName(ph))}` : mood.bondOn ? '💗 близость' : '◦ вне постели'}</span>${mood.tone ? `<span>оттенок: ${esc(toneName(mood.tone))}${capped && capped !== mood.tone ? ` → <b>${esc(toneName(capped))}</b> (колпак основы)` : ''}</span>` : ''}${!compact ? '<button class="bd-chip ghost sm" data-bd="p-reset">сбросить сцену</button>' : ''}</div>`);
    for (const n of people) {
        const p = prof(n, false);
        if (!p) continue;
        const pn = partnerFor(n);
        const kk = p.kinks.filter(k => k.state === 'yes' || k.state === 'maybe');
        const firsts = p.kinks.filter(k => k.state !== 'no' && pn && C.withStatus(k, pn) === 'never');
        if (!kk.length && !firsts.length) continue;
        const fo = arr(st.focus[p.key]);
        const of = arr(st.off[p.key]);
        out.push(`<div class="bd-pult-p"><div class="bd-pult-n">${avatar(n, 'xs')}<b>${esc(short(n))}</b><small>тап: 🔥 в фокус → 🚫 сегодня нет → как обычно</small></div>
            <div class="bd-row wrap">${kk.map(k => {
                const s = fo.includes(k.id) ? 'focus' : of.includes(k.id) ? 'off' : '';
                const adj = num(st.adj[k.id], 0);
                return `<span class="bd-pc ${s}"><button data-bd="p-cycle" data-key="${esc(p.key)}" data-id="${k.id}">${s === 'focus' ? '🔥 ' : s === 'off' ? '🚫 ' : ''}${esc(k.name)}${adj ? ` <i>${adj > 0 ? '+' : ''}${adj}</i>` : ''}</button>${s === 'focus' ? `<button class="adj" data-bd="p-adj" data-id="${k.id}" data-v="-1">−</button><button class="adj" data-bd="p-adj" data-id="${k.id}" data-v="1">＋</button>` : ''}</span>`;
            }).join('')}</div>
            ${firsts.length ? `<div class="bd-row wrap"><small class="bd-hint">впервые:</small>${firsts.map(k => chip(st.first?.key === p.key && st.first?.kid === k.id, 'p-first', `data-key="${esc(p.key)}" data-id="${k.id}"`, `✨ ${esc(k.name)}`, 'sm')).join('')}</div>` : ''}
        </div>`);
    }
    if (out.length === 1) out.push(`<div class="bd-hint">${people.length ? 'У тех, кто в сцене, пока нет фетишей «да/может» — открой Будуар.' : 'В сцене никого.'}</div>`);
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

// ───────────── ⚙ ─────────────

function viewCfg() {
    const s = cfg();
    const profs = AI.profiles();
    const opt = (v, cur, t) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(t)}</option>`;
    const tog = (k, l, sub = '') => `<label class="bd-check"><input type="checkbox" data-bd-cfg="${k}" ${s[k] ? 'checked' : ''}> ${l}${sub ? ` <small>${sub}</small>` : ''}</label>`;
    const rng = (k, l, min, max, step) => `<label class="bd-l">${l} <b data-bd-out="cfg-${k}">${s[k]}${k.endsWith('Chance') ? '%' : ''}</b></label><input type="range" min="${min}" max="${max}" step="${step}" value="${s[k]}" data-bd-cfg="${k}">`;
    let fmOn = false;
    try { fmOn = !!document.getElementById('fm-ext-settings') || !!document.getElementById('fm-mini-btn'); } catch { /* */ }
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
        ${rng('focusMax', 'Фетишей на человека за ответ', 1, 3, 1)}
    </div>
    <div class="bd-card">
        ${sec('Хранение')}
        <div class="bd-hint">Профили — файлом на сервере <code>user/files/${esc(s.file)}</code> (не в settings.json), копия — в этом браузере. Последняя запись: ${S.get().at ? new Date(S.get().at).toLocaleString('ru') : '—'}.</div>
        ${fmOn ? '<div class="bd-warn">Старый Fetish Manager ещё включён — он кидает свой кубик поверх Будуара. Перенеси (🔥 → ↪) и убери его командой из чата с Claude.</div>' : ''}
        <div class="bd-hint">Будуар ${esc(C.VERSION)} · Life ${esc(A?.version || globalThis.LifeBridge?.version || '?')}</div>
    </div>`;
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

// ───────────── сторож под постом ─────────────

export function paint(el, id) {
    const g = cfg().guard ? chat().guard[id] : null;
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
    const anchor = hostEl.querySelector(':scope > .mes_text');
    if (anchor) anchor.after(node); else hostEl.append(node);
}
export function paintAll() {
    document.querySelectorAll('#chat > .mes[mesid]').forEach(el => { try { paint(el, Number(el.getAttribute('mesid'))); } catch { /* */ } });
}

// ───────────── тапы ─────────────

function cur() { return prof(ui.who); }
function kinkOfSheet() { const s = ui.sheet; const p = s ? S.get().profiles[s.key] : null; return { p, k: p?.kinks.find(x => x.id === s?.id) }; }
const val = (sel, root = document) => root.querySelector(sel)?.value?.trim() || '';
const changed = (repaint = true) => { S.save(); try { A?.updatePrompt?.(); } catch { /* */ } if (repaint) renderSoon(); };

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
            ui.tab = 'passion';
            changed();
            toast('success', `⭐ новый фетиш «${esc(k.name)}» — настрой силу, кубик и когда`);
            kinkSheet(p.key, k.id);
            return;
        }
        case 'tab': ui.tab = el.dataset.v; render(); return;
        case 'who': ui.who = el.dataset.v; ui.mach.cards = []; render(); return;
        case 'filter': ui.filter = el.dataset.v; render(); return;
        case 'preset': C.applyPreset(cur(), el.dataset.v); toast('success', `Основа ${esc(short(ui.who))}: «${esc(PRESETS.find(x => x.id === el.dataset.v)?.name || '')}»`); changed(); return;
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
            let fm = null;
            try { fm = JSON.parse(localStorage.getItem('fm_v2') || 'null'); } catch { /* */ }
            if (!fm) { try { fm = A?.settings?.()?.fmBackup?.data || null; } catch { /* */ } }
            const x = C.fmProfiles(fm)[num(el.dataset.n, 0)];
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
            saveChat(); changed(); A?.renderSoon?.();
            return;
        }
        case 'p-adj': { const st = chat().scene; st.adj[id] = clamp(num(st.adj[id], 0) + num(el.dataset.v, 0), -3, 3); saveChat(); changed(); return; }
        case 'p-first': { const st = chat().scene; st.first = st.first?.kid === id ? null : { key: el.dataset.key, kid: id }; saveChat(); changed(); toast('info', st.first ? 'Следующий ответ — впервые: бережно, с вопросами' : 'Снято'); return; }
        case 'p-cue': { const st = chat().scene; st.cue = st.cue.includes(id) ? st.cue.filter(x => x !== id) : [...st.cue, id]; saveChat(); changed(); return; }
        case 'p-reset': { const s = chat(); s.scene = {}; chat(); saveChat(); changed(); toast('info', 'Сцена сброшена: фокусы, «сегодня нет», впервые'); return; }
        case 'g-cue': { const st = chat().scene; st.cueG = st.cueG.includes(id) ? st.cueG.filter(x => x !== id) : [...st.cueG, id]; saveChat(); changed(); return; }
        case 'f-add': { const t = val('[data-bd-new="f-t"]', root); if (!t) return; d.fantasies.push({ id: `f${Date.now().toString(36)}`, t, who: [], where: val('[data-bd-new="f-w"]', root), done: false }); changed(); return; }
        case 'f-del': d.fantasies = d.fantasies.filter(f => f.id !== id); changed(); return;
        case 'f-done': { const f = d.fantasies.find(x => x.id === id); if (f) f.done = true; changed(); return; }
        // сторож
        case 'gd-open': { const i = num(el.dataset.mes, -1); if (ui.open.has(i)) ui.open.delete(i); else ui.open.add(i); paintAll(); return; }
        case 'gd-no': { const g = chat().guard[el.dataset.mes]; const x = g?.list?.[num(el.dataset.n, 0)]; if (x) { x.off = true; saveChat(); } paintAll(); return; }
        case 'gd-fix': await guardFix(num(el.dataset.mes, -1), num(el.dataset.n, 0)); return;
        default: return;
    }
}

export function onInput(ev) {
    const el = ev.target;
    if (el.dataset.bdK && el.type === 'range') {
        const out = el.closest('.bd-sheet')?.querySelector(`[data-bd-out="${el.dataset.bdK}"]`);
        if (out) out.textContent = el.dataset.bdK === 'trust' ? (Number(el.value) ? `≥ ${el.value}` : 'нет') : `${el.value}%`;
    }
    if (el.dataset.bdCfg && el.type === 'range') {
        const out = document.querySelector(`[data-bd-out="cfg-${el.dataset.bdCfg}"]`);
        if (out) out.textContent = `${el.value}${el.dataset.bdCfg.endsWith('Chance') ? '%' : ''}`;
    }
}

export function onChange(ev) {
    const el = ev.target;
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
        else if (f === 'chance' || f === 'trust') k[f] = clamp(num(el.value, 0), 0, 100);
        else if (f === 'name') k.name = str(el.value) || k.name;
        else k[f] = txt(el.value);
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
    const g = chat().guard[i];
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
