// ✦ Будуар — ядро (чистое: тестируется в node без таверны).
// Профили (на человека и эпоху), основа (стабильный минимум), фетиши с силой и контекстом, броски кодом,
// заметка модели, сторож границ, колпак на тон Life, химия пары, ступени, желания, фантазии, машина, перенос.

import { fixFit } from './fit.js';
import { madeByModel } from './mate.js';
import { fixRules, addRules, rulesNote, rulesInput, ruleName, RULES_RULE } from './rules.js';
import { str, txt, arr, num, clamp, uid, norm, similar, short } from './kit.js';
import { KINKS, LIMITS, STYLES, PHASES, TONES, ROUGH_TONES, POWER_WORDS, FM_MAP, MODES0, LIFE_WORDS, TAG_COLORS, CCM_ICO, catKink, limitById, styleById, presetById } from './catalog.js';
import { fixRomance, resetRomance, mergeRomance, applyRCollected, rGuardInput, rRegexHits, rUndo, rRedo } from './rcore.js';
import { rlimitById } from './rcatalog.js';

export const VERSION = '0.6.1';

// ───────────── настройки ─────────────

export const DEF = {
    on: true,
    model18: '',          // профиль подключения для 18+ текстов (Грок)
    model18Name: '',      // модель внутри профиля (необязательно), например x-ai/grok-4
    tokens18: 3200,
    collectBy: '18',      // кто собирает профиль по карточке: '18' — Грок, 'deep' — умная модель Life
    guard: true,          // сторож границ под постом
    guardRe: true,        // регекс-страховка сторожа
    cap: true,            // колпак на оттенок Life (жёстко/зло → стиль основы)
    outside: true,        // намёки вне постели
    outsideChance: 15,
    wishes: true,         // тайные желания всплывают
    wishChance: 6,
    body: true,           // тело сегодня (срок, раны, рука, Камни)
    trig: true,           // триггеры → границы
    fit: true,            // 0.5: тело к телу — кубики размера, тесноты и первого раза на сцену
    // 0.6 — 📜 правила в сексе (её «кроме границ нужен еще список обязательных „правил в сексе“», 24.12.2026)
    rulesOn: true,        // правила уходят модели
    rulesGuard: true,     // сторож: пропущенное правило — под постом
    focusMax: 2,          // сколько фетишей на человека в одном ответе (у профиля может быть свой лимит)
    pickBy: 'power',      // кого берёт кубик, если выпало больше лимита: 'power' — сильные первыми, 'fair' — честно поровну
    modesOn: true,        // вайбы вне постели (флирт, искра, свои) — горят по Life: «Внутри» и «Поведение на сцену»
    // 0.4 — 💗 романтика (её «такое же для романтики», 12.12.2026)
    romOn: true,          // романтика уходит модели
    romMax: 2,            // карточек на человека за ответ в «своих» моментах (на чувствах, свидание, после ссоры…)
    romDay: 30,           // «между делом»: от шанса карточки остаётся столько процентов, и не больше одной
    romWishes: true,      // тайные мечты о них двоих всплывают
    romWishChance: 6,
    romGuard: true,       // сторож «никогда» романтики под постом
    romBy: 'deep',        // кто пишет романтику (машина, сбор, «как у него»): 'deep' — умная модель Life, '18' — профиль Грока
    file: 'buduar.json',
};
/** 0.3 убрал: свои режимы с Летописцем (modesAuto), 🌐 Общее (commonOn/commonMax — теперь Правила сцены Life), строку под постом (indMode/indRolls), плавающую 🌹 (fab/fabPos). */
const GONE = ['modesAuto', 'commonOn', 'commonMax', 'indMode', 'indRolls', 'fab', 'fabPos', 'gestureChance'];
export function cfgFix(s) {
    for (const [k, v] of Object.entries(DEF)) if (s[k] === undefined) s[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    for (const k of GONE) delete s[k];
    return s;
}

// ───────────── данные ─────────────

export const emptyData = () => ({ v: 4, profiles: {}, fantasies: [], dreams: [], modes: MODES0.map(m => ({ ...m, life: [...m.life], factory: true })), common: [], rules: [], tags: [], kin: {}, at: 0 });

export function fixData(d) {
    const out = d && typeof d === 'object' ? d : emptyData();
    if (!out.profiles || typeof out.profiles !== 'object') out.profiles = {};
    out.fantasies = arr(out.fantasies).map(fixFantasy).filter(Boolean);
    out.dreams = arr(out.dreams).map(fixFantasy).filter(Boolean);   // 0.4: её мечты романтики на потом
    out.modes = fixModes(out.modes);
    out.common = arr(out.common).map(fixCommon).filter(Boolean);
    out.rules = fixRules(out.rules);   // 0.6: правила в сексе — одни на всех
    // 0.6.1: родня из «Семьи» Life по чатам — чтобы в чате другой эпохи, где родословной нет, отец не стал парой
    if (!out.kin || typeof out.kin !== 'object' || Array.isArray(out.kin)) out.kin = {};
    out.tags = fixTags(out.tags);
    const tagIds = new Set(out.tags.map(t => t.id));
    const modeIds = new Set(out.modes.map(m => m.id));
    for (const [k, p] of Object.entries(out.profiles)) {
        const q = fixProfile(p, k, p?.name || k);
        q.tags = q.tags.filter(id => tagIds.has(id));
        for (const x of q.kinks) { x.tags = x.tags.filter(id => tagIds.has(id)); x.modes = x.modes.filter(id => modeIds.has(id)); }
        for (const x of q.romance.cards) x.tags = x.tags.filter(id => tagIds.has(id));
        for (const id of Object.keys(q.modeNotes)) if (!modeIds.has(id)) delete q.modeNotes[id];
        out.profiles[k] = q;
    }
    // 0.3: «🌐 Общее» переезжает в Life → Правила сцены (index.js, когда Life отдаёт rules.add); до переезда лежит как было
    for (const c of out.common) { c.modes = c.modes.filter(id => modeIds.has(id)); c.tags = c.tags.filter(id => tagIds.has(id)); }
    out.v = 4;
    return out;
}

// ───────────── вайбы, теги (0.2 — «режимы»; 0.3 — горят по Life) ─────────────

export const isModeId = (id) => MODES0.some(m => m.id === id) || /^m[a-z0-9]{3,24}$/.test(String(id || ''));
const LIFE_RE = /^(st|beh):[a-z]{2,16}$/;
/** Сигналы Life по словам (свой режим Character Chemistry, вайб 0.2 со своим условием). */
export function guessLife(text) {
    const out = [];
    for (const [re, ids] of LIFE_WORDS) if (re.test(String(text || ''))) for (const id of ids) if (!out.includes(id)) out.push(id);
    return out.slice(0, 4);
}
export function fixMode(m0) {
    const m = m0 && typeof m0 === 'object' ? m0 : null;
    if (!m || !isModeId(m.id)) return null;
    const f = MODES0.find(x => x.id === m.id);
    // 0.2 → 0.3: своего условия и «включает Летописец» больше нет — вайб горит по Life; у старого своего — угадать по словам
    const life = Array.isArray(m.life) ? arr(m.life).map(v => str(v)).filter(v => LIFE_RE.test(v)) : f ? [...f.life] : guessLife(`${m.name || ''} ${m.cond || ''}`);
    return { id: m.id, name: str(m.name, 40) || f?.name || 'Вайб', ico: str(m.ico, 4) || f?.ico || '✦', life: [...new Set(life)].slice(0, 12), factory: !!f };
}
/** Свои вайбы + заводские (их нельзя удалить, только поправить или вернуть как было). */
export function fixModes(list) {
    const out = [];
    for (const m of arr(Array.isArray(list) ? list : MODES0)) { const x = fixMode(m); if (x && !out.some(y => y.id === x.id)) out.push(x); }
    for (const f of [...MODES0].reverse()) if (!out.some(y => y.id === f.id)) out.unshift({ ...f, life: [...f.life], factory: true });
    return out;
}
export const modeById = (data, id) => arr(data?.modes).find(m => m.id === id) || null;
export const newModeId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/**
 * Что Life знает о нём сейчас → сигналы: состояние из «Внутри» (st:…) и «Поведение на сцену» (beh:…, уровень > 0).
 * st — { id } | null, beh — { id: уровень }.
 */
export function lifeSignals(st, beh) {
    const out = [];
    if (st?.id) out.push(`st:${st.id}`);
    for (const [id, l] of Object.entries(beh && typeof beh === 'object' ? beh : {})) if (Number(l) > 0) out.push(`beh:${id}`);
    return out;
}
/** Какие вайбы горят у человека: те, к чьим сигналам Life сейчас подходит хоть один. → [id] */
export const vibesOf = (defs, sig) => arr(defs).filter(m => arr(m.life).some(x => arr(sig).includes(x))).map(m => m.id);

export function fixCommon(x0) {
    const x = typeof x0 === 'string' ? { text: x0 } : x0;
    if (!x || typeof x !== 'object' || !(txt(x.text) || str(x.name))) return null;
    return {
        id: str(x.id) || uid('c'), name: str(x.name, 80) || str(x.text, 40), text: txt(x.text), on: x.on !== false,
        power: clamp(Math.round(num(x.power, 3)), 1, 5), chance: clamp(Math.round(num(x.chance, 60)), 0, 100),
        phases: arr(x.phases).filter(v => PHASES.some(p => p[0] === v)), modes: arr(x.modes).map(v => str(v)).filter(Boolean),
        tags: arr(x.tags).map(v => str(v)).filter(Boolean), src: str(x.src) || 'hand', at: num(x.at, Date.now()),
    };
}
export function fixTags(list) {
    const out = [];
    for (const t of arr(list)) {
        const name = str(t?.name, 40);
        if (!name || out.some(x => norm(x.name) === norm(name))) continue;
        out.push({ id: str(t.id) || uid('t'), name, color: /^#[0-9a-f]{6}$/i.test(String(t.color)) ? String(t.color).toLowerCase() : TAG_COLORS[out.length % TAG_COLORS.length] });
    }
    return out;
}
export function addTag(data, name, color = '') {
    const n = str(name, 40);
    if (!n) return null;
    const have = data.tags.find(t => norm(t.name) === norm(n));
    if (have) return have;
    const t = { id: uid('t'), name: n, color: /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : TAG_COLORS[data.tags.length % TAG_COLORS.length] };
    data.tags.push(t);
    return t;
}
/** Тег убран — уходит и из профилей, фетишей, общих. */
export function dropTag(data, id) {
    data.tags = data.tags.filter(t => t.id !== id);
    for (const p of Object.values(data.profiles)) { p.tags = p.tags.filter(x => x !== id); for (const k of p.kinks) k.tags = k.tags.filter(x => x !== id); for (const k of p.romance.cards) k.tags = k.tags.filter(x => x !== id); }
    for (const c of data.common) c.tags = c.tags.filter(x => x !== id);
}
/** Вайб убран (свой) — уходит из фетишей, общих, заметок профилей; заводской — только возвращается как было. */
export function dropMode(data, id) {
    const m = modeById(data, id);
    if (!m) return false;
    if (m.factory) { const f = MODES0.find(x => x.id === id); Object.assign(m, { ...f, life: [...f.life] }); return true; }
    data.modes = data.modes.filter(x => x.id !== id);
    for (const p of Object.values(data.profiles)) { for (const k of p.kinks) k.modes = k.modes.filter(x => x !== id); delete p.modeNotes[id]; }
    for (const c of data.common) c.modes = c.modes.filter(x => x !== id);
    return true;
}

/** Поиск по фетишам: имя, текст, описание каталога, образцы, теги. */
export function kinkMatch(k, q, tags = []) {
    const s = norm(q);
    if (!s) return true;
    const hay = norm([k.name, k.text, catKink(k.k)?.d || '', k.ex.join(' '), ...arr(tags).filter(t => k.tags.includes(t.id)).map(t => t.name)].join(' '));
    return s.split(' ').every(w => hay.includes(w));
}

export const nk = (name) => norm(name);   // ключ партнёра в статусах

export function newProfile(key, name) {
    return fixProfile({}, key, name);
}

export function fixProfile(p0, key, name) {
    const p = p0 && typeof p0 === 'object' ? p0 : {};
    const b = p.base && typeof p.base === 'object' ? p.base : {};
    const w = b.words && typeof b.words === 'object' ? b.words : {};
    const l = b.libido && typeof b.libido === 'object' ? b.libido : {};
    return {
        key: str(p.key) || key,
        name: str(p.name) || name || key,
        base: {
            style: styleById(b.style) ? b.style : 'free',
            note: txt(b.note),
            hard: arr(b.hard).map(fixLimit).filter(Boolean),
            soft: arr(b.soft).map(fixSoft).filter(Boolean),
            after: txt(b.after),
            cold: txt(b.cold),
            bodyNote: txt(b.bodyNote),
            words: { call: txt(w.call), never: txt(w.never), lang: txt(w.lang) },
            libido: { lvl: clamp(Math.round(num(l.lvl, 3)), 1, 5), note: txt(l.note) },
            exp: txt(b.exp),
            // 0.5: тело к телу — размер, теснота, первый раз (fit.js)
            fit: fixFit(b.fit),
        },
        kinks: arr(p.kinks).map(fixKink).filter(Boolean),
        // 0.4: романтика — своя основа, карточки, мечты (жесты 0.3 переехали в карточки, id те же)
        romance: fixRomance(p.romance),
        wishes: arr(p.wishes).map(fixWish).filter(Boolean),
        // 0.2: свой лимит фетишей за ответ (null — общий; 0 — кубик молчит, идёт только взведённое в пульте), теги,
        // свой аватар (для тех, у кого нет карточки), режимы у него: своё условие и «как это у него»
        max: p.max === null || p.max === undefined || p.max === '' ? null : clamp(Math.round(num(p.max, 2)), 0, 9),
        tags: arr(p.tags).map(x => str(x)).filter(Boolean),
        ava: typeof p.ava === 'string' && p.ava.length <= 200000 && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(p.ava) ? p.ava : '',
        modeNotes: fixModeNotes(p.modeNotes),
        // 0.6.1: пара — её выбор (имя, '-' — никого, '' — сам), пара по Life из чатов этой эпохи, под кого собран текст ('-' — ни под кого);
        // pre — собран до 0.6.1, когда парой ставился первый по списку; minor — в своей эпохе младше 18: профиля для Будуара нет
        mate: str(p.mate, 80),
        mateSeen: str(p.mateSeen, 80),
        forWho: str(p.forWho, 80),
        pre: p.forWho === undefined ? madeByModel(p) : !!p.pre,
        minor: !!p.minor,
        at: num(p.at, Date.now()),
    };
}
function fixModeNotes(o) {
    const out = {};
    if (!o || typeof o !== 'object') return out;
    for (const [id, v] of Object.entries(o)) {
        if (!isModeId(id) || !v || typeof v !== 'object') continue;
        const x = { cond: txt(v.cond), note: txt(v.note) };
        if (x.cond || x.note) out[id] = x;
    }
    return out;
}

function fixLimit(h) {
    if (typeof h === 'string') h = limitById(h) ? { k: h } : { t: h };
    if (!h || typeof h !== 'object') return null;
    const c = limitById(h.k);
    const t = txt(h.t) || c?.name || '';
    if (!t && !c) return null;
    return { id: str(h.id) || uid('h'), k: c ? c.id : '', t };
}
const sameSoft = (a, b) => { const x = norm(a.t); const y = norm(b.t); return similar(a.t, b.t) >= 0.5 || (!!x && !!y && (x.startsWith(y) || y.startsWith(x))); };
function fixSoft(x) {
    if (typeof x === 'string') x = { t: x };
    if (!x || typeof x !== 'object' || !txt(x.t)) return null;
    return { id: str(x.id) || uid('s'), t: txt(x.t), cond: txt(x.cond) };
}
function fixWish(x) {
    if (typeof x === 'string') x = { t: x };
    if (!x || typeof x !== 'object' || !txt(x.t)) return null;
    return { id: str(x.id) || uid('w'), t: txt(x.t), hidden: x.hidden !== false, voiced: !!x.voiced, mes: Number.isFinite(x.mes) ? x.mes : null };
}
function fixFantasy(x) {
    if (typeof x === 'string') x = { t: x };
    if (!x || typeof x !== 'object' || !txt(x.t)) return null;
    return { id: str(x.id) || uid('f'), t: txt(x.t), who: arr(x.who).map(x => str(x)).filter(Boolean), where: txt(x.where), done: !!x.done };
}

/** ⭐ Образец к фетишу или жесту: свежий — первым, без повторов, не больше 8. */
export function addEx(list, t) {
    const s = txt(t);
    if (!s) return arr(list).slice(0, 8);
    return [s, ...arr(list).filter(x => norm(x) !== norm(s))].slice(0, 8);
}

/** Образец в промпт — до n знаков, по концу фразы (абзац из поста бывает длинным). */
export function cutEx(t, n = 420) {
    const s = txt(t).replace(/\s*\n+\s*/g, ' ');
    if (s.length <= n) return s;
    const cut = s.slice(0, n);
    let end = -1;
    for (const m of cut.matchAll(/[.!?…]+["»”)]*(?=\s)/g)) end = m.index + m[0].length;
    if (end > n * 0.4) return cut.slice(0, end).trim();
    return `${cut.replace(/\s+\S*$/, '').trim()}…`;
}

export function fixKink(k0) {
    const k = k0 && typeof k0 === 'object' ? k0 : null;
    if (!k) return null;
    const c = catKink(k.k);
    const name = str(k.name) || c?.name || '';
    if (!name) return null;
    const w = k.with && typeof k.with === 'object' ? k.with : {};
    const sw = k.seenWith && typeof k.seenWith === 'object' ? k.seenWith : {};
    return {
        id: str(k.id) || uid('k'),
        k: c ? c.id : '',
        name,
        cat: str(k.cat) || c?.cat || 'own',
        state: ['yes', 'maybe', 'fantasy', 'no'].includes(k.state) ? k.state : 'yes',
        power: clamp(Math.round(num(k.power, 3)), 1, 5),
        chance: clamp(Math.round(num(k.chance, 50)), 0, 100),
        role: ['gives', 'gets', 'both'].includes(k.role) ? k.role : 'both',
        phases: arr(k.phases).filter(x => PHASES.some(p => p[0] === x)),
        tones: arr(k.tones).filter(x => TONES.some(t => t[0] === x)),
        outside: !!k.outside,
        trust: clamp(Math.round(num(k.trust, 0)), 0, 100),
        text: txt(k.text),
        ex: arr(k.ex).map(txt).filter(Boolean).slice(0, 8),
        with: Object.fromEntries(Object.entries(w).filter(([, v]) => ['never', 'once', 'usual'].includes(v))),
        seenWith: Object.fromEntries(Object.entries(sw).map(([n, v]) => [n, Math.max(0, Math.round(num(v, 0)))])),
        on: k.on !== false,                                      // ⏸ пауза: лежит в профиле, но кубик его не трогает
        modes: arr(k.modes).map(x => str(x)).filter(Boolean),  // режимы вне постели, в которых он к месту (флирт, искра, свои)
        tags: arr(k.tags).map(x => str(x)).filter(Boolean),
        src: str(k.src) || 'hand',
        at: num(k.at, Date.now()),
    };
}

// ───────────── правки профиля ─────────────

export function addFromCatalog(p, id, extra = {}) {
    const c = catKink(id);
    if (!c) return null;
    const have = p.kinks.find(x => x.k === id);
    if (have) return have;
    const k = fixKink({ k: id, name: c.name, cat: c.cat, outside: !!c.out, ...extra });
    p.kinks.push(k);
    return k;
}
export function addCustom(p, name, extra = {}) {
    const n = str(name);
    if (!n) return null;
    const have = p.kinks.find(x => norm(x.name) === norm(n));
    if (have) return have;
    const k = fixKink({ name: n, cat: 'own', ...extra });
    p.kinks.push(k);
    return k;
}
export function addLimit(p, kOrText) {
    const c = limitById(kOrText);
    if (c && p.base.hard.some(h => h.k === c.id)) return null;
    if (!c && p.base.hard.some(h => norm(h.t) === norm(kOrText))) return null;
    const h = fixLimit(c ? { k: c.id } : { t: kOrText });
    if (h) p.base.hard.push(h);
    return h;
}
export function applyPreset(p, id) {
    const pr = presetById(id);
    if (!pr) return false;
    p.base.style = pr.style;
    for (const k of pr.hard) addLimit(p, k);
    for (const s of pr.soft) { const x = fixSoft(s); if (!p.base.soft.some(y => sameSoft(y, x))) p.base.soft.push(x); }
    if (pr.after && !p.base.after) p.base.after = pr.after;
    return true;
}
export function copyProfile(src, key, name) {
    const p = fixProfile(JSON.parse(JSON.stringify(src)), key, name);
    p.key = key;
    p.name = name;
    for (const k of p.kinks) { k.with = {}; k.seenWith = {}; }
    for (const w of p.wishes) { w.voiced = false; w.mes = null; }
    resetRomance(p.romance);
    p.mate = '';       // с кем он в другой эпохе — там и видно
    p.mateSeen = '';
    p.minor = false;
    return p;
}

// ───────────── фазы, статусы, химия ─────────────

/** Где сейчас сцена: прелюдия / процесс / пик / после / вне постели. mood — Life moodNow, heat — { live, phase }. */
export function phaseNow(mood, heat) {
    if (heat?.live && heat.phase) return heat.phase === 'glow' ? 'after' : (PHASES.some(p => p[0] === heat.phase) ? heat.phase : 'act');
    if (mood?.after) return 'after';
    if (mood?.intimOn) return 'act';
    if (Number(mood?.intimLevel) >= 1) return 'fore';
    return 'out';
}

/** Фазы фетиша: свои; пусто — по каталогу; пусто и привязан к режимам — только в режимах (0.2). */
export const kinkPhases = (k) => (k.phases.length ? k.phases : arr(k.modes).length ? [] : (catKink(k.k)?.ph || ['fore', 'act']));

export function partnerKink(pp, k) {
    if (!pp) return null;
    return pp.kinks.find(x => (k.k && x.k === k.k) || norm(x.name) === norm(k.name)) || null;
}

/** Статус фетиша с этим человеком: never / once / usual. По умолчанию «да» — их обычное, «фантазия» — не пробовали. */
export function withStatus(k, partnerName) {
    const v = partnerName ? k.with?.[nk(partnerName)] : '';
    if (v) return v;
    return k.state === 'fantasy' ? 'never' : 'usual';
}

/** Можно ли этот фетиш сейчас и почему нет. cx: { phase, tone, partner: { name, p }, trust, scene: { focus[], off[], first } } */
export function eligible(p, k, cx) {
    if (k.state === 'no') return { ok: false, why: 'нет' };
    if (k.on === false) return { ok: false, why: 'на паузе' };
    const sc = cx.scene || {};
    if (arr(sc.off).includes(k.id)) return { ok: false, why: 'сегодня нет' };
    const focus = arr(sc.focus).includes(k.id);
    const first = sc.first?.kid === k.id;
    const phs = kinkPhases(k);
    // phase 'mode' — человек вне постели, и у него горит вайб (по Life): годится только привязанное к этим вайбам
    if (cx.phase === 'mode') { if (!arr(k.modes).some(m => arr(cx.modes).includes(m))) return { ok: false, why: 'не этот вайб' }; }
    else if (cx.phase === 'out') { if (!k.outside && !phs.includes('out')) return { ok: false, why: 'не вне постели' }; }
    else if (!focus && !first && !phs.includes(cx.phase)) return { ok: false, why: 'не та фаза' };
    if (cx.phase !== 'mode' && !focus && !first && cx.tone && k.tones.length && !k.tones.includes(cx.tone)) return { ok: false, why: 'не тот оттенок' };
    if (k.trust && Number.isFinite(cx.trust) && cx.trust < k.trust) return { ok: false, why: `доверие ${cx.trust} < ${k.trust}` };
    const lim = catKink(k.k)?.lim;
    if (lim && p.base.hard.some(h => h.k === lim)) return { ok: false, why: 'своя граница' };
    const pp = cx.partner?.p || null;
    const pk = partnerKink(pp, k);
    if (pk?.state === 'no') return { ok: false, why: `у ${short(pp.name)} — нет` };
    if (lim && pp?.base.hard.some(h => h.k === lim)) return { ok: false, why: `граница ${short(pp.name)}` };
    const st = withStatus(k, cx.partner?.name);
    if (st === 'never' && !first) return { ok: false, why: 'ещё не пробовали' };
    return { ok: true, focus, first, st, maybe: k.state === 'maybe' || pk?.state === 'maybe', pk };
}

/** Желание живое: уровень 1–5 и что его двигает (тело сегодня). facts: { pregWeek, hurt, stones, sleep } */
export function libidoNow(p, facts = {}) {
    let v = p.base.libido.lvl;
    const why = [];
    const w = num(facts.pregWeek, 0);
    if (w >= 1 && w < 13) { v -= 1; why.push('первый триместр — тошнота и усталость'); }
    else if (w >= 13 && w < 28) { v += 1; why.push('второй триместр — желание сильнее'); }
    else if (w >= 28) { v -= 1; why.push('поздний срок — тяжело и неудобно'); }
    if (num(facts.hurt, 0) >= 3) { v -= 2; why.push('свежая тяжёлая рана'); } else if (num(facts.hurt, 0) >= 2) { v -= 1; why.push('болит рана'); }
    if (num(facts.stones, 0) >= 2) { v -= 1; why.push('приступ Камней'); }
    if (num(facts.sleep, 0) >= 2) { v -= 1; why.push('не выспался'); }
    return { lvl: clamp(v, 1, 5), why };
}
const LIB_WORDS = ['', 'почти нет', 'слабое', 'обычное', 'сильное', 'очень сильное'];
function libidoLine(p, facts) {
    const l = libidoNow(p, facts);
    if (l.lvl === 3 && !l.why.length && !p.base.libido.note) return '';
    return `желание сейчас — ${LIB_WORDS[l.lvl]}${l.why.length ? ` (${l.why.join(', ')})` : ''}${p.base.libido.note ? `; ${p.base.libido.note}` : ''}`;
}

/** Броски по фетишам: код решает, что всплывёт. Фокус из пульта — без броска. */
export function rollFor(p, cx, rng = Math.random, s = DEF) {
    const all = [];
    const lib = libidoNow(p, cx.facts).lvl;
    for (const k of p.kinks) {
        const e = eligible(p, k, cx);
        if (!e.ok) continue;
        let ch = k.chance;
        if (e.maybe) ch = Math.round(ch * 0.5);
        ch += (lib - 3) * 6;
        ch += num(cx.scene?.adj?.[k.id], 0) * 10;
        ch = clamp(ch, 0, 100);
        const roll = Math.floor(rng() * 100) + 1;
        all.push({ k, e, roll, ch, hit: e.focus || e.first || roll <= ch });
    }
    // взведённое в пульте (фокус, «впервые») идёт всегда; кубик добирает до лимита — свой у профиля или общий
    const lim = limitOf(p, s);
    const forced = all.filter(x => x.hit && (x.e.focus || x.e.first)).sort((a, b) => b.k.power - a.k.power);
    let rest = all.filter(x => x.hit && !x.e.focus && !x.e.first);
    if (s.pickBy === 'fair') {
        rest = rest.slice();
        for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    } else rest.sort((a, b) => (b.k.power - a.k.power) || (a.roll - b.roll));
    return { all, pick: [...forced, ...rest].slice(0, Math.max(lim, forced.length)), lim };
}
/** Лимит фетишей за ответ: свой у профиля (0…9) или общий из ⚙. */
export const limitOf = (p, s = DEF) => (p?.max === null || p?.max === undefined ? clamp(Math.round(num(s.focusMax, 2)), 1, 9) : clamp(Math.round(num(p.max, 2)), 0, 9));

const unq = (t) => String(t || '').trim().replace(/^[«"“„']+|[»"”']+$/g, '');
function roleText(k, nm, pn) {
    if (!pn) return k.role === 'gets' ? 'принимает' : k.role === 'gives' ? 'делает' : 'взаимно';
    return k.role === 'gives' ? `${nm} → ${pn}` : k.role === 'gets' ? `${pn} → ${nm}` : 'взаимно';
}
function kinkLine(x, P, pr, scene) {
    const k = x.k;
    const nm = short(P.name);
    const pn = pr ? short(pr.name) : '';
    const pw = clamp(k.power + num(scene?.adj?.[k.id], 0), 1, 5);
    const what = k.text || catKink(k.k)?.d || k.name;
    const st = x.e.st === 'once' ? ' (у них это было однажды — уже без неловкости первого раза, но и не привычка)' : '';
    const mb = x.e.maybe ? ` (осторожно: «может быть»${x.e.pk?.state === 'maybe' && pn ? ` у ${pn}` : ''} — только если откликнется)` : '';
    const ex = k.ex.length ? ` Как звучит: «${unq(cutEx(k.ex[Math.floor(Math.abs(x.roll) % k.ex.length)]))}»` : '';
    return `${nm} — ${k.name} (${roleText(k, nm, pn)}, ${POWER_WORDS[pw]}): ${what}${st}${mb}.${ex}`;
}

function limitsOf(p, trig, s) {
    const out = p.base.hard.map(h => limitById(h.k)?.d || h.t).filter(Boolean);
    if (s.trig !== false) for (const t of arr(trig)) out.push(`не задевать триггер — ${t}`);
    return [...new Set(out)];
}

function weighted(list, w, rng) {
    const tot = list.reduce((a, x) => a + Math.max(1, w(x)), 0);
    let r = rng() * tot;
    for (const x of list) { r -= Math.max(1, w(x)); if (r <= 0) return x; }
    return list[list.length - 1] || null;
}

/**
 * Заметка модели. I: { people: [{ key, name, user, p, partner: { name, p } | null, together — пара в этой сцене, mute, vibes: [id вайбов, что горят по Life] }],
 * mood, heat, scene, body: { имя: [строки] }, facts: { имя: { pregWeek, hurt, stones, sleep } }, trig: { имя: [строки] }, trust(a, b),
 * where ('home'|'public'|'apart'), rng, settings, fantasies, modes (определения вайбов), rules (0.6: правила в сексе), userName }.
 * scene.go — секса ещё нет, но её пост к нему ведёт: границы и правила уходят уже в этот ответ, а не со следующего.
 * Возвращает { life, end, rules: { text, n }, rolls, phase, modes }: life — в заметку Life, end — границы в конец промпта,
 * rules — правила, после всех границ; modes — у кого какие вайбы горели (что модель знала от Будуара).
 */
export function buildPrompt(I) {
    const s = { ...DEF, ...(I.settings || {}) };
    const rng = I.rng || Math.random;
    const ph = phaseNow(I.mood, I.heat);
    const hot = ph !== 'out';
    const bond = !!I.mood?.bondOn;
    const sc = I.scene || {};
    const soon = !hot && !!sc.go;
    const life = [];
    const end = [];
    const rolls = {};
    const active = {};
    const defs = arr(I.modes);
    for (const P of arr(I.people)) {
        const p = P.p;
        if (!p) continue;
        const nm = short(P.name);
        const say = (t) => life.push(String(t).replace(/\{\{char\}\}/gi, nm));
        const pr = P.partner || null;
        const pn = pr ? short(pr.name) : '';
        let trust = null;
        try { const t = pr ? I.trust?.(P.name, pr.name) : null; trust = Number.isFinite(t) ? t : null; } catch { trust = null; }
        // границы — всегда, даже у того, кого она приглушила в этом чате
        const lim = hot || soon ? limitsOf(p, I.trig?.[P.name], s) : [];
        if (lim.length) end.push(`${nm} (ни он сам, ни с ним) — НИКОГДА: ${lim.join('; ')}`);
        const cx = {
            phase: ph, tone: I.mood?.tone || '', partner: pr ? { name: pr.name, p: pr.p || null } : null, trust, facts: I.facts?.[P.name],
            scene: { focus: arr(sc.focus?.[p.key]), off: arr(sc.off?.[p.key]), adj: sc.adj || {}, first: sc.first?.key === p.key ? sc.first : null },
        };
        if (hot) {
            if (!P.mute) {
                const bits = [];
                const st = styleById(p.base.style);
                if (st?.d && !I.mood?.toneManual) bits.push(`в постели по умолчанию — ${st.d}`);
                if (p.base.note) bits.push(p.base.note);
                const soft = p.base.soft;
                if (soft.length) bits.push(`только если: ${soft.map(x => `${x.t} — ${x.cond || 'только по прямой просьбе'}${arr(sc.lift).includes(x.id) ? ' (попросили прямо — сейчас можно)' : ''}`).join('; ')}`);
                const body = [p.base.bodyNote, ...(s.body ? arr(I.body?.[P.name]) : [])].filter(Boolean);
                if (body.length) bits.push(`тело: ${body.join('; ')}`);
                const w = p.base.words;
                const wl = [w.call && `зовёт ${pn || 'партнёра'}: ${w.call}`, w.never && `никогда не скажет: ${w.never}`, w.lang && `язык: ${w.lang}`].filter(Boolean);
                if (wl.length) bits.push(`слова — ${wl.join('; ')}`);
                const lib = libidoLine(p, I.facts?.[P.name]);
                if (lib) bits.push(lib);
                if (p.base.cold) bits.push(`гасит желание: ${p.base.cold}`);
                if (ph === 'after' && p.base.after) bits.push(`после ему нужно: ${p.base.after}`);
                if (bits.length) say(`[Будуар — ${nm}: ${bits.join('. ')}.]`);
                const r = rollFor(p, cx, rng, s);
                rolls[p.key] = r;
                const firstK = cx.scene.first ? p.kinks.find(k => k.id === cx.scene.first.kid) : null;
                const pick = r.pick.filter(x => x.k !== firstK);
                if (pick.length) say(`[Будуар — к месту в этом ответе (выпало на кубике): ${pick.map(x => kinkLine(x, P, pr, sc)).join(' | ')}. Вплетай действиями, телом и подтекстом; слово «фетиш» не называй. Каждое — только у того, чьё: не переносить на других и не приписывать {{user}}.]`);
                if (firstK) say(`[Будуар — впервые у ${nm}${pn ? ` и ${pn}` : ''}: ${firstK.name} — ${firstK.text || catKink(firstK.k)?.d || ''}. Раньше у них такого не было: проговорить, спросить «так нормально?», неловко и бережно; доверие важнее техники; «стоп» — значит стоп.]`);
            }
        } else if (!P.mute) {
            // вайбы человека вне постели (флирт, искра, свои) — горят по Life: состояние «Внутри» и «Поведение на сцену».
            // Само состояние модели уже сказал Life — тут только его: «как это у него» и привязанные фетиши кубиком
            const mds = s.modesOn !== false ? arr(P.vibes).map(id => defs.find(m => m.id === id)).filter(Boolean) : [];
            let modeSaid = false;
            if (mds.length) {
                const ids = mds.map(m => m.id);
                const r = rollFor(p, { ...cx, phase: 'mode', modes: ids }, rng, s);
                rolls[p.key] = r;
                const notes = mds.map(m => p.modeNotes?.[m.id]?.note ? `${m.name.toLowerCase()} — ${p.modeNotes[m.id].note}` : '').filter(Boolean);
                const bits = [];
                if (notes.length) bits.push(`как это у него: ${notes.join('; ')}`);
                if (r.pick.length) bits.push(`к месту (кубик): ${r.pick.map(x => kinkLine(x, P, pr, sc)).join(' | ')}`);
                if (bits.length) { say(`[Будуар — ${nm} сейчас: ${mds.map(m => m.name.toLowerCase()).join(', ')}. ${bits.join('. ')}. Видно весь ответ — в мыслях, взгляде, руках и словах; само название не пиши и на других не переноси.]`); active[p.key] = ids; }
                modeSaid = bits.length > 0;   // ничего своего к вайбу — намёк вне постели идёт как обычно
            }
            // 0.4: как он любит вне постели (языки, жесты, растапливает/ранит) — это романтика (rcore.js); в сцене на чувствах
            // эротических намёков нет
            if (!bond) {
                if (s.outside && !modeSaid) {
                    const r = rollFor(p, { ...cx, phase: 'out' }, rng, s);
                    rolls[p.key] = r;
                    const can = r.all.filter(x => x.e.ok);
                    if (can.length && Math.floor(rng() * 100) + 1 <= num(s.outsideChance, 15)) {
                        const x = weighted(can, y => y.ch, rng);
                        r.hint = x;
                        say(`[Будуар — вне постели, намёком (кубик): ${nm} — ${x.k.name}: ${x.k.text || catKink(x.k.k)?.d || ''}. Только деталью, взглядом, словом или жестом — без секса, сцена идёт своим ходом.]`);
                    }
                }
            }
        }
        if (s.wishes && pr && P.together !== false && !P.mute) {
            const hid = p.wishes.filter(x => x.hidden && !x.voiced);
            if (hid.length && (bond || !hot) && Math.floor(rng() * 100) + 1 <= num(s.wishChance, 6)) {
                const wsh = hid[Math.floor(rng() * hid.length)];
                say(`[Будуар — тайное желание ${nm} (${pn} не знает): ${wsh.t}. Может проговориться краем, выдать себя взглядом или полусловом — только если момент сам подводит; не объявлять и не раскрывать целиком.]`);
            }
        }
    }
    for (const id of arr(sc.cue)) {
        const f = arr(I.fantasies).find(x => x.id === id);
        if (f) life.push(`[Будуар — её фантазия, сейчас к месту: ${f.t}. Предложи это как возможность внутри сцены — не навязывай и не объявляй; решает она.]`);
    }
    const endText = end.length ? `[Границы (Будуар) — нарушать нельзя, даже если сцена тянет: ${end.join(' | ')}. Не «проверять» и не обходить намёком; если сцена идёт туда — персонаж выбирает другое, без объяснений вслух.]` : '';
    const un = short(I.userName || '') || 'она';
    const mac = (t) => t.replace(/\{\{user\}\}/gi, un);
    // 0.6: правила в сексе — и у приглушённых тоже: они про сцену, а не про человека
    const him = arr(I.people).find(P => !P.user);
    const rules = s.rulesOn !== false && (hot || soon) ? rulesNote(I.rules, { names: arr(I.people).map(P => P.name), userName: I.userName, charName: him?.name || '', soon }) : { text: '', n: 0 };
    return { life: mac(life.join('\n')), end: mac(endText), rules, rolls, phase: ph, modes: active };
}

/**
 * 0.3 — «🌐 Общее» → правило Life «Правила сцены» (там теперь есть 🎲 шанс и «всегда — без сверки»).
 * Фазы и вайбы → «когда» словами (Летописец сверит с её постом); пусто — «всегда». Сила 1–5 → приоритет 1–3.
 */
const PH_WORDS = { out: 'вне постели', fore: 'прелюдия', act: 'секс', peak: 'пик, оргазм', after: 'сразу после секса' };
export function commonRule(c, defs = []) {
    const x = fixCommon(c);
    if (!x?.text) return null;
    const when = [
        x.phases.length ? `в сцене близости: ${x.phases.map(v => PH_WORDS[v] || v).join(' или ')}` : '',
        x.modes.length ? `кто-то в сцене — ${x.modes.map(id => arr(defs).find(m => m.id === id)?.name?.toLowerCase() || id).join(' или ')}` : '',
    ].filter(Boolean).join('; или ');
    return { name: x.name, hint: x.text, when, always: !when, chance: x.chance, prio: x.power <= 2 ? 1 : x.power >= 4 ? 3 : 2, off: !x.on, src: 'buduar' };
}

// ───────────── колпак на оттенок Life ─────────────

/**
 * Летописец Life сам метит оттенок секса: модель раз написала грубо → «жёстко» → следующий ответ получает «жёстко».
 * Колпак: авто-оттенок rough/angry, если основа кого-то в сцене против, меняется на стиль основы. Ручной её выбор — главнее.
 */
export function capTone(tone, { manual = false, people = [], scene = {}, settings = DEF } = {}) {
    if (!tone || manual || settings.cap === false || !ROUGH_TONES.includes(tone)) return tone;
    for (const P of people) {
        const b = P?.p?.base;
        if (!b) continue;
        const forbid = b.hard.some(h => h.k === 'rough' || h.k === 'pain') || (b.style && b.style !== 'free');
        if (!forbid) continue;
        if (b.soft.some(x => arr(scene.lift).includes(x.id))) continue;
        return styleById(b.style)?.tone || 'passion';
    }
    return tone;
}

// ───────────── сторож границ ─────────────

export const GUARD_RULE = `
bd — Будуар, сверка поста: {"broke":[{"who":"чья граница нарушена — имя из списка","lim":"id границы из списка","q":"дословная цитата из поста с этим местом, 3–25 слов"}],"seen":[{"who":"имя","k":"id фетиша из списка"}],"rseen":[{"who":"имя","k":"id из списка «Романтика»"}],"voiced":["id тайного желания или мечты, если в посте оно высказано вслух или раскрыто"]}. broke — только явное нарушение «НИКОГДА» из списка ниже (рука на горле, пощёчина, крик на неё, сюсюканье…), не похожее и не намёк; seen — фетиши из списка, которые в посте реально были; rseen — романтические жесты из списка «Романтика», которые в посте правда случились (не намёк и не мысль); нечего — пустые списки.`;

/** Правило для Летописца; с «Правилами в сексе» — и как сверять их. */
export const guardRule = (rules) => (rules ? `${GUARD_RULE}${RULES_RULE}` : GUARD_RULE);

export function guardInput(people, rpeople = [], rules = []) {
    const lim = [];
    const kin = [];
    const wsh = [];
    const rg = rGuardInput(rpeople);
    for (const P of arr(people)) {
        const p = P.p;
        if (!p) continue;
        const nm = P.name;
        const hs = p.base.hard.map(h => `${h.id} — ${limitById(h.k)?.d || h.t}`);
        if (hs.length) lim.push(`${nm}: ${hs.join('; ')}`);
        const ks = p.kinks.filter(k => k.state !== 'no').map(k => `${k.id} — ${k.name}`);
        if (ks.length) kin.push(`${nm}: ${ks.join('; ')}`);
        const ws = p.wishes.filter(w => w.hidden && !w.voiced).map(w => `${w.id} — ${w.t}`);
        if (ws.length) wsh.push(`${nm}: ${ws.join('; ')}`);
    }
    lim.push(...rg.lim);
    wsh.push(...rg.wishes);
    const rl = rulesInput(rules, arr(people).map(P => P.name));
    if (!lim.length && !kin.length && !wsh.length && !rg.cards.length && !rl) return '';
    return ['Будуар (для поля bd):', lim.length ? `Границы «НИКОГДА»:\n${lim.join('\n')}` : '', rl, kin.length ? `Фетиши:\n${kin.join('\n')}` : '', rg.cards.length ? `Романтика:\n${rg.cards.join('\n')}` : '', wsh.length ? `Тайные желания и мечты:\n${wsh.join('\n')}` : ''].filter(Boolean).join('\n');
}

const plainLow = (t) => String(t || '').replace(/<[^>]+>/g, ' ').replace(/[*_~`]+/g, '').replace(/\s+/g, ' ').toLowerCase().replace(/ё/g, 'е');

/** Регекс-страховка: какие «никогда» из списков людей видно в тексте. → [{ who, lim, hid, q, src:'re' }] */
export function regexHits(text, people) {
    const raw = String(text || '').replace(/<[^>]+>/g, ' ').replace(/[*_~`]+/g, '').replace(/\s+/g, ' ');
    const low = raw.toLowerCase();
    const out = [];
    for (const P of arr(people)) {
        for (const h of arr(P.p?.base?.hard)) {
            const c = limitById(h.k);
            if (!c?.re) continue;
            for (const src of c.re) {
                let m = null;
                try { m = new RegExp(src, 'i').exec(low); } catch { m = null; }
                if (!m) continue;
                const at = m.index;
                const a = Math.max(0, raw.lastIndexOf(' ', Math.max(0, at - 40)));
                const b = Math.min(raw.length, raw.indexOf(' ', Math.min(raw.length - 1, at + m[0].length + 40)) + 1 || raw.length);
                out.push({ who: P.name, lim: c.name, hid: h.id, q: raw.slice(a, b).trim(), src: 're' });
                break;
            }
        }
    }
    return out;
}

/** Ответ Летописца + регекс → что записать. j — весь JSON Летописца. rpeople — у кого сейчас романтика (с партнёром в сцене), rules — правила в сексе. */
export function guardApply({ post, j, people, rpeople = [], rules = [], settings = DEF }) {
    const bd = j?.bd && typeof j.bd === 'object' ? j.bd : {};
    const low = plainLow(post);
    const byName = (n) => arr(people).find(P => norm(P.name) === norm(n) || short(P.name).toLowerCase() === String(n || '').toLowerCase()) || null;
    const broke = [];
    if (settings.guard !== false) {
        for (const x of arr(bd.broke).slice(0, 6)) {
            const P = byName(x?.who);
            const q = str(x?.q).replace(/^[«"“„]+|[»"”]+$/g, '');
            if (q.length < 6 || !low.includes(plainLow(q).slice(0, 24))) continue;
            // 0.6: пропущенное правило. Летописец сам пометил, что секса в посте нет (scene.intim 0) — значит, придирка
            const rl = arr(rules).find(y => y.id === x?.lim);
            if (rl) {
                if (settings.rulesOn !== false && settings.rulesGuard !== false && !(Number(j?.scene?.intim) === 0) && !broke.some(b => b.hid === rl.id)) broke.push({ who: P?.name || '', lim: ruleName(rl), t: rl.t, hid: rl.id, q, src: 'chron', kind: 'rule' });
                continue;
            }
            if (!P) continue;
            const h = P.p?.base?.hard?.find(y => y.id === x?.lim || y.k === x?.lim || norm(y.t) === norm(x?.lim));
            if (h) { broke.push({ who: P.name, lim: limitById(h.k)?.name || h.t, hid: h.id, q, src: 'chron' }); continue; }
            // 0.4: граница романтики — только у того, у кого романтика сейчас в игре
            const R = arr(rpeople).find(y => y.name === P.name);
            const rh = R?.p?.romance?.base?.hard?.find(y => y.id === x?.lim || y.k === x?.lim || norm(y.t) === norm(x?.lim));
            if (rh && settings.romGuard !== false) broke.push({ who: P.name, lim: rlimitById(rh.k)?.name || rh.t, hid: rh.id, q, src: 'chron', kind: 'rom' });
        }
        if (settings.guardRe !== false) {
            for (const r of regexHits(post, people)) if (!broke.some(b => b.hid === r.hid)) broke.push(r);
            if (settings.romGuard !== false) for (const r of rRegexHits(post, rpeople)) if (!broke.some(b => b.hid === r.hid)) broke.push(r);
        }
    }
    const seen = [];
    for (const x of arr(bd.seen).slice(0, 12)) {
        const P = byName(x?.who);
        const k = P?.p?.kinks?.find(y => y.id === x?.k);
        if (k) seen.push({ who: P.name, key: P.p.key, kid: k.id });
    }
    const rseen = [];
    for (const x of arr(bd.rseen).slice(0, 12)) {
        const P = arr(rpeople).find(y => norm(y.name) === norm(x?.who) || short(y.name).toLowerCase() === String(x?.who || '').toLowerCase());
        const k = P?.p?.romance?.cards?.find(y => y.id === x?.k);
        if (k) rseen.push({ who: P.name, key: P.p.key, cid: k.id });
    }
    const voiced = [];
    const rvoiced = [];
    for (const id of arr(bd.voiced).slice(0, 4)) {
        for (const P of arr(people)) { const w = P.p?.wishes?.find(y => y.id === id); if (w) voiced.push({ who: P.name, key: P.p.key, wid: w.id }); }
        for (const P of arr(rpeople)) { const w = P.p?.romance?.wishes?.find(y => y.id === id); if (w && !rvoiced.some(v => v.wid === w.id)) rvoiced.push({ who: P.name, key: P.p.key, wid: w.id }); }
    }
    return { broke, seen, rseen, voiced, rvoiced };
}

/** Ступени пары: увиденный фетиш двигает статус с партнёром. → [{ who, kink, from, to }] перемены. */
export function applySeen(data, seen, partnerOf, mes = null, journal = null) {
    const out = [];
    for (const x of arr(seen)) {
        const p = data.profiles[x.key];
        const k = p?.kinks.find(y => y.id === x.kid);
        const pn = partnerOf(x.who);
        if (!k || !pn) continue;
        const key = nk(pn);
        const prev = { with: k.with[key], seen: k.seenWith[key] };
        k.seenWith[key] = (k.seenWith[key] || 0) + 1;
        const was = withStatus(k, pn);
        let to = was;
        if (was === 'never') { to = 'once'; k.seenWith[key] = 1; }
        else if (was === 'once' && k.seenWith[key] >= 3) to = 'usual';
        if (to !== was) { k.with[key] = to; out.push({ who: x.who, kink: k.name, from: was, to, mes }); }
        else if (!k.with[key]) k.with[key] = was;
        journal?.push({ t: 'seen', who: x.who, key: x.key, kid: k.id, pk: key, name: k.name, from: was, to, prev, next: { with: k.with[key], seen: k.seenWith[key] } });
    }
    return out;
}
export function applyVoiced(data, voiced, mes = null, journal = null) {
    const out = [];
    for (const x of arr(voiced)) {
        const w = data.profiles[x.key]?.wishes.find(y => y.id === x.wid);
        if (w && !w.voiced) {
            journal?.push({ t: 'voiced', who: x.who, key: x.key, wid: w.id, name: w.t, prev: { voiced: false, mes: w.mes }, next: { voiced: true, mes } });
            w.voiced = true; w.mes = mes; out.push({ who: x.who, t: w.t });
        }
    }
    return out;
}

/**
 * Журнал поста: что пост поменял (ступени, высказанные желания) — чтобы свайп и удаление откатывали, как в Character
 * Chemistry. undo — назад к тому, что было до поста; redo — снова. Откат бережный: если после поста это уже поменяли
 * (руками или другим постом) — не трогаю. Записи 0.2 о смене «режима» (t: 'mode') — без дела: вайбы ведёт Life.
 */
export function undoJournal(data, st, list) {
    for (const e of arr(list).slice().reverse()) {
        if (e.t === 'rseen' || e.t === 'rvoiced') { rUndo(data, e); continue; }
        if (e.t === 'seen') {
            const k = data.profiles[e.key]?.kinks.find(y => y.id === e.kid);
            if (!k || k.with[e.pk] !== e.next.with || k.seenWith[e.pk] !== e.next.seen) continue;
            if (e.prev.with === undefined) delete k.with[e.pk]; else k.with[e.pk] = e.prev.with;
            if (e.prev.seen === undefined) delete k.seenWith[e.pk]; else k.seenWith[e.pk] = e.prev.seen;
        } else if (e.t === 'voiced') {
            const w = data.profiles[e.key]?.wishes.find(y => y.id === e.wid);
            if (w && w.voiced && w.mes === e.next.mes) { w.voiced = e.prev.voiced; w.mes = e.prev.mes; }
        }
    }
}
export function redoJournal(data, st, list) {
    for (const e of arr(list)) {
        if (e.t === 'rseen' || e.t === 'rvoiced') { rRedo(data, e); continue; }
        if (e.t === 'seen') {
            const k = data.profiles[e.key]?.kinks.find(y => y.id === e.kid);
            if (!k) continue;
            if (e.next.with === undefined) delete k.with[e.pk]; else k.with[e.pk] = e.next.with;
            if (e.next.seen === undefined) delete k.seenWith[e.pk]; else k.seenWith[e.pk] = e.next.seen;
        } else if (e.t === 'voiced') {
            const w = data.profiles[e.key]?.wishes.find(y => y.id === e.wid);
            if (w) { w.voiced = true; w.mes = e.next.mes; }
        }
    }
}

/** Хеш текста свайпа — чтобы найти запись поста, когда номера съехали (удалили пост или свайп). */
export function textHash(t) {
    const s = String(t ?? '');
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return `${s.length.toString(36)}${(h >>> 0).toString(36)}`;
}
/** Текст свайпа sw у сообщения m (как его хранит таверна). */
export const swipeText = (m, sw) => (Array.isArray(m?.swipes) && typeof m.swipes[sw] === 'string' ? m.swipes[sw] : (sw === (m?.swipe_id ?? 0) ? m?.mes : undefined));
/** Дата свайпа — не меняется от правки текста: второй признак, что это тот же пост. */
export const swipeDate = (m, sw) => String(m?.swipe_info?.[sw]?.send_date ?? (sw === (m?.swipe_id ?? 0) ? (m?.send_date ?? '') : ''));
/** Метка записи поста: хеш текста и дата этого свайпа. */
export const recMark = (m, sw) => ({ h: textHash(swipeText(m, sw)), d: swipeDate(m, sw) });

/**
 * Записи по постам { [i]: { [sw]: { h, … } } } после удаления поста или свайпа: каждая ищет свой текст — на месте,
 * в соседнем свайпе или съехавшим на несколько постов выше. Нашлась — переезжает; нет — пост ушёл: gone(rec).
 */
export function healByText(store, chat, gone = () => {}) {
    if (!store || typeof store !== 'object') return false;
    const old = store;
    const moved = {};
    let changed = false;
    for (const [is, recs] of Object.entries(old)) {
        const i = Number(is);
        for (const [sws, rec] of Object.entries(recs || {})) {
            const sw = Number(sws);
            let at = null;
            const same = (m, s2) => textHash(swipeText(m, s2)) === rec.h || (!!rec.d && swipeDate(m, s2) === rec.d);
            const look = (j) => {
                const m = chat[j];
                if (!m || m.is_user) return null;
                if (same(m, sw)) return [j, sw];
                const n = Array.isArray(m.swipes) ? m.swipes.length : 1;
                for (let s2 = 0; s2 < n; s2++) if (same(m, s2)) return [j, s2];
                return null;
            };
            for (let d = 0; d <= 6 && !at; d++) at = look(i - d);
            if (!at) { gone(rec, i, sw); changed = true; continue; }
            if (at[0] !== i || at[1] !== sw) changed = true;
            (moved[at[0]] ||= {})[at[1]] = rec;
        }
    }
    for (const k of Object.keys(old)) delete old[k];
    Object.assign(old, moved);
    return changed;
}

// ───────────── химия пары ─────────────

/** Два профиля наложением → { match, talk, clash, dream, one } — строки { name, a, b }. */
export function chemistry(pa, pb) {
    const rows = new Map();
    const key = (k) => (k.k ? `c:${k.k}` : `n:${norm(k.name)}`);
    for (const k of pa.kinks) rows.set(key(k), { name: k.name, a: k, b: null });
    for (const k of pb.kinks) { const r = rows.get(key(k)); if (r) r.b = k; else rows.set(key(k), { name: k.name, a: null, b: k }); }
    const limA = new Set(pa.base.hard.map(h => h.k).filter(Boolean));
    const limB = new Set(pb.base.hard.map(h => h.k).filter(Boolean));
    const out = { match: [], talk: [], clash: [], dream: [], one: [] };
    for (const r of rows.values()) {
        const lim = catKink((r.a || r.b).k)?.lim;
        const sa = r.a?.state || (lim && limA.has(lim) ? 'no' : '');
        const sb = r.b?.state || (lim && limB.has(lim) ? 'no' : '');
        const row = { name: r.name, a: sa, b: sb };
        const want = (x) => x === 'yes' || x === 'maybe' || x === 'fantasy';
        if ((sa === 'no' && want(sb)) || (sb === 'no' && want(sa))) out.clash.push(row);
        else if (sa === 'yes' && sb === 'yes') out.match.push(row);
        else if ((sa === 'yes' || sa === 'maybe') && (sb === 'yes' || sb === 'maybe')) out.talk.push(row);
        else if (sa === 'fantasy' || sb === 'fantasy') out.dream.push(row);
        else if (want(sa) || want(sb)) out.one.push(row);
    }
    return out;
}

// ───────────── фантазии на потом ─────────────

/** Какие её фантазии сейчас к месту: where — ключевые слова через запятую, place — где сцена. */
export function fantasiesHere(list, { place = '', time = '', names = [] } = {}) {
    const hay = norm(`${place} ${time}`);
    return arr(list).filter(f => !f.done && (!f.who.length || f.who.every(w => names.some(n => norm(n).includes(norm(w)) || norm(w).includes(norm(short(n))))))).map(f => {
        const keys = String(f.where || '').split(/[,;]/).map(norm).filter(Boolean);
        const hit = !keys.length ? false : keys.some(k => hay.includes(k));
        return { ...f, hit };
    });
}

// ───────────── модели: машина, сбор, «как у него» ─────────────

export const VIBES = [['soft', 'нежное'], ['bold', 'смелое'], ['play', 'игривое'], ['dark', 'тёмное, но в характере'], ['canon', 'из канона и истории'], ['pair', 'для двоих'], ['new', 'чего ещё не было']];

const ADULT = 'Ты пишешь для взрослой литературной ролевой: все персонажи совершеннолетние, всё — по обоюдному согласию.';

export const rulesBrief = (rules) => (arr(rules).some(r => r.on) ? `Правила в сексе, обязательные для всех (не спорить с ними): ${arr(rules).filter(r => r.on).map(r => r.t).join('; ')}` : '');

export function profileBrief(p) {
    if (!p) return '';
    const st = styleById(p.base.style);
    return [
        st && st.id !== 'free' ? `Стиль по умолчанию: ${st.name}` : '',
        p.base.hard.length ? `Никогда: ${p.base.hard.map(h => limitById(h.k)?.name || h.t).join('; ')}` : '',
        p.base.soft.length ? `Только если: ${p.base.soft.map(x => `${x.t} — ${x.cond}`).join('; ')}` : '',
        p.kinks.length ? `Уже записано: ${p.kinks.map(k => `${k.name} (${k.state})`).join('; ')}` : '',
    ].filter(Boolean).join('\n');
}

export function machineMessages({ who, about = '', p = null, partner = null, pp = null, vibes = [], n = 4, era = '', rules = [] }) {
    const sys = `${ADULT} Ты — фетиш-машина: по описанию персонажа придумываешь фетиши и кинки, которые подходят именно ему — по характеру, прошлому, телу, отношениям и эпохе. Не банальный список «для всех», а его. Не повторяй уже записанное, не нарушай его границы и границы партнёра.
Ответ — строго один JSON по-русски: {"cards":[{"name":"2–5 слов","cat":"power|psych|body|sense|risk|tender|spice","state":"yes|maybe|fantasy","role":"gives|gets|both","power":1,"phases":["fore","act","peak","after","out"],"text":"как это у него: 2–4 предложения, конкретно, его манерой, откровенно, без штампов вроде «воздух загустел»","ex":"одна строка прозой — как это звучит в посте","why":"почему ему подходит — по характеру или истории, одно предложение"}]}. power — 1…5; state yes — точно его, maybe — может быть, fantasy — хочет, но ещё не было. Ровно ${n} карточек.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}`,
        about ? `Что о нём известно:\n${about}` : '',
        p ? profileBrief(p) : '',
        partner ? `Партнёр: ${partner}${pp ? `\n${profileBrief(pp)}` : ''}` : '',
        rulesBrief(rules),
        vibes.length ? `Настрой выдачи: ${vibes.map(v => (VIBES.find(x => x[0] === v) || [v, v])[1]).join(', ')}` : '',
    ].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

const D20 = (r) => (r <= 4 ? 1 : r <= 8 ? 2 : r <= 13 ? 3 : r <= 17 ? 4 : 5);
export function parseMachine(j, { dice = false, rng = Math.random } = {}) {
    return arr(j?.cards).map(c => {
        const d = dice ? Math.floor(rng() * 20) + 1 : 0;
        const k = fixKink({ name: c?.name, cat: c?.cat, state: c?.state, role: c?.role, power: dice ? D20(d) : c?.power, chance: 50, phases: c?.phases, text: c?.text, ex: c?.ex ? [c.ex] : [], src: 'gen' });
        if (!k) return null;
        return { k, why: str(c?.why), d20: d };
    }).filter(Boolean);
}

export function collectMessages({ who, about = '', traits = [], p = null, partner = '', era = '' }) {
    const sys = `${ADULT} По описанию персонажа собери его профиль близости: стиль в постели по умолчанию, жёсткие границы, мягкие (с условием), что гасит желание, тело (что учитывать всегда), слова в постели, либидо, фетиши с силой и контекстом, тайные желания. Только то, что следует из описания, травм, тела и характера; не выдумывай лишнего. Как он любит вне постели — не сюда (это романтика, она собирается отдельно).
Ответ — строго один JSON по-русски:
{"base":{"style":"tender|passion|play|he|she|free","note":"своими словами, 0–2 предложения","hard":["id из списка или своя короткая строка"],"soft":[{"t":"что","cond":"при каком условии"}],"after":"что ему нужно после","cold":"что гасит желание","bodyNote":"что в теле учитывать всегда","words":{"call":"как зовёт партнёра","never":"чего никогда не скажет","lang":"язык и манера"},"libido":{"lvl":3,"note":""},"exp":"опыт до этой истории, одна строка"},
"kinks":[{"k":"id из каталога или пусто","name":"коротко","state":"yes|maybe|fantasy|no","power":3,"chance":50,"role":"gives|gets|both","phases":["fore","act","peak","after","out"],"tones":[],"outside":false,"text":"как это у него, 1–3 предложения"}],
"wishes":[{"t":"тайное желание","hidden":true}]}
Границы-id: ${LIMITS.map(l => `${l.id} (${l.name})`).join(', ')}.
Каталог фетишей (id): ${KINKS.map(k => `${k.id} — ${k.name}`).join('; ')}.
До 14 фетишей; lvl, power — 1…5; chance — 0…100.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}`,
        about ? `Что о нём известно:\n${about}` : '',
        traits.length ? `Life уже заметил в сценах:\n${traits.map(t => `— ${t.kind}: ${t.t}`).join('\n')}` : '',
        p ? profileBrief(p) : '',
        partner ? `Партнёр: ${partner}` : '',
    ].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

/** Слить собранное в профиль (пустое заполняется, списки — без дублей). → сколько нового. */
export function applyCollected(p, j) {
    let n = 0;
    const b = j?.base || {};
    if (styleById(b.style) && p.base.style === 'free') { p.base.style = b.style; n++; }
    for (const f of ['note', 'after', 'cold', 'bodyNote', 'exp']) if (txt(b[f]) && !p.base[f]) { p.base[f] = txt(b[f]); n++; }
    for (const f of ['call', 'never', 'lang']) if (txt(b.words?.[f]) && !p.base.words[f]) { p.base.words[f] = txt(b.words[f]); n++; }
    if (b.libido) { if (Number.isFinite(Number(b.libido.lvl)) && p.base.libido.lvl === 3) p.base.libido.lvl = clamp(Math.round(b.libido.lvl), 1, 5); if (txt(b.libido.note) && !p.base.libido.note) p.base.libido.note = txt(b.libido.note); }
    for (const h of arr(b.hard)) if (addLimit(p, str(h))) n++;
    for (const s of arr(b.soft)) { const x = fixSoft(s); if (x && !p.base.soft.some(y => sameSoft(y, x))) { p.base.soft.push(x); n++; } }
    for (const k0 of arr(j?.kinks).slice(0, 20)) {
        const c = catKink(k0?.k);
        const have = p.kinks.find(x => (c && x.k === c.id) || norm(x.name) === norm(k0?.name) || similar(x.name, k0?.name || '') > 0.7);
        if (have) continue;
        const k = fixKink({ ...k0, k: c ? c.id : '', name: str(k0?.name) || c?.name, src: 'card' });
        if (k) { p.kinks.push(k); n++; }
    }
    // старый ответ (0.3) мог принести и «как любит вне постели» — это теперь романтика
    if (j?.romance && typeof j.romance === 'object') n += applyRCollected(p, j.romance);
    for (const w of arr(j?.wishes)) { const x = fixWish(w); if (x && !p.wishes.some(y => similar(y.t, x.t) > 0.6)) { p.wishes.push(x); n++; } }
    return n;
}

export function describeMessages({ who, k, about = '', partner = '', era = '' }) {
    const c = catKink(k.k);
    const sys = `${ADULT} Опиши, как этот фетиш выглядит именно у этого персонажа: его манерой, телом, характером, историей. Ответ — строго один JSON по-русски: {"text":"как это у него — 2–5 предложений, конкретно и откровенно, без штампов","ex":["строка прозой — как это звучит в посте","ещё одна","ещё одна"]}.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}`,
        `Фетиш: ${k.name}${c ? ` — ${c.d}` : ''}; роль: ${k.role}; сила ${k.power}/5${k.text ? `\nСейчас записано: ${k.text}` : ''}`,
        partner ? `Партнёр: ${partner}` : '',
        about ? `Что о нём известно:\n${about}` : '',
    ].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}


// ───────────── перенос: Fetish Manager, Life «В постели», Шкаф ─────────────

const FM_POWER = { low: 2, medium: 3, high: 4 };
/** Профили Fetish Manager (localStorage fm_v2 или копия Life) → [{ src, label, kinks[] }]. */
export function fmProfiles(fm) {
    if (!fm || typeof fm !== 'object') return [];
    const over = fm.overrides && typeof fm.overrides === 'object' ? fm.overrides : {};
    const one = (src, prof) => {
        if (!prof || typeof prof !== 'object') return null;
        const power = FM_POWER[prof.intensity] || 3;
        const chance = clamp(Math.round(num(prof.chance, 70)), 0, 100);
        const custom = arr(prof.custom);
        const kinks = [];
        for (const id of arr(prof.active)) {
            const cid = FM_MAP[id];
            if (cid) { const c = catKink(cid); kinks.push(fixKink({ k: cid, name: c.name, cat: c.cat, power, chance, text: over[id] ? String(over[id]).replace(/^\[FETISH:[^\]]*\]\s*/i, '') : '', src: 'fm' })); continue; }
            const cu = custom.find(x => x?.id === id);
            if (cu) kinks.push(fixKink({ name: cu.name, cat: 'own', power, chance, text: String(cu.prompt || '').replace(/^\[FETISH:[^\]]*\]\s*/i, ''), src: 'fm' }));
        }
        for (const cu of custom) if (!arr(prof.active).includes(cu?.id) && cu?.name) kinks.push(fixKink({ name: cu.name, cat: 'own', state: 'maybe', power, chance, text: String(cu.prompt || '').replace(/^\[FETISH:[^\]]*\]\s*/i, ''), src: 'fm' }));
        return { src, enabled: prof.enabled !== false, kinks: kinks.filter(Boolean) };
    };
    const out = [];
    for (const [k, prof] of Object.entries(fm.profiles || {})) { const x = one(k, prof); if (x && x.kinks.length) out.push(x); }
    if (!out.length && fm.template) { const x = one('template', fm.template); if (x && x.kinks.length) out.push(x); }
    return out;
}
/** Слить фетиши в профиль без дублей. → сколько добавлено. */
export function mergeKinks(p, kinks) {
    let n = 0;
    for (const k of arr(kinks)) {
        if (p.kinks.some(x => (k.k && x.k === k.k) || norm(x.name) === norm(k.name))) continue;
        p.kinks.push(fixKink({ ...k, id: uid('k') }));
        n++;
    }
    return n;
}

/** Life lust traits [{ kind, t }] → профиль. → сколько нового. */
export function fromLifeTraits(p, traits) {
    let n = 0;
    for (const x of arr(traits)) {
        const t = txt(x?.t);
        if (!t || x?.off) continue;
        if (x.kind === 'kink' || x.kind === 'fetish') { if (!p.kinks.some(k => norm(k.name) === norm(t) || similar(k.name, t) > 0.7)) { p.kinks.push(fixKink({ name: t, cat: x.kind === 'fetish' ? 'body' : 'own', src: 'life' })); n++; } }
        else if (x.kind === 'nogo') { if (addLimit(p, t)) n++; }
        else if (x.kind === 'cold') { if (!p.base.cold.includes(t)) { p.base.cold = [p.base.cold, t].filter(Boolean).join('; '); n++; } }
        else if (x.kind === 'libido') { if (!p.base.libido.note) { p.base.libido.note = t; n++; } }
        else if (x.kind === 'exp') { if (!p.base.exp) { p.base.exp = t; n++; } }
    }
    return n;
}

/** Хэды 18+ из Шкафа: [{ t, kind: 'kink'|'limit'|'after'|'words'|'other', name }] → профиль. → сколько. */
export function fromShkaf(p, items) {
    let n = 0;
    for (const x of arr(items)) {
        const t = txt(x?.t);
        if (!t) continue;
        if (x.kind === 'limit') { if (addLimit(p, str(x.name) || t)) n++; continue; }
        if (x.kind === 'after') { if (!p.base.after.includes(t)) { p.base.after = [p.base.after, t].filter(Boolean).join(' '); n++; } continue; }
        if (x.kind === 'words') { if (!p.base.words.lang.includes(t)) { p.base.words.lang = [p.base.words.lang, t].filter(Boolean).join(' '); n++; } continue; }
        const name = str(x.name, 60) || str(t, 40);
        if (p.kinks.some(k => norm(k.name) === norm(name) || similar(k.text, t) > 0.7)) continue;
        p.kinks.push(fixKink({ name, cat: 'own', text: t, src: 'shkaf' }));
        n++;
    }
    return n;
}

// ───────────── 0.2: файлы — выгрузить, загрузить; перенос из Character Chemistry ─────────────

export const FILE_ALL = 'buduar';
export const FILE_ONE = 'buduar-profile';
const clone = (x) => JSON.parse(JSON.stringify(x));

/** Всё целиком — файлом (копия на телефон, перенос в другую таверну). */
export function exportAll(data) {
    return { format: FILE_ALL, v: 2, at: new Date().toISOString(), data: clone(data) };
}
/** Один профиль — файлом: вместе с его своими режимами и тегами, чтобы на другой стороне всё сошлось. */
export function exportProfile(data, key) {
    const p = data.profiles[key];
    if (!p) return null;
    const usedM = new Set([...p.kinks.flatMap(k => k.modes), ...Object.keys(p.modeNotes)]);
    const usedT = new Set([...p.tags, ...p.kinks.flatMap(k => k.tags), ...p.romance.cards.flatMap(k => k.tags)]);
    return { format: FILE_ONE, v: 2, at: new Date().toISOString(), profile: clone(p), modes: data.modes.filter(m => !m.factory && usedM.has(m.id)).map(clone), tags: data.tags.filter(t => usedT.has(t.id)).map(clone) };
}

/** Чужие режимы и теги → свои: совпали по имени — берём свои, новые — заводим. → карты id. */
function adoptModes(data, list) {
    const map = {};
    for (const m0 of arr(list)) {
        const m = fixMode(m0);
        if (!m) continue;
        if (m.factory) { map[m.id] = m.id; continue; }
        const have = data.modes.find(x => norm(x.name) === norm(m.name));
        if (have) { map[m.id] = have.id; continue; }
        const id = newModeId();
        data.modes.push({ ...m, id, factory: false });
        map[m.id] = id;
    }
    return map;
}
function adoptTags(data, list) {
    const map = {};
    for (const t of arr(list)) { const x = addTag(data, t?.name, String(t?.color || '')); if (x && t?.id) map[t.id] = x.id; }
    return map;
}
function remap(p, mm, tm) {
    const m = (id) => mm[id] || (MODES0.some(f => f.id === id) ? id : null);
    p.tags = p.tags.map(id => tm[id]).filter(Boolean);
    for (const k of p.kinks) { k.modes = k.modes.map(m).filter(Boolean); k.tags = k.tags.map(id => tm[id]).filter(Boolean); }
    for (const k of p.romance.cards) k.tags = k.tags.map(id => tm[id]).filter(Boolean);
    const notes = {};
    for (const [id, v] of Object.entries(p.modeNotes)) { const to = m(id); if (to) notes[to] = v; }
    p.modeNotes = notes;
    return p;
}

/** Слить профиль src в dst: пустое заполнить, списки — без дублей, своё не трогать. → сколько нового. */
export function mergeProfile(dst, src) {
    let n = 0;
    const b = src.base;
    if (dst.base.style === 'free' && b.style !== 'free') { dst.base.style = b.style; n++; }
    for (const f of ['note', 'after', 'cold', 'bodyNote', 'exp']) if (b[f] && !dst.base[f]) { dst.base[f] = b[f]; n++; }
    for (const f of ['call', 'never', 'lang']) if (b.words[f] && !dst.base.words[f]) { dst.base.words[f] = b.words[f]; n++; }
    if (b.libido.note && !dst.base.libido.note) { dst.base.libido.note = b.libido.note; n++; }
    for (const h of b.hard) if (addLimit(dst, h.k || h.t)) n++;
    for (const x of b.soft) if (!dst.base.soft.some(y => sameSoft(y, x))) { dst.base.soft.push({ ...x, id: uid('s') }); n++; }
    for (const k of src.kinks) {
        if (dst.kinks.some(x => (k.k && x.k === k.k) || norm(x.name) === norm(k.name))) continue;
        dst.kinks.push(fixKink({ ...clone(k), id: uid('k') }));
        n++;
    }
    n += mergeRomance(dst, src);
    for (const w of src.wishes) if (!dst.wishes.some(y => similar(y.t, w.t) > 0.6)) { dst.wishes.push({ ...w, id: uid('w') }); n++; }
    for (const [id, v] of Object.entries(src.modeNotes)) if (!dst.modeNotes[id]) { dst.modeNotes[id] = { ...v }; n++; }
    for (const t of src.tags) if (!dst.tags.includes(t)) dst.tags.push(t);
    for (const f of ['mate', 'mateSeen', 'forWho']) if (!dst[f] && src[f]) dst[f] = src[f];
    if (!dst.ava && src.ava) dst.ava = src.ava;
    if (dst.max === null && src.max !== null) dst.max = src.max;
    return n;
}

/**
 * Свой файл → в данные. 'buduar' — всё (replace: заменить целиком, иначе слить), 'buduar-profile' — один профиль
 * (keyFor(name) → { key, name } — куда класть). → { kind, n, profiles } или null, если файл не наш.
 */
export function importOwn(data, j, { replace = false, keyFor = (name) => ({ key: name, name }) } = {}) {
    if (j?.format === FILE_ALL && j.data && typeof j.data === 'object') {
        const src = fixData(clone(j.data));
        if (replace) {
            for (const k of Object.keys(data)) delete data[k];
            Object.assign(data, src);
            return { kind: 'all', n: Object.keys(src.profiles).length, profiles: Object.keys(src.profiles).length, replaced: true };
        }
        const mm = adoptModes(data, src.modes);
        const tm = adoptTags(data, src.tags);
        let n = 0;
        let profiles = 0;
        for (const [key, p0] of Object.entries(src.profiles)) {
            const p = remap(fixProfile(clone(p0), key, p0.name), mm, tm);
            if (data.profiles[key]) n += mergeProfile(data.profiles[key], p);
            else { data.profiles[key] = p; n += p.kinks.length + 1; profiles++; }
        }
        for (const f of src.fantasies) if (!data.fantasies.some(x => norm(x.t) === norm(f.t))) { data.fantasies.push({ ...f, id: uid('f') }); n++; }
        for (const f of src.dreams) if (!data.dreams.some(x => norm(x.t) === norm(f.t))) { data.dreams.push({ ...f, id: uid('f') }); n++; }
        n += addRules(data, src.rules);
        for (const c0 of src.common) {
            const c = { ...c0, id: uid('c'), modes: c0.modes.map(id => mm[id] || id), tags: c0.tags.map(id => tm[id]).filter(Boolean) };
            if (!data.common.some(x => norm(x.name) === norm(c.name) && norm(x.text) === norm(c.text))) { data.common.push(fixCommon(c)); n++; }
        }
        return { kind: 'all', n, profiles };
    }
    if (j?.format === FILE_ONE && j.profile && typeof j.profile === 'object') {
        const mm = adoptModes(data, j.modes);
        const tm = adoptTags(data, j.tags);
        const to = keyFor(str(j.profile.name) || 'Без имени');
        const p = remap(fixProfile(clone(j.profile), to.key, to.name), mm, tm);
        p.key = to.key;
        p.name = to.name;
        let n;
        if (data.profiles[to.key]) n = mergeProfile(data.profiles[to.key], p);
        else { data.profiles[to.key] = p; n = p.kinks.length + 1; }
        return { kind: 'one', n, profiles: 1, key: to.key };
    }
    return null;
}

/** Character Chemistry: режимы Flirt / Spicy / Sex / Aftercare → наши фазы и режимы; свои режимы — заводятся. */
const CCM_WHEN = { flirt: { modes: ['flirt'], phases: ['out'] }, spicy: { modes: ['spark'], phases: ['fore'] }, sex: { phases: ['act', 'peak'] }, aftercare: { phases: ['after'] } };
const ccmKink = (pr, when) => fixKink({
    name: str(pr?.label, 60) || str(pr?.text, 40), cat: 'own', text: txt(pr?.text), on: pr?.enabled !== false, state: 'yes',
    power: clamp(Math.round(num(pr?.strength, 5) / 2), 1, 5), chance: clamp(Math.round(num(pr?.chance, 70)), 0, 100), src: 'ccm', ...when,
});

/**
 * Файл или настройки Character Chemistry → что в них есть: люди (с промптами по режимам), общие промпты, свои режимы, теги.
 * Понимает экспорт библиотеки, экспорт профиля и сами настройки расширения (extensionSettings.character_chemistry_manager).
 */
export function ccmParse(j) {
    const env = j?.format === 'character-chemistry-profile' ? { characters: [j.profile], modeDefinitions: j.modeDefinitions, tags: j.tags }
        : j?.format === 'character-chemistry-manager' ? j.settings
            : j && typeof j === 'object' && Array.isArray(j.characters) ? j : null;
    if (!env || typeof env !== 'object') return null;
    const defs = env.modeDefinitions && typeof env.modeDefinitions === 'object' ? env.modeDefinitions : {};
    const tags = arr(env.tags).filter(t => t && t.id && t.name);
    const chars = arr(env.characters).filter(c => c && typeof c === 'object').map(ch => {
        const local = ch.localModes && typeof ch.localModes === 'object' ? ch.localModes : {};
        const list = [];
        for (const [mid, prompts] of Object.entries(ch.modes || {})) {
            const def = local[mid] || defs[mid] || null;
            for (const pr of arr(prompts)) if (pr && (txt(pr.text) || str(pr.label))) list.push({ mid, def, pr });
        }
        return { name: str(ch.name, 80) || 'Без имени', list, max: ch.maxInjectsPerTurn ?? null, ava: typeof ch.avatar === 'string' ? ch.avatar : '', tags: arr(ch.tagIds).map(id => tags.find(t => t.id === id)).filter(Boolean) };
    }).filter(c => c.list.length || c.ava);
    const common = arr(env.constructor?.prompts).filter(pr => pr && (txt(pr.text) || str(pr.label)));
    return { chars, common, defs, tags, commonOn: env.constructor?.enabled === true, commonMax: env.constructor?.maxInjectsPerTurn ?? null };
}

/** Свой режим Character Chemistry → наш вайб (по имени — свой, нет — заводится; на состояния Life — по словам). → id или null. */
function ccmMode(data, mid, def) {
    if (CCM_WHEN[mid] || mid === 'off') return null;
    const name = str(def?.name, 40) || 'Вайб';
    const have = data.modes.find(x => norm(x.name) === norm(name));
    if (have) return have.id;
    const id = newModeId();
    data.modes.push({ id, name, ico: CCM_ICO[def?.icon] || '✦', life: guessLife(`${name} ${txt(def?.condition)}`), factory: false });
    return id;
}

/**
 * Свой режим CCM не про близость (Playful, Curious, Warm…)? Тогда это инстинкт Life (1.7, «🧭 Инстинкты по настроению»),
 * а не вайб Будуара. Флирт, Spicy, Sex, Aftercare и всё, где в названии или условии — близость, остаются здесь.
 */
const CCM_INTIMATE = /(flirt|spicy|sex|intim|aftercare|after care|arous|lust|erot|kink|seduc|horny|foreplay|секс|флирт|интим|возбужд|страст|похот|прелюд|постел|соблазн|эрот|после близост|после секса)/i;
export function ccmIntimate(mid, def) {
    if (CCM_WHEN[mid]) return true;
    return CCM_INTIMATE.test(`${def?.name || ''} ${def?.condition || ''}`);
}

/**
 * Один человек из Character Chemistry → в профиль key (слить без дублей). → сколько нового.
 * toLife(def, prompt) — если есть Life с инстинктами: режимы не про близость уходят туда (→ сколько взял), не в вайбы.
 */
export function ccmTake(data, P, ci, key, name, toLife = null) {
    const ch = P?.chars?.[ci];
    if (!ch) return 0;
    if (!data.profiles[key]) data.profiles[key] = newProfile(key, name);
    const p = data.profiles[key];
    let n = 0;
    for (const x of ch.list) {
        if (typeof toLife === 'function' && x.mid !== 'off' && !ccmIntimate(x.mid, x.def)) {
            try { n += Number(toLife({ id: x.mid, ...(x.def || {}) }, x.pr)) || 0; } catch (e) { console.warn('[Будуар] инстинкт Life', e); }
            continue;
        }
        let when = CCM_WHEN[x.mid];
        if (!when) { const id = ccmMode(data, x.mid, x.def); when = id ? { modes: [id], phases: [] } : { phases: ['fore', 'act'] }; }
        const k = ccmKink(x.pr, when);
        if (!k || p.kinks.some(y => norm(y.name) === norm(k.name) && norm(y.text) === norm(k.text))) continue;
        p.kinks.push(k);
        n++;
    }
    if (!p.ava && /^data:image\/(?:jpeg|png|webp);base64,/.test(ch.ava) && ch.ava.length <= 200000) p.ava = ch.ava;
    if (p.max === null && ch.max !== null && Number.isFinite(Number(ch.max))) p.max = clamp(Math.round(Number(ch.max)), 0, 9);
    for (const t of ch.tags) { const x = addTag(data, t.name, String(t.color || '')); if (x && !p.tags.includes(x.id)) p.tags.push(x.id); }
    return n;
}
/** Общие промпты Character Chemistry → правила Life «Правила сцены» («всегда — без сверки», шанс как был). → [правило] */
export function ccmCommonRules(P) {
    const out = [];
    for (const pr of arr(P?.common)) {
        const hint = txt(pr.text);
        if (!hint || out.some(x => norm(x.hint) === norm(hint))) continue;
        const pw = clamp(Math.round(num(pr.strength, 5)), 1, 10);
        out.push({ name: str(pr.label, 60) || str(hint, 40), hint, always: true, chance: clamp(Math.round(num(pr.chance, 70)), 1, 100), prio: pw <= 3 ? 1 : pw >= 8 ? 3 : 2, off: pr.enabled === false, src: 'ccm' });
    }
    return out;
}

/** Журнал постов после удаления: записи переезжают за своими постами; ушедшие — откат с последнего к первому. */
export function healJournal(log, chat, data, st) {
    const gone = [];
    const ch = healByText(log, chat, (rec, i) => { if (rec?.on) gone.push([i, rec]); });
    for (const [, rec] of gone.sort((x, y) => y[0] - x[0])) undoJournal(data, st, rec.list);
    return ch;
}
