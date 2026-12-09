// ✦ Будуар — ядро (чистое: тестируется в node без таверны).
// Профили (на человека и эпоху), основа (стабильный минимум), фетиши с силой и контекстом, броски кодом,
// заметка модели, сторож границ, колпак на тон Life, химия пары, ступени, желания, фантазии, машина, перенос.

import { str, txt, arr, num, clamp, uid, norm, similar, short } from './kit.js';
import { KINKS, LIMITS, STYLES, PHASES, TONES, ROUGH_TONES, POWER_WORDS, FM_MAP, LANGS, WHERE, catKink, limitById, styleById, presetById } from './catalog.js';

export const VERSION = '0.1.1';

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
    gestureChance: 22,    // мелочь нежности вне сцен
    wishes: true,         // тайные желания всплывают
    wishChance: 6,
    body: true,           // тело сегодня (срок, раны, рука, Камни)
    trig: true,           // триггеры → границы
    focusMax: 2,          // сколько фетишей на человека в одном ответе
    file: 'buduar.json',
};
export function cfgFix(s) {
    for (const [k, v] of Object.entries(DEF)) if (s[k] === undefined) s[k] = v;
    return s;
}

// ───────────── данные ─────────────

export const emptyData = () => ({ v: 1, profiles: {}, fantasies: [], at: 0 });

export function fixData(d) {
    const out = d && typeof d === 'object' ? d : emptyData();
    if (!out.profiles || typeof out.profiles !== 'object') out.profiles = {};
    out.fantasies = arr(out.fantasies).map(fixFantasy).filter(Boolean);
    for (const [k, p] of Object.entries(out.profiles)) out.profiles[k] = fixProfile(p, k, p?.name || k);
    out.v = 1;
    return out;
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
    const r = p.romance && typeof p.romance === 'object' ? p.romance : {};
    const lang = r.lang && typeof r.lang === 'object' ? r.lang : {};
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
        },
        kinks: arr(p.kinks).map(fixKink).filter(Boolean),
        romance: {
            lang: Object.fromEntries(LANGS.map(([k]) => [k, clamp(Math.round(num(lang[k], 0)), 0, 5)])),
            gestures: arr(r.gestures).map(fixGesture).filter(Boolean),
            melts: arr(r.melts).map(fixLine).filter(Boolean),
            hurts: arr(r.hurts).map(fixLine).filter(Boolean),
        },
        wishes: arr(p.wishes).map(fixWish).filter(Boolean),
        at: num(p.at, Date.now()),
    };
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
function fixLine(x) {
    if (typeof x === 'string') x = { t: x };
    if (!x || typeof x !== 'object' || !txt(x.t)) return null;
    return { id: str(x.id) || uid('l'), t: txt(x.t) };
}
export function fixGesture(g) {
    if (typeof g === 'string') g = { t: g };
    if (!g || typeof g !== 'object' || !txt(g.t)) return null;
    return { id: str(g.id) || uid('g'), t: txt(g.t), power: clamp(Math.round(num(g.power, 3)), 1, 5), chance: clamp(Math.round(num(g.chance, 40)), 0, 100), where: WHERE.some(x => x[0] === g.where) ? g.where : 'any', ex: arr(g.ex).map(txt).filter(Boolean).slice(0, 4) };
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

export const kinkPhases = (k) => (k.phases.length ? k.phases : (catKink(k.k)?.ph || ['fore', 'act']));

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
    const sc = cx.scene || {};
    if (arr(sc.off).includes(k.id)) return { ok: false, why: 'сегодня нет' };
    const focus = arr(sc.focus).includes(k.id);
    const first = sc.first?.kid === k.id;
    const phs = kinkPhases(k);
    if (cx.phase === 'out') { if (!k.outside && !phs.includes('out')) return { ok: false, why: 'не вне постели' }; }
    else if (!focus && !first && !phs.includes(cx.phase)) return { ok: false, why: 'не та фаза' };
    if (!focus && !first && cx.tone && k.tones.length && !k.tones.includes(cx.tone)) return { ok: false, why: 'не тот оттенок' };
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
    const hits = all.filter(x => x.hit).sort((a, b) => (Number(b.e.focus || b.e.first) - Number(a.e.focus || a.e.first)) || (b.k.power - a.k.power) || (a.roll - b.roll));
    return { all, pick: hits.slice(0, Math.max(1, num(s.focusMax, 2))) };
}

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

function gestureFor(p, where, rng) {
    const list = p.romance.gestures.filter(g => g.where === 'any' || g.where === where);
    if (!list.length) return null;
    const g = weighted(list, x => x.chance * x.power, rng);
    return g;
}

const LANG_TEXT = { words: 'словами', time: 'временем вместе', gifts: 'подарками', service: 'заботой делом', touch: 'касаниями' };
function langTop(p) {
    return Object.entries(p.romance.lang).filter(([, v]) => v >= 3).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => LANG_TEXT[k]);
}

/**
 * Заметка модели. I: { people: [{ key, name, user, p, partner: { name, p } | null }], mood, heat, scene, body: { имя: [строки] },
 * facts: { имя: { pregWeek, hurt, stones, sleep } }, trig: { имя: [строки] }, trust(a, b), where ('home'|'public'|'apart'), rng, settings }.
 * Возвращает { life, end, rolls, phase }: life — в заметку Life, end — границы в самый конец промпта.
 */
export function buildPrompt(I) {
    const s = { ...DEF, ...(I.settings || {}) };
    const rng = I.rng || Math.random;
    const ph = phaseNow(I.mood, I.heat);
    const hot = ph !== 'out';
    const bond = !!I.mood?.bondOn;
    const sc = I.scene || {};
    const life = [];
    const end = [];
    const rolls = {};
    for (const P of arr(I.people)) {
        const p = P.p;
        if (!p) continue;
        const nm = short(P.name);
        const pr = P.partner || null;
        const pn = pr ? short(pr.name) : '';
        let trust = null;
        try { const t = pr ? I.trust?.(P.name, pr.name) : null; trust = Number.isFinite(t) ? t : null; } catch { trust = null; }
        const cx = {
            phase: ph, tone: I.mood?.tone || '', partner: pr ? { name: pr.name, p: pr.p || null } : null, trust, facts: I.facts?.[P.name],
            scene: { focus: arr(sc.focus?.[p.key]), off: arr(sc.off?.[p.key]), adj: sc.adj || {}, first: sc.first?.key === p.key ? sc.first : null },
        };
        if (hot) {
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
            if (bits.length) life.push(`[Будуар — ${nm}: ${bits.join('. ')}.]`);
            const r = rollFor(p, cx, rng, s);
            rolls[p.key] = r;
            const firstK = cx.scene.first ? p.kinks.find(k => k.id === cx.scene.first.kid) : null;
            const pick = r.pick.filter(x => x.k !== firstK);
            if (pick.length) life.push(`[Будуар — к месту в этом ответе (выпало на кубике): ${pick.map(x => kinkLine(x, P, pr, sc)).join(' | ')}. Вплетай действиями, телом и подтекстом; слово «фетиш» не называй.]`);
            if (firstK) life.push(`[Будуар — впервые у ${nm}${pn ? ` и ${pn}` : ''}: ${firstK.name} — ${firstK.text || catKink(firstK.k)?.d || ''}. Раньше у них такого не было: проговорить, спросить «так нормально?», неловко и бережно; доверие важнее техники; «стоп» — значит стоп.]`);
            const lim = limitsOf(p, I.trig?.[P.name], s);
            if (lim.length) end.push(`${nm} (ни он сам, ни с ним) — НИКОГДА: ${lim.join('; ')}`);
        } else if (bond) {
            const bits = [];
            const lt = langTop(p);
            if (lt.length) bits.push(`любит ${lt.join(' и ')}`);
            const g = gestureFor(p, I.where || 'home', rng);
            if (g && Math.floor(rng() * 100) + 1 <= Math.max(g.chance, 35)) bits.push(`к месту (кубик): ${g.t}${g.ex.length ? ` — например: «${unq(cutEx(g.ex[0], 300))}»` : ''}`);
            if (p.romance.melts.length) bits.push(`растапливает: ${p.romance.melts.map(x => x.t).join('; ')}`);
            if (p.romance.hurts.length) bits.push(`ранит — не делать: ${p.romance.hurts.map(x => x.t).join('; ')}`);
            if (bits.length) life.push(`[Будуар — как любит ${nm}: ${bits.join('. ')}.]`);
        } else {
            if (s.outside) {
                const r = rollFor(p, { ...cx, phase: 'out' }, rng, s);
                rolls[p.key] = r;
                const can = r.all.filter(x => x.e.ok);
                if (can.length && Math.floor(rng() * 100) + 1 <= num(s.outsideChance, 15)) {
                    const x = weighted(can, y => y.ch, rng);
                    life.push(`[Будуар — вне постели, намёком (кубик): ${nm} — ${x.k.name}: ${x.k.text || catKink(x.k.k)?.d || ''}. Только деталью, взглядом, словом или жестом — без секса, сцена идёт своим ходом.]`);
                }
            }
            if (pr) {
                const g = gestureFor(p, I.where || 'home', rng);
                if (g && Math.floor(rng() * 100) + 1 <= num(s.gestureChance, 22)) life.push(`[Будуар — мелочь нежности к месту (кубик): ${nm} — ${g.t}. Если сцена позволяет — между делом, без нажима.]`);
            }
        }
        if (s.wishes && pr) {
            const hid = p.wishes.filter(x => x.hidden && !x.voiced);
            if (hid.length && (bond || !hot) && Math.floor(rng() * 100) + 1 <= num(s.wishChance, 6)) {
                const wsh = hid[Math.floor(rng() * hid.length)];
                life.push(`[Будуар — тайное желание ${nm} (${pn} не знает): ${wsh.t}. Может проговориться краем, выдать себя взглядом или полусловом — только если момент сам подводит; не объявлять и не раскрывать целиком.]`);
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
    return { life: mac(life.join('\n')), end: mac(endText), rolls, phase: ph };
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
bd — Будуар (18+), сверка поста: {"broke":[{"who":"чья граница нарушена — имя из списка","lim":"id границы из списка","q":"дословная цитата из поста с этим местом, 3–25 слов"}],"seen":[{"who":"имя","k":"id фетиша из списка"}],"voiced":["id тайного желания, если в посте оно высказано вслух или раскрыто"]}. broke — только явное нарушение «НИКОГДА» из списка ниже (рука на горле, пощёчина, кровь…), не похожее и не намёк; seen — фетиши из списка, которые в посте реально были; нечего — пустые списки.`;

export function guardInput(people) {
    const lim = [];
    const kin = [];
    const wsh = [];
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
    if (!lim.length && !kin.length && !wsh.length) return '';
    return ['Будуар (для поля bd):', lim.length ? `Границы «НИКОГДА»:\n${lim.join('\n')}` : '', kin.length ? `Фетиши:\n${kin.join('\n')}` : '', wsh.length ? `Тайные желания:\n${wsh.join('\n')}` : ''].filter(Boolean).join('\n');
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

/** Ответ Летописца + регекс → что записать. j — весь JSON Летописца. */
export function guardApply({ post, j, people, settings = DEF }) {
    const bd = j?.bd && typeof j.bd === 'object' ? j.bd : {};
    const low = plainLow(post);
    const byName = (n) => arr(people).find(P => norm(P.name) === norm(n) || short(P.name).toLowerCase() === String(n || '').toLowerCase()) || null;
    const broke = [];
    if (settings.guard !== false) {
        for (const x of arr(bd.broke).slice(0, 6)) {
            const P = byName(x?.who);
            const q = str(x?.q).replace(/^[«"“„]+|[»"”]+$/g, '');
            if (!P || q.length < 6 || !low.includes(plainLow(q).slice(0, 24))) continue;
            const h = P.p?.base?.hard?.find(y => y.id === x?.lim || y.k === x?.lim || norm(y.t) === norm(x?.lim));
            if (!h) continue;
            broke.push({ who: P.name, lim: limitById(h.k)?.name || h.t, hid: h.id, q, src: 'chron' });
        }
        if (settings.guardRe !== false) for (const r of regexHits(post, people)) if (!broke.some(b => b.hid === r.hid)) broke.push(r);
    }
    const seen = [];
    for (const x of arr(bd.seen).slice(0, 12)) {
        const P = byName(x?.who);
        const k = P?.p?.kinks?.find(y => y.id === x?.k);
        if (k) seen.push({ who: P.name, key: P.p.key, kid: k.id });
    }
    const voiced = [];
    for (const id of arr(bd.voiced).slice(0, 4)) {
        for (const P of arr(people)) { const w = P.p?.wishes?.find(y => y.id === id); if (w) voiced.push({ who: P.name, key: P.p.key, wid: w.id }); }
    }
    return { broke, seen, voiced };
}

/** Ступени пары: увиденный фетиш двигает статус с партнёром. → [{ who, kink, from, to }] перемены. */
export function applySeen(data, seen, partnerOf, mes = null) {
    const out = [];
    for (const x of arr(seen)) {
        const p = data.profiles[x.key];
        const k = p?.kinks.find(y => y.id === x.kid);
        const pn = partnerOf(x.who);
        if (!k || !pn) continue;
        const key = nk(pn);
        k.seenWith[key] = (k.seenWith[key] || 0) + 1;
        const was = withStatus(k, pn);
        let to = was;
        if (was === 'never') { to = 'once'; k.seenWith[key] = 1; }
        else if (was === 'once' && k.seenWith[key] >= 3) to = 'usual';
        if (to !== was) { k.with[key] = to; out.push({ who: x.who, kink: k.name, from: was, to, mes }); }
        else if (!k.with[key]) k.with[key] = was;
    }
    return out;
}
export function applyVoiced(data, voiced, mes = null) {
    const out = [];
    for (const x of arr(voiced)) {
        const w = data.profiles[x.key]?.wishes.find(y => y.id === x.wid);
        if (w && !w.voiced) { w.voiced = true; w.mes = mes; out.push({ who: x.who, t: w.t }); }
    }
    return out;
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

export function machineMessages({ who, about = '', p = null, partner = null, pp = null, vibes = [], n = 4, era = '' }) {
    const sys = `${ADULT} Ты — фетиш-машина: по описанию персонажа придумываешь фетиши и кинки, которые подходят именно ему — по характеру, прошлому, телу, отношениям и эпохе. Не банальный список «для всех», а его. Не повторяй уже записанное, не нарушай его границы и границы партнёра.
Ответ — строго один JSON по-русски: {"cards":[{"name":"2–5 слов","cat":"power|psych|body|sense|risk|tender|spice","state":"yes|maybe|fantasy","role":"gives|gets|both","power":1,"phases":["fore","act","peak","after","out"],"text":"как это у него: 2–4 предложения, конкретно, его манерой, откровенно, без штампов вроде «воздух загустел»","ex":"одна строка прозой — как это звучит в посте","why":"почему ему подходит — по характеру или истории, одно предложение"}]}. power — 1…5; state yes — точно его, maybe — может быть, fantasy — хочет, но ещё не было. Ровно ${n} карточек.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}`,
        about ? `Что о нём известно:\n${about}` : '',
        p ? profileBrief(p) : '',
        partner ? `Партнёр: ${partner}${pp ? `\n${profileBrief(pp)}` : ''}` : '',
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
    const sys = `${ADULT} По описанию персонажа собери его профиль близости: стиль в постели по умолчанию, жёсткие границы, мягкие (с условием), что гасит желание, тело (что учитывать всегда), слова в постели, либидо, фетиши с силой и контекстом, как он любит вне постели, тайные желания. Только то, что следует из описания, травм, тела и характера; не выдумывай лишнего.
Ответ — строго один JSON по-русски:
{"base":{"style":"tender|passion|play|he|she|free","note":"своими словами, 0–2 предложения","hard":["id из списка или своя короткая строка"],"soft":[{"t":"что","cond":"при каком условии"}],"after":"что ему нужно после","cold":"что гасит желание","bodyNote":"что в теле учитывать всегда","words":{"call":"как зовёт партнёра","never":"чего никогда не скажет","lang":"язык и манера"},"libido":{"lvl":3,"note":""},"exp":"опыт до этой истории, одна строка"},
"kinks":[{"k":"id из каталога или пусто","name":"коротко","state":"yes|maybe|fantasy|no","power":3,"chance":50,"role":"gives|gets|both","phases":["fore","act","peak","after","out"],"tones":[],"outside":false,"text":"как это у него, 1–3 предложения"}],
"romance":{"lang":{"words":0,"time":0,"gifts":0,"service":0,"touch":0},"gestures":[{"t":"жест","where":"any|home|public|apart"}],"melts":["что растапливает"],"hurts":["что ранит — не делать"]},
"wishes":[{"t":"тайное желание","hidden":true}]}
Границы-id: ${LIMITS.map(l => `${l.id} (${l.name})`).join(', ')}.
Каталог фетишей (id): ${KINKS.map(k => `${k.id} — ${k.name}`).join('; ')}.
До 14 фетишей; lvl, power — 1…5; chance — 0…100; языки любви — 0…5.`;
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
    const r = j?.romance || {};
    for (const [k] of LANGS) if (Number.isFinite(Number(r.lang?.[k])) && !p.romance.lang[k]) p.romance.lang[k] = clamp(Math.round(r.lang[k]), 0, 5);
    for (const g of arr(r.gestures)) { const x = fixGesture(g); if (x && !p.romance.gestures.some(y => similar(y.t, x.t) > 0.6)) { p.romance.gestures.push(x); n++; } }
    for (const m of arr(r.melts)) { const x = fixLine(m); if (x && !p.romance.melts.some(y => similar(y.t, x.t) > 0.6)) { p.romance.melts.push(x); n++; } }
    for (const m of arr(r.hurts)) { const x = fixLine(m); if (x && !p.romance.hurts.some(y => similar(y.t, x.t) > 0.6)) { p.romance.hurts.push(x); n++; } }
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

export function romanceMessages({ who, about = '', partner = '', p = null }) {
    const sys = `Ты помогаешь автору литературной ролевой. Как этот персонаж любит вне постели: языки любви, свои жесты, что его растапливает, что ранит. Ответ — строго один JSON по-русски: {"lang":{"words":0,"time":0,"gifts":0,"service":0,"touch":0},"gestures":[{"t":"конкретный жест, его манерой","where":"any|home|public|apart","ex":"строка прозой"}],"melts":["что растапливает"],"hurts":["что ранит — не делать"]}. Языки — 0…5, жестов 6–10, конкретных, не банальных.`;
    const user = [`Персонаж: ${who}`, partner ? `Любит: ${partner}` : '', about ? `Что о нём известно:\n${about}` : '', p?.romance?.gestures?.length ? `Уже есть: ${p.romance.gestures.map(g => g.t).join('; ')}` : ''].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}
export function applyRomance(p, j) {
    return applyCollected(p, { romance: { ...j, gestures: arr(j?.gestures).map(g => ({ ...g, ex: g?.ex ? [g.ex] : [] })) } });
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
