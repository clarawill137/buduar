// ✦ Будуар 0.4 — ядро романтики (чистое: тестируется в node без таверны). Её просьба 12.12.2026: «Как пульт
// близости и будуар, нужно такое же для романтики». Устроено как страсть: основа (стабильный минимум романтики),
// карточки с силой, частотой и «когда», ступени пары, кубик решает, что всплывёт; сторож «никогда»; химия; машина.
// Моменты (когда что к месту) берутся из Life — «эмоц. близость» и её оттенок, место, «Сердца в сцене», праздники.

import { str, txt, arr, num, clamp, uid, norm, similar, short } from './kit.js';
import { RCARDS, RLIMITS, RSTYLES, RPRESETS, RWHEN, RTONES, RWHERE, FOCUSED, RPOWER_WORDS, LANG_TEXT, WARM_WORDS, RVIBES, DATE_PLACE, PUBLIC_PLACE, rcardById, rlimitById, rstyleById, guessCat } from './rcatalog.js';

const LANG_IDS = ['words', 'time', 'gifts', 'service', 'touch'];
const STATES = ['yes', 'maybe', 'fantasy', 'no'];
const ROLES = ['gives', 'gets', 'both'];
const WHEN_IDS = RWHEN.map(x => x[0]);
const TONE_IDS = RTONES.map(x => x[0]);
const WHERE_IDS = RWHERE.map(x => x[0]);

// ───────────── данные ─────────────

function fixLine(x) {
    if (typeof x === 'string') x = { t: x };
    if (!x || typeof x !== 'object' || !txt(x.t)) return null;
    return { id: str(x.id) || uid('l'), t: txt(x.t) };
}
export function fixRWish(x) {
    if (typeof x === 'string') x = { t: x };
    if (!x || typeof x !== 'object' || !txt(x.t)) return null;
    return { id: str(x.id) || uid('rw'), t: txt(x.t), hidden: x.hidden !== false, voiced: !!x.voiced, mes: Number.isFinite(x.mes) ? x.mes : null };
}
function fixRLimit(h) {
    if (typeof h === 'string') h = rlimitById(h) ? { k: h } : { t: h };
    if (!h || typeof h !== 'object') return null;
    const c = rlimitById(h.k);
    const t = txt(h.t) || c?.name || '';
    if (!t && !c) return null;
    return { id: str(h.id) || uid('rh'), k: c ? c.id : '', t };
}
function fixRSoft(x) {
    if (typeof x === 'string') x = { t: x };
    if (!x || typeof x !== 'object' || !txt(x.t)) return null;
    return { id: str(x.id) || uid('rs'), t: txt(x.t), cond: txt(x.cond) };
}
const sameSoft = (a, b) => similar(a.t, b.t) >= 0.5 || (!!norm(a.t) && norm(a.t) === norm(b.t));

/** Основа романтики — стабильный минимум: как он ухаживает по умолчанию, «никогда», «только если», слова, градус. */
export function fixRBase(b0) {
    const b = b0 && typeof b0 === 'object' ? b0 : {};
    const w = b.words && typeof b.words === 'object' ? b.words : {};
    const wr = b.warmth && typeof b.warmth === 'object' ? b.warmth : {};
    return {
        style: rstyleById(b.style) ? b.style : 'free',
        note: txt(b.note),
        hard: arr(b.hard).map(fixRLimit).filter(Boolean),
        soft: arr(b.soft).map(fixRSoft).filter(Boolean),
        words: { call: txt(w.call), never: txt(w.never), lang: txt(w.lang) },
        warmth: { lvl: clamp(Math.round(num(wr.lvl, 3)), 1, 5), note: txt(wr.note) },
        mend: txt(b.mend),        // как мирится
        closes: txt(b.closes),    // что его закрывает
        exp: txt(b.exp),          // как любил раньше
    };
}

/** Карточка романтики (как фетиш у страсти): сила, частота, кто кому, когда, где, оттенки, замок, ступени. */
export function fixRCard(k0) {
    const k = k0 && typeof k0 === 'object' ? k0 : null;
    if (!k) return null;
    const c = rcardById(k.k);
    const name = str(k.name) || c?.name || '';
    if (!name) return null;
    const w = k.with && typeof k.with === 'object' ? k.with : {};
    const sw = k.seenWith && typeof k.seenWith === 'object' ? k.seenWith : {};
    return {
        id: str(k.id) || uid('r'),
        k: c ? c.id : '',
        name,
        cat: str(k.cat) || c?.cat || guessCat(name),
        state: STATES.includes(k.state) ? k.state : 'yes',
        power: clamp(Math.round(num(k.power, 3)), 1, 5),
        chance: clamp(Math.round(num(k.chance, 45)), 0, 100),
        role: ROLES.includes(k.role) ? k.role : 'gives',
        when: [...new Set(arr(k.when).filter(x => WHEN_IDS.includes(x)))],
        tones: [...new Set(arr(k.tones).filter(x => TONE_IDS.includes(x)))],
        where: WHERE_IDS.includes(k.where) ? k.where : (c?.wr || 'any'),
        trust: clamp(Math.round(num(k.trust, 0)), 0, 100),
        text: txt(k.text),
        ex: arr(k.ex).map(txt).filter(Boolean).slice(0, 8),
        with: Object.fromEntries(Object.entries(w).filter(([, v]) => ['never', 'once', 'usual'].includes(v))),
        seenWith: Object.fromEntries(Object.entries(sw).map(([n, v]) => [n, Math.max(0, Math.round(num(v, 0)))])),
        on: k.on !== false,
        tags: arr(k.tags).map(x => str(x)).filter(Boolean),
        src: str(k.src) || 'hand',
        at: num(k.at, Date.now()),
    };
}

/** Жест 0.1–0.3 («💗 Нежность») → карточка романтики: id тот же (её взведённое в пульте не теряется). */
export function fromGesture(g) {
    if (typeof g === 'string') g = { t: g };
    if (!g || typeof g !== 'object' || !txt(g.t)) return null;
    const where = WHERE_IDS.includes(g.where) ? g.where : 'any';
    return fixRCard({
        id: str(g.id) || uid('r'), name: str(g.t, 80), text: str(g.t).length > 80 ? txt(g.t) : '', cat: guessCat(g.t), state: 'yes',
        power: g.power, chance: g.chance ?? 40, where, when: where === 'apart' ? ['apart'] : ['day', 'bond'], ex: g.ex, src: 'gesture',
    });
}

/** Романтика профиля: языки любви, основа, карточки, растапливает/ранит, тайные мечты. Жесты 0.3 переезжают в карточки. */
export function fixRomance(r0) {
    const r = r0 && typeof r0 === 'object' ? r0 : {};
    const lang = r.lang && typeof r.lang === 'object' ? r.lang : {};
    const cards = arr(r.cards).map(fixRCard).filter(Boolean);
    for (const g of arr(r.gestures)) {
        const c = fromGesture(g);
        if (c && !cards.some(x => x.id === c.id || norm(x.name) === norm(c.name))) cards.push(c);
    }
    return {
        lang: Object.fromEntries(LANG_IDS.map(k => [k, clamp(Math.round(num(lang[k], 0)), 0, 5)])),
        base: fixRBase(r.base),
        cards,
        melts: arr(r.melts).map(fixLine).filter(Boolean),
        hurts: arr(r.hurts).map(fixLine).filter(Boolean),
        wishes: arr(r.wishes).map(fixRWish).filter(Boolean),
        max: r.max === null || r.max === undefined || r.max === '' ? null : clamp(Math.round(num(r.max, 2)), 0, 9),
    };
}

/** Есть ли у него романтика, чтобы о ней говорить модели. */
export const hasRomance = (p) => {
    const r = p?.romance;
    if (!r) return false;
    return r.base.style !== 'free' || !!r.base.note || r.base.hard.length > 0 || r.cards.some(k => k.state !== 'no') || LANG_IDS.some(k => r.lang[k] > 0) || r.melts.length > 0 || r.hurts.length > 0 || r.wishes.length > 0;
};
/** Как он ухаживает — ведёт Будуар (Life «Внутри» тогда не шлёт свою строку «как ухаживает»). */
export const ownsCourt = (p) => { const b = p?.romance?.base; return !!b && (b.style !== 'free' || !!b.note || p.romance.cards.some(k => k.state === 'yes')); };

// ───────────── правки ─────────────

export function rAddFromCatalog(p, id, extra = {}) {
    const c = rcardById(id);
    if (!c) return null;
    const have = p.romance.cards.find(x => x.k === id);
    if (have) return have;
    // моменты и оттенки каталога — сразу в карточку: видно в листе и можно снять
    const k = fixRCard({ k: id, name: c.name, cat: c.cat, where: c.wr, when: [...c.wh], tones: [...c.tn], ...extra });
    p.romance.cards.push(k);
    return k;
}
export function rAddCustom(p, name, extra = {}) {
    const n = str(name);
    if (!n) return null;
    const have = p.romance.cards.find(x => norm(x.name) === norm(n));
    if (have) return have;
    const k = fixRCard({ name: n, cat: guessCat(n), ...extra });
    p.romance.cards.push(k);
    return k;
}
export function rAddLimit(p, kOrText) {
    const b = p.romance.base;
    const c = rlimitById(kOrText);
    if (c && b.hard.some(h => h.k === c.id)) return null;
    if (!c && b.hard.some(h => norm(h.t) === norm(kOrText))) return null;
    const h = fixRLimit(c ? { k: c.id } : { t: kOrText });
    if (h) b.hard.push(h);
    return h;
}
export function rApplyPreset(p, id) {
    const pr = RPRESETS.find(x => x.id === id);
    if (!pr) return false;
    for (const k of pr.hard) rAddLimit(p, k);
    for (const s of pr.soft) { const x = fixRSoft(s); if (x && !p.romance.base.soft.some(y => sameSoft(y, x))) p.romance.base.soft.push(x); }
    if (pr.style && p.romance.base.style === 'free') p.romance.base.style = pr.style;
    return true;
}

// ───────────── моменты, ступени, доступность ─────────────

/** «Когда» карточки: своё; пусто — по каталогу; нет в каталоге — между делом и на чувствах. */
export const rWhen = (k) => (k.when.length ? k.when : (rcardById(k.k)?.wh || ['day', 'bond']));
export const rk = (name) => norm(name);   // ключ партнёра в статусах

/** Статус карточки с этим человеком: never / once / usual. «Его» — их обычное, «мечта» — ещё не было. */
export function rWithStatus(k, partnerName) {
    const v = partnerName ? k.with?.[rk(partnerName)] : '';
    if (v) return v;
    return k.state === 'fantasy' ? 'never' : 'usual';
}
export function rPartnerCard(pp, k) {
    if (!pp?.romance) return null;
    return pp.romance.cards.find(x => (k.k && x.k === k.k) || norm(x.name) === norm(k.name)) || null;
}

/**
 * Какие моменты романтики идут сейчас — у пары, по Life. o: { partner, together, mood: { bondOn, btone, tone },
 * place, date, fest, partnerHurt, partnerStones }. → ['day', 'bond', …]
 */
export function momentsNow(o = {}) {
    if (!o.partner) return [];
    const m = o.mood || {};
    if (!o.together) return ['apart'];
    const out = ['day'];
    if (m.btone === 'apart') out.push('apart');
    if (m.bondOn && m.btone !== 'apart') out.push('bond');
    if (o.date || DATE_PLACE.test(String(o.place || ''))) out.push('date');
    if (m.btone === 'mend' || m.tone === 'makeup') out.push('mend');
    if (m.btone === 'comfort' || m.btone === 'care' || num(o.partnerHurt, 0) >= 2 || o.partnerStones) out.push('hard');
    if (o.fest) out.push('fest');
    return [...new Set(out)];
}
export const isFocused = (moments) => arr(moments).some(m => FOCUSED.includes(m));

/** Градус нежности — живой: 1–5 и что его двигает. f: { state, sleep, hurt, apart, partnerHurt, occasion } */
export function warmthNow(p, f = {}) {
    let v = p.romance.base.warmth.lvl;
    const why = [];
    if (f.state === 'sulky' || f.state === 'irritated') { v -= 1; why.push(f.state === 'sulky' ? 'дуется' : 'раздражён'); }
    if (f.state === 'sad' && f.apart) { v += 1; why.push('скучает'); }
    if (num(f.sleep, 0) >= 2) { v -= 1; why.push('не выспался'); }
    if (num(f.hurt, 0) >= 3) { v -= 1; why.push('ему самому больно'); }
    if (num(f.partnerHurt, 0) >= 2) { v += 1; why.push('ей плохо — бережнее'); }
    if (f.occasion) { v += 1; why.push('повод'); }
    return { lvl: clamp(v, 1, 5), why };
}

/** Можно ли карточку сейчас. cx: { moments, btone, where, trust, partner: { name, p }, scene: { focus[], off[], adj, first }, user } */
export function rEligible(p, k, cx) {
    if (k.state === 'no') return { ok: false, why: 'не его' };
    if (k.on === false) return { ok: false, why: 'на паузе' };
    const sc = cx.scene || {};
    if (arr(sc.off).includes(k.id)) return { ok: false, why: 'сегодня нет' };
    if (cx.user && k.role === 'gives') return { ok: false, why: 'это делает она сама' };
    const focus = arr(sc.focus).includes(k.id);
    const first = sc.first?.kid === k.id;
    const forced = focus || first;
    if (!forced && !rWhen(k).some(w => arr(cx.moments).includes(w))) return { ok: false, why: 'не тот момент' };
    if (!forced && k.where !== 'any' && cx.where && k.where !== cx.where) return { ok: false, why: 'не то место' };
    if (!forced && cx.btone && k.tones.length && !k.tones.includes(cx.btone)) return { ok: false, why: 'не тот оттенок' };
    if (k.trust && Number.isFinite(cx.trust) && cx.trust < k.trust) return { ok: false, why: `доверие ${cx.trust} < ${k.trust}` };
    const lim = rcardById(k.k)?.lim;
    if (lim && p.romance.base.hard.some(h => h.k === lim)) return { ok: false, why: 'своя граница' };
    const pp = cx.partner?.p || null;
    const pk = rPartnerCard(pp, k);
    if (pk?.state === 'no') return { ok: false, why: `у ${short(pp.name)} — нет` };
    if (lim && pp?.romance?.base.hard.some(h => h.k === lim)) return { ok: false, why: `граница ${short(pp.name)}` };
    const st = rWithStatus(k, cx.partner?.name);
    if (st === 'never' && !first) return { ok: false, why: 'ещё не было' };
    return { ok: true, focus, first, st, maybe: k.state === 'maybe' || pk?.state === 'maybe', pk };
}

/** Карточек за ответ: своё у профиля (0…9) или общее из ⚙. «Между делом» — не больше одной. */
export const rLimitOf = (p, s = {}) => (p?.romance?.max === null || p?.romance?.max === undefined ? clamp(Math.round(num(s.romMax, 2)), 1, 9) : clamp(Math.round(num(p.romance.max, 2)), 0, 9));

/** Броски по карточкам: код решает, что всплывёт. Взведённое в пульте — без броска. */
export function rRoll(p, cx, rng = Math.random, s = {}) {
    const all = [];
    const focused = isFocused(cx.moments);
    const warm = num(cx.warm, 3);
    const dayK = clamp(num(s.romDay, 30), 0, 100) / 100;
    for (const k of p.romance.cards) {
        const e = rEligible(p, k, cx);
        if (!e.ok) continue;
        let ch = k.chance;
        if (e.maybe) ch = Math.round(ch * 0.5);
        ch += (warm - 3) * 6;
        ch += num(cx.scene?.adj?.[k.id], 0) * 10;
        if (!focused && !e.focus && !e.first) ch = Math.round(ch * dayK);
        ch = clamp(ch, 0, 100);
        const roll = Math.floor(rng() * 100) + 1;
        all.push({ k, e, roll, ch, hit: e.focus || e.first || roll <= ch });
    }
    const lim = focused ? rLimitOf(p, s) : Math.min(1, rLimitOf(p, s));
    const forced = all.filter(x => x.hit && (x.e.focus || x.e.first)).sort((a, b) => b.k.power - a.k.power);
    let rest = all.filter(x => x.hit && !x.e.focus && !x.e.first);
    if (s.pickBy === 'fair') {
        rest = rest.slice();
        for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    } else rest.sort((a, b) => (b.k.power - a.k.power) || (a.roll - b.roll));
    return { all, pick: [...forced, ...rest].slice(0, Math.max(lim, forced.length)), lim, focused };
}

// ───────────── заметка модели ─────────────

const unq = (t) => String(t || '').trim().replace(/^[«"“„']+|[»"”']+$/g, '');
function cutEx(t, n = 360) {
    const s = txt(t).replace(/\s*\n+\s*/g, ' ');
    if (s.length <= n) return s;
    const cut = s.slice(0, n);
    let end = -1;
    for (const m of cut.matchAll(/[.!?…]+["»”)]*(?=\s)/g)) end = m.index + m[0].length;
    return end > n * 0.4 ? cut.slice(0, end).trim() : `${cut.replace(/\s+\S*$/, '').trim()}…`;
}
function roleText(k, nm, pn) {
    if (!pn) return k.role === 'gets' ? 'любит получать' : k.role === 'gives' ? 'делает' : 'вдвоём';
    return k.role === 'gives' ? `${nm} → ${pn}` : k.role === 'gets' ? `${pn} → ${nm}` : 'вдвоём';
}
export function rcardLine(x, P, pr, sc = {}) {
    const k = x.k;
    const nm = short(P.name);
    const pn = pr ? short(pr.name) : '';
    const pw = clamp(k.power + num(sc.adj?.[k.id], 0), 1, 5);
    const what = k.text || rcardById(k.k)?.d || k.name;
    const st = x.e.st === 'once' ? ' (у них это было однажды — уже не впервые, но ещё не привычка)' : '';
    const mb = x.e.maybe ? ' (осторожно: «может быть» — только если момент сам позовёт)' : '';
    const ex = k.ex.length ? ` Как звучит: «${unq(cutEx(k.ex[Math.floor(Math.abs(x.roll) % k.ex.length)]))}»` : '';
    return `${nm} — ${k.name} (${roleText(k, nm, pn)}, ${RPOWER_WORDS[pw]}): ${what}${st}${mb}.${ex}`;
}

function langTop(p, n = 2) {
    return Object.entries(p.romance.lang).filter(([, v]) => v >= 3).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => LANG_TEXT[k]);
}
const rlimitsOf = (p) => [...new Set(p.romance.base.hard.map(h => rlimitById(h.k)?.d || h.t).filter(Boolean))];

/**
 * Заметка романтики. I: { people: [{ key, name, user, p, mute, together, partner: { name, p } | null }], mood, place,
 * hearts: { date }, dateEv, fest, facts: { имя: { state, sleep, hurt, stones } }, trust(a, b), scene (сцена романтики:
 * focus, off, adj, first, cue), lift (её прямые просьбы — снятые «только если»), dreams, settings, userName, hot, rng }.
 * → { life, end, rolls: { key: бросок }, moments: { key: [моменты] } }. hot (идёт секс) — романтика молчит, кроме границ.
 */
export function buildRomance(I) {
    const s = I.settings || {};
    const rng = I.rng || Math.random;
    const sc = I.scene || {};
    const life = [];
    const end = [];
    const rolls = {};
    const moments = {};
    const un = short(I.userName || '') || 'она';
    if (s.romOn === false) return { life: '', end: '', rolls, moments };
    for (const P of arr(I.people)) {
        const p = P.p;
        if (!p?.romance || !hasRomance(p)) continue;
        const pr = P.partner || null;
        if (!pr) continue;
        const nm = short(P.name);
        const pn = short(pr.name);
        const f = I.facts?.[P.name] || {};
        const fp = I.facts?.[pr.name] || {};
        const ms = momentsNow({ partner: true, together: P.together !== false, mood: I.mood, place: I.place, date: !!(I.hearts?.date || I.dateEv), fest: !!I.fest, partnerHurt: fp.hurt, partnerStones: fp.stones >= 2 });
        moments[p.key] = ms;
        const lim = rlimitsOf(p);
        if (lim.length) end.push(P.user ? `с ${nm} НИКОГДА: ${lim.join('; ')}` : `${nm} с ${pn} НИКОГДА: ${lim.join('; ')}`);
        if (I.hot || P.mute) continue;
        if (P.user && P.together === false) { delete moments[p.key]; continue; }   // его в сцене нет: что на неё действует от него — сейчас ни к чему
        const say = (t) => life.push(String(t).replace(/\{\{char\}\}/gi, nm).replace(/\{\{user\}\}/gi, un));
        const focused = isFocused(ms);
        const b = p.romance.base;
        const apart = ms.includes('apart');
        const where = apart ? 'apart' : PUBLIC_PLACE.test(String(I.place || '')) ? 'public' : 'home';
        const warm = warmthNow(p, { state: f.state, sleep: f.sleep, hurt: f.hurt, apart, partnerHurt: fp.hurt, occasion: ms.includes('date') || ms.includes('fest') });
        if (P.user) {
            // её профиль: что на неё действует — ему к сведению; её поступки пишет она сама
            if (focused) {
                const bits = [];
                const lt = langTop(p);
                if (lt.length) bits.push(`любовь лучше всего слышит ${lt.join(' и ')}`);
                if (p.romance.melts.length) bits.push(`растапливает: ${p.romance.melts.map(x => x.t).join('; ')}`);
                if (p.romance.hurts.length) bits.push(`ранит — не делать: ${p.romance.hurts.map(x => x.t).join('; ')}`);
                if (bits.length) say(`[Романтика — ${nm}: ${bits.join('. ')}.]`);
            }
        } else {
            const st = rstyleById(b.style);
            const bits = [];
            if (st?.d) bits.push(`ухаживает по умолчанию — ${st.d}`);
            if (b.note) bits.push(b.note);
            const lt = langTop(p);
            if (lt.length) bits.push(`любит ${lt.join(' и ')}`);
            const w = b.words;
            if (w.call) bits.push(`зовёт ${pn}: ${w.call}`);
            if (focused) {
                const wl = [w.never && `никогда не скажет: ${w.never}`, w.lang && `о чувствах говорит так: ${w.lang}`].filter(Boolean);
                if (wl.length) bits.push(wl.join('; '));
                if (warm.lvl !== 3 || warm.why.length || b.warmth.note) bits.push(`нежность сейчас — ${WARM_WORDS[warm.lvl]}${warm.why.length ? ` (${warm.why.join(', ')})` : ''}${b.warmth.note ? `; ${b.warmth.note}` : ''}`);
                if (ms.includes('mend') && b.mend) bits.push(`мирится так: ${b.mend}`);
                if (b.closes) bits.push(`закрывается, когда: ${b.closes}`);
                if (p.romance.melts.length) bits.push(`его растапливает: ${p.romance.melts.map(x => x.t).join('; ')}`);
                if (p.romance.hurts.length) bits.push(`его ранит — не делать: ${p.romance.hurts.map(x => x.t).join('; ')}`);
                if (b.soft.length) bits.push(`только если: ${b.soft.map(x => `${x.t} — ${x.cond || 'только по её прямой просьбе'}${arr(I.lift).includes(x.id) ? ' (она прямо попросила — сейчас можно)' : ''}`).join('; ')}`);
            }
            if (bits.length) say(`[Романтика — ${nm} с ${pn}${apart ? ' (они сейчас не вместе)' : ''}: ${bits.join('. ')}.]`);
        }
        let trust = null;
        try { const t = I.trust?.(P.name, pr.name); trust = Number.isFinite(t) ? t : null; } catch { trust = null; }
        const cx = {
            moments: ms, btone: I.mood?.bondOn ? (I.mood?.btone || '') : '', where, trust, warm: warm.lvl, user: !!P.user,
            partner: { name: pr.name, p: pr.p || null },
            scene: { focus: arr(sc.focus?.[p.key]), off: arr(sc.off?.[p.key]), adj: sc.adj || {}, first: sc.first?.key === p.key ? sc.first : null },
        };
        const r = rRoll(p, cx, rng, s);
        rolls[p.key] = r;
        const firstK = cx.scene.first ? p.romance.cards.find(k => k.id === cx.scene.first.kid) : null;
        const pick = r.pick.filter(x => x.k !== firstK);
        if (pick.length) {
            if (P.user) say(`[Романтика — что ${nm} любит получать, к месту в этом ответе (кубик), от ${pn}: ${pick.map(x => rcardLine(x, P, pr, sc)).join(' | ')}. Только поступком ${pn}; за ${nm} не решать и не говорить.]`);
            else say(`[Романтика — к месту в этом ответе (выпало на кубике): ${pick.map(x => rcardLine(x, P, pr, sc)).join(' | ')}. Вплетай поступком, взглядом, мелочью — естественно, не объявляя и не перечисляя; каждое — только у того, чьё, на ${un} не переносить.]`);
        }
        if (firstK) say(`[Романтика — впервые у ${nm} и ${pn}: ${firstK.name} — ${firstK.text || rcardById(firstK.k)?.d || ''}. Раньше у них такого не было: неловко и по-настоящему, без репетиции; реакция другого важнее красоты жеста.]`);
        if (!P.user && s.romWishes !== false) {
            const hid = p.romance.wishes.filter(x => x.hidden && !x.voiced);
            if (hid.length && Math.floor(rng() * 100) + 1 <= num(s.romWishChance, 6)) {
                const w = hid[Math.floor(rng() * hid.length)];
                say(`[Романтика — тайная мечта ${nm} о них двоих (${pn} не знает): ${w.t}. Может проговориться краем, выдать себя взглядом или полусловом — только если момент сам подводит; не объявлять и не раскрывать целиком.]`);
            }
        }
    }
    for (const id of arr(sc.cue)) {
        const d = arr(I.dreams).find(x => x.id === id);
        if (d) life.push(`[Романтика — её заказ, сейчас к месту: пусть случится — ${d.t}. Он сам подводит к этому, или это выходит по ходу сцены — естественно, без объявлений; за ${un} не решать.]`);
    }
    const endText = end.length ? `[Романтика — границы, нарушать нельзя: ${end.join(' | ')}. Не «проверять» и не обходить намёком: если сцена тянет туда — персонаж выбирает другое, без объяснений вслух.]` : '';
    return { life: life.join('\n'), end: endText, rolls, moments };
}

// ───────────── сторож ─────────────

/** Строки для Летописца: границы романтики, карточки (для rseen), тайные мечты. */
export function rGuardInput(people) {
    const lim = [];
    const cards = [];
    const wishes = [];
    for (const P of arr(people)) {
        const r = P.p?.romance;
        if (!r || !P.partner) continue;
        const hs = r.base.hard.map(h => `${h.id} — ${rlimitById(h.k)?.d || h.t}`);
        if (hs.length) lim.push(`${P.name} (романтика): ${hs.join('; ')}`);
        // пары в сцене нет — ступени с ней двигает только разлука (письмо, звонок), а не танец с кем-то другим
        const ks = r.cards.filter(k => k.state !== 'no' && (P.together !== false || rWhen(k).includes('apart'))).map(k => `${k.id} — ${k.name}`);
        if (ks.length) cards.push(`${P.name}: ${ks.join('; ')}`);
        const ws = r.wishes.filter(w => w.hidden && !w.voiced).map(w => `${w.id} — ${w.t}`);
        if (ws.length) wishes.push(`${P.name}: ${ws.join('; ')}`);
    }
    return { lim, cards, wishes };
}

/** Слова в «кавычках» из «никогда не скажет» — их сторож ловит по тексту. */
export function quotedWords(t) {
    const out = [];
    for (const m of String(t || '').matchAll(/[«"“„]([^«»"“”„]{2,40})[»"”]/g)) {
        const w = m[1].trim();
        if (w && !out.some(x => norm(x) === norm(w))) out.push(w);
    }
    return out.slice(0, 12);
}
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Реплики поста: «в кавычках» и строки с тире (— Реплика, — сказал он). Слова-никогда и сюсюканье ищем только тут. */
export function speechOf(text) {
    const raw = String(text || '').replace(/<[^>]+>/g, ' ').replace(/[*_~`]+/g, '');
    const out = [];
    for (const m of raw.matchAll(/[«"“„]([^«»"“”„]{1,400})[»"”]/g)) out.push(m[1]);
    for (const line of raw.split(/\n+/)) if (/^\s*[—–-]\s/.test(line)) out.push(line);
    return out.join(' \n ');
}

/** Регекс-страховка романтики: каталог «никогда» и «слова-никогда» (у него в кавычках). → [{ who, lim, hid, q, src:'re', kind:'rom' }] */
export function rRegexHits(text, people) {
    const raw = String(text || '').replace(/<[^>]+>/g, ' ').replace(/[*_~`]+/g, '').replace(/\s+/g, ' ');
    const low = raw.toLowerCase().replace(/ё/g, 'е');
    const said = speechOf(text).replace(/\s+/g, ' ').toLowerCase().replace(/ё/g, 'е');
    const out = [];
    // находка в репликах → цитата из всего поста вокруг этого же слова
    const inSpeech = (re) => { const m = re.exec(said); if (!m) return null; const at = low.indexOf(m[0]); return at >= 0 ? { index: at, 0: m[0] } : null; };
    const quote = (m) => {
        const at = m.index;
        const a = Math.max(0, raw.lastIndexOf(' ', Math.max(0, at - 40)));
        const b = Math.min(raw.length, raw.indexOf(' ', Math.min(raw.length - 1, at + m[0].length + 40)) + 1 || raw.length);
        return raw.slice(a, b).trim();
    };
    for (const P of arr(people)) {
        const r = P.p?.romance;
        if (!r) continue;
        for (const h of r.base.hard) {
            const c = rlimitById(h.k);
            if (!c?.re) continue;
            for (const src of c.re) {
                let m = null;
                try { const re = new RegExp(src.replace(/ё/g, 'е'), 'i'); m = c.speech ? inSpeech(re) : re.exec(low); } catch { m = null; }
                if (!m) continue;
                out.push({ who: P.name, lim: c.name, hid: h.id, q: quote(m), src: 're', kind: 'rom' });
                break;
            }
        }
        if (P.user) continue;
        const never = [...quotedWords(r.base.words.never), ...quotedWords(P.p.base?.words?.never)];
        for (const w of never) {
            let m = null;
            try { m = inSpeech(new RegExp(`(?<![а-яеa-z])${reEsc(w.toLowerCase().replace(/ё/g, 'е'))}(?![а-яеa-z])`, 'i')); } catch { m = null; }
            if (!m) continue;
            out.push({ who: P.name, lim: `слово «${w}»`, hid: `w:${norm(w)}`, q: quote(m), src: 're', kind: 'rom' });
        }
    }
    return out;
}

/** Ступени пары: увиденная карточка двигает статус с партнёром. journal — журнал поста (свайп откатывает). */
export function applyRSeen(data, seen, partnerOf, mes = null, journal = null) {
    const out = [];
    for (const x of arr(seen)) {
        const p = data.profiles[x.key];
        const k = p?.romance?.cards.find(y => y.id === x.cid);
        const pn = partnerOf(x.who);
        if (!k || !pn) continue;
        const key = rk(pn);
        const prev = { with: k.with[key], seen: k.seenWith[key] };
        k.seenWith[key] = (k.seenWith[key] || 0) + 1;
        const was = rWithStatus(k, pn);
        let to = was;
        if (was === 'never') { to = 'once'; k.seenWith[key] = 1; }
        else if (was === 'once' && k.seenWith[key] >= 3) to = 'usual';
        if (to !== was) { k.with[key] = to; out.push({ who: x.who, card: k.name, from: was, to, mes }); }
        else if (!k.with[key]) k.with[key] = was;
        journal?.push({ t: 'rseen', who: x.who, key: x.key, cid: k.id, pk: key, name: k.name, from: was, to, prev, next: { with: k.with[key], seen: k.seenWith[key] } });
    }
    return out;
}
export function applyRVoiced(data, voiced, mes = null, journal = null) {
    const out = [];
    for (const x of arr(voiced)) {
        const w = data.profiles[x.key]?.romance?.wishes.find(y => y.id === x.wid);
        if (w && !w.voiced) {
            journal?.push({ t: 'rvoiced', who: x.who, key: x.key, wid: w.id, name: w.t, prev: { voiced: false, mes: w.mes }, next: { voiced: true, mes } });
            w.voiced = true; w.mes = mes; out.push({ who: x.who, t: w.t });
        }
    }
    return out;
}
/** Откат одной записи журнала романтики (бережно: поменяли с тех пор — не трогаю). */
export function rUndo(data, e) {
    if (e.t === 'rseen') {
        const k = data.profiles[e.key]?.romance?.cards.find(y => y.id === e.cid);
        if (!k || k.with[e.pk] !== e.next.with || k.seenWith[e.pk] !== e.next.seen) return;
        if (e.prev.with === undefined) delete k.with[e.pk]; else k.with[e.pk] = e.prev.with;
        if (e.prev.seen === undefined) delete k.seenWith[e.pk]; else k.seenWith[e.pk] = e.prev.seen;
    } else if (e.t === 'rvoiced') {
        const w = data.profiles[e.key]?.romance?.wishes.find(y => y.id === e.wid);
        if (w && w.voiced && w.mes === e.next.mes) { w.voiced = e.prev.voiced; w.mes = e.prev.mes; }
    }
}
export function rRedo(data, e) {
    if (e.t === 'rseen') {
        const k = data.profiles[e.key]?.romance?.cards.find(y => y.id === e.cid);
        if (!k) return;
        if (e.next.with === undefined) delete k.with[e.pk]; else k.with[e.pk] = e.next.with;
        if (e.next.seen === undefined) delete k.seenWith[e.pk]; else k.seenWith[e.pk] = e.next.seen;
    } else if (e.t === 'rvoiced') {
        const w = data.profiles[e.key]?.romance?.wishes.find(y => y.id === e.wid);
        if (w) { w.voiced = true; w.mes = e.next.mes; }
    }
}

// ───────────── химия романтики ─────────────

/** Два профиля наложением: карточки (совпадают / договариваются / нельзя / мечты / у одного) и языки любви. */
export function rchemistry(pa, pb) {
    const rows = new Map();
    const key = (k) => (k.k ? `c:${k.k}` : `n:${norm(k.name)}`);
    for (const k of pa.romance.cards) rows.set(key(k), { name: k.name, a: k, b: null });
    for (const k of pb.romance.cards) { const r = rows.get(key(k)); if (r) r.b = k; else rows.set(key(k), { name: k.name, a: null, b: k }); }
    const limA = new Set(pa.romance.base.hard.map(h => h.k).filter(Boolean));
    const limB = new Set(pb.romance.base.hard.map(h => h.k).filter(Boolean));
    const out = { match: [], talk: [], clash: [], dream: [], one: [], langs: [] };
    const want = (x) => x === 'yes' || x === 'maybe' || x === 'fantasy';
    for (const r of rows.values()) {
        const lim = rcardById((r.a || r.b).k)?.lim;
        const sa = r.a?.state || (lim && limA.has(lim) ? 'no' : '');
        const sb = r.b?.state || (lim && limB.has(lim) ? 'no' : '');
        const row = { name: r.name, a: sa, b: sb };
        if ((sa === 'no' && want(sb)) || (sb === 'no' && want(sa))) out.clash.push(row);
        else if (sa === 'yes' && sb === 'yes') out.match.push(row);
        else if ((sa === 'yes' || sa === 'maybe') && (sb === 'yes' || sb === 'maybe')) out.talk.push(row);
        else if (sa === 'fantasy' || sb === 'fantasy') out.dream.push(row);
        else if (want(sa) || want(sb)) out.one.push(row);
    }
    for (const k of LANG_IDS) {
        const a = pa.romance.lang[k];
        const b = pb.romance.lang[k];
        out.langs.push({ k, a, b, v: a >= 3 && b >= 3 ? 'ok' : Math.abs(a - b) >= 3 ? 'miss' : '' });
    }
    return out;
}

// ───────────── модели: машина, сбор, «как у него» ─────────────

const RSYS = 'Ты помогаешь автору литературной ролевой на русском. Нежно и трепетно, но не приторно и не инфантильно: без сиропа, сюсюканья и штампов вроде «сердце пропустило удар».';

export function rProfileBrief(p) {
    if (!p?.romance) return '';
    const b = p.romance.base;
    const st = rstyleById(b.style);
    return [
        st && st.id !== 'free' ? `Ухаживает: ${st.name}` : '',
        b.note ? `Своими словами: ${b.note}` : '',
        b.hard.length ? `Никогда: ${b.hard.map(h => rlimitById(h.k)?.name || h.t).join('; ')}` : '',
        p.romance.hurts.length ? `Ранит: ${p.romance.hurts.map(x => x.t).join('; ')}` : '',
        p.romance.cards.length ? `Уже записано: ${p.romance.cards.map(k => `${k.name} (${k.state})`).join('; ')}` : '',
    ].filter(Boolean).join('\n');
}

export function rmachineMessages({ who, about = '', p = null, partner = null, pp = null, vibes = [], n = 4, era = '' }) {
    const sys = `${RSYS} Ты — машина романтики: придумываешь романтические жесты, слова, ритуалы, свидания, заботу и сюрпризы, которые подходят именно этому персонажу — его характеру, прошлому, эпохе, рукам, языку и тому, как он любит. Не список «для всех», а его. Не повторяй уже записанное, не нарушай его «никогда» и того, что её ранит.
Ответ — строго один JSON по-русски: {"cards":[{"name":"2–5 слов","cat":"words|touch|care|gift|date|play|protect|old|quiet","state":"yes|maybe|fantasy","role":"gives|gets|both","power":1,"when":["day","bond","date","mend","hard","apart","fest"],"where":"any|home|public|apart","text":"как это у него: 2–4 предложения, конкретно, его манерой","ex":"одна строка прозой — как это звучит в посте","why":"почему ему подходит — по характеру или истории, одно предложение"}]}. power — 1…5; state yes — точно его, maybe — может быть, fantasy — хочет, но ещё не было; when — моменты: day — между делом, bond — сцена на чувствах, date — свидание, mend — после ссоры, hard — когда ей плохо, apart — в разлуке, fest — праздник. Ровно ${n} карточек.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}`,
        about ? `Что о нём известно:\n${about}` : '',
        p ? rProfileBrief(p) : '',
        partner ? `Любит: ${partner}${pp ? `\n${rProfileBrief(pp)}` : ''}` : '',
        vibes.length ? `Настрой выдачи: ${vibes.map(v => (RVIBES.find(x => x[0] === v) || [v, v])[1]).join(', ')}` : '',
    ].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

const D20 = (r) => (r <= 4 ? 1 : r <= 8 ? 2 : r <= 13 ? 3 : r <= 17 ? 4 : 5);
export function parseRMachine(j, { dice = false, rng = Math.random } = {}) {
    return arr(j?.cards).map(c => {
        const d = dice ? Math.floor(rng() * 20) + 1 : 0;
        const k = fixRCard({ name: c?.name, cat: c?.cat, state: c?.state, role: c?.role, power: dice ? D20(d) : c?.power, chance: 45, when: c?.when, where: c?.where, text: c?.text, ex: c?.ex ? [c.ex] : [], src: 'gen' });
        if (!k) return null;
        return { k, why: str(c?.why), d20: d };
    }).filter(Boolean);
}

export function rcollectMessages({ who, about = '', court = '', p = null, partner = '', era = '' }) {
    const sys = `${RSYS} По описанию персонажа собери, как он любит и ухаживает: стиль по умолчанию, жёсткие «никогда» в отношениях с ней, мягкие «только если», слова (как зовёт, чего не скажет, как говорит о чувствах), градус нежности, как мирится, что его закрывает, как любил раньше; языки любви; его романтические жесты и привычки с силой и моментами; что его растапливает и что ранит; тайные мечты о них двоих. Только то, что следует из описания, истории и характера; не выдумывай лишнего.
Ответ — строго один JSON по-русски:
{"base":{"style":"old|deed|warm|play|grumpy|bold|shy|free","note":"своими словами, 0–2 предложения","hard":["id из списка или своя короткая строка"],"soft":[{"t":"что","cond":"при каком условии"}],"words":{"call":"как зовёт её","never":"чего никогда не скажет — слова в «кавычках»","lang":"как говорит о чувствах"},"warmth":{"lvl":3,"note":""},"mend":"как мирится","closes":"что его закрывает","exp":"как любил до этой истории, одна строка"},
"lang":{"words":0,"time":0,"gifts":0,"service":0,"touch":0},
"cards":[{"k":"id из каталога или пусто","name":"коротко","state":"yes|maybe|fantasy|no","power":3,"chance":45,"role":"gives|gets|both","when":["day","bond","date","mend","hard","apart","fest"],"where":"any|home|public|apart","text":"как это у него, 1–3 предложения"}],
"melts":["что его растапливает"],"hurts":["что его ранит — не делать"],"wishes":[{"t":"тайная мечта о них двоих","hidden":true}]}
Никогда-id: ${RLIMITS.map(l => `${l.id} (${l.name})`).join(', ')}.
Каталог (id): ${RCARDS.map(k => `${k.id} — ${k.name}`).join('; ')}.
До 14 карточек; lvl, power — 1…5; chance — 0…100; языки любви — 0…5.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}`,
        about ? `Что о нём известно:\n${about}` : '',
        court ? `Life уже знает, как он ухаживает:\n${court}` : '',
        p ? rProfileBrief(p) : '',
        partner ? `Любит: ${partner}` : '',
    ].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

/** Собранное — в романтику профиля: пустое заполняется, списки — без дублей. Жесты старого вида — карточками. → сколько нового. */
export function applyRCollected(p, j) {
    let n = 0;
    const r = p.romance;
    const b = j?.base || {};
    if (rstyleById(b.style) && r.base.style === 'free' && b.style !== 'free') { r.base.style = b.style; n++; }
    for (const f of ['note', 'mend', 'closes', 'exp']) if (txt(b[f]) && !r.base[f]) { r.base[f] = txt(b[f]); n++; }
    for (const f of ['call', 'never', 'lang']) if (txt(b.words?.[f]) && !r.base.words[f]) { r.base.words[f] = txt(b.words[f]); n++; }
    if (b.warmth) { if (Number.isFinite(Number(b.warmth.lvl)) && r.base.warmth.lvl === 3) r.base.warmth.lvl = clamp(Math.round(b.warmth.lvl), 1, 5); if (txt(b.warmth.note) && !r.base.warmth.note) r.base.warmth.note = txt(b.warmth.note); }
    for (const h of arr(b.hard)) if (rAddLimit(p, str(h))) n++;
    for (const s of arr(b.soft)) { const x = fixRSoft(s); if (x && !r.base.soft.some(y => sameSoft(y, x))) { r.base.soft.push(x); n++; } }
    const lang = j?.lang || {};
    for (const k of LANG_IDS) if (Number.isFinite(Number(lang[k])) && !r.lang[k]) r.lang[k] = clamp(Math.round(lang[k]), 0, 5);
    const add = (k0) => {
        const c = rcardById(k0?.k);
        const name = str(k0?.name) || c?.name;
        if (!name || r.cards.some(x => (c && x.k === c.id) || norm(x.name) === norm(name) || similar(x.name, name) > 0.7)) return;
        const k = fixRCard({ ...(c ? { when: [...c.wh], tones: [...c.tn], where: c.wr } : {}), ...k0, k: c ? c.id : '', name, src: k0?.src || 'card' });
        if (k && c && !k.when.length) k.when = [...c.wh];
        if (k) { r.cards.push(k); n++; }
    };
    for (const k0 of arr(j?.cards).slice(0, 20)) add(k0);
    for (const g of arr(j?.gestures)) { const c = fromGesture(typeof g === 'object' ? { ...g, ex: g?.ex ? (Array.isArray(g.ex) ? g.ex : [g.ex]) : [] } : g); if (c) add({ ...c, src: 'card' }); }
    for (const m of arr(j?.melts)) { const x = fixLine(m); if (x && !r.melts.some(y => similar(y.t, x.t) > 0.6)) { r.melts.push(x); n++; } }
    for (const m of arr(j?.hurts)) { const x = fixLine(m); if (x && !r.hurts.some(y => similar(y.t, x.t) > 0.6)) { r.hurts.push(x); n++; } }
    for (const w of arr(j?.wishes)) { const x = fixRWish(w); if (x && !r.wishes.some(y => similar(y.t, x.t) > 0.6)) { r.wishes.push(x); n++; } }
    return n;
}

export function rdescribeMessages({ who, k, about = '', partner = '', era = '' }) {
    const c = rcardById(k.k);
    const sys = `${RSYS} Опиши, как этот романтический жест или привычка выглядит именно у этого персонажа: его манерой, руками, словами, характером, историей. Ответ — строго один JSON по-русски: {"text":"как это у него — 2–5 предложений, конкретно","ex":["строка прозой — как это звучит в посте","ещё одна","ещё одна"]}.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}`,
        `Что: ${k.name}${c ? ` — ${c.d}` : ''}; кто кому: ${k.role}; сила ${k.power}/5${k.text ? `\nСейчас записано: ${k.text}` : ''}`,
        partner ? `Любит: ${partner}` : '',
        about ? `Что о нём известно:\n${about}` : '',
    ].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

// ───────────── копия, слияние ─────────────

const clone = (x) => JSON.parse(JSON.stringify(x));
/** Копия романтики в другую эпоху: ступени и высказанные мечты — заново. */
export function resetRomance(r) {
    for (const k of r.cards) { k.with = {}; k.seenWith = {}; }
    for (const w of r.wishes) { w.voiced = false; w.mes = null; }
    return r;
}
/** Слить романтику src в dst: пустое заполнить, списки без дублей, своё не трогать. → сколько нового. */
export function mergeRomance(dst, src) {
    let n = 0;
    const a = dst.romance;
    const b = src.romance;
    if (!a || !b) return 0;
    for (const k of LANG_IDS) if (b.lang[k] && !a.lang[k]) a.lang[k] = b.lang[k];
    if (a.base.style === 'free' && b.base.style !== 'free') { a.base.style = b.base.style; n++; }
    for (const f of ['note', 'mend', 'closes', 'exp']) if (b.base[f] && !a.base[f]) { a.base[f] = b.base[f]; n++; }
    for (const f of ['call', 'never', 'lang']) if (b.base.words[f] && !a.base.words[f]) { a.base.words[f] = b.base.words[f]; n++; }
    if (b.base.warmth.note && !a.base.warmth.note) a.base.warmth.note = b.base.warmth.note;
    for (const h of b.base.hard) if (!a.base.hard.some(x => (h.k && x.k === h.k) || norm(x.t) === norm(h.t))) { a.base.hard.push({ ...h, id: uid('rh') }); n++; }
    for (const x of b.base.soft) if (!a.base.soft.some(y => sameSoft(y, x))) { a.base.soft.push({ ...x, id: uid('rs') }); n++; }
    for (const k of b.cards) {
        if (a.cards.some(x => (k.k && x.k === k.k) || norm(x.name) === norm(k.name))) continue;
        a.cards.push(fixRCard({ ...clone(k), id: uid('r') }));
        n++;
    }
    for (const f of ['melts', 'hurts']) for (const x of b[f]) if (!a[f].some(y => similar(y.t, x.t) > 0.6)) { a[f].push({ ...x, id: uid('l') }); n++; }
    for (const w of b.wishes) if (!a.wishes.some(y => similar(y.t, w.t) > 0.6)) { a.wishes.push({ ...w, id: uid('rw') }); n++; }
    if (a.max === null && b.max !== null) a.max = b.max;
    return n;
}

/** Коротко, как он ухаживает — для идей инициативы Life (Летописец придумывает «его» ухаживания, а не общие). */
export function courtBrief(p) {
    if (!p?.romance || !hasRomance(p)) return '';
    const r = p.romance;
    const st = rstyleById(r.base.style);
    const cards = r.cards.filter(k => k.state === 'yes' && k.on !== false).sort((a, b) => b.power - a.power).slice(0, 6).map(k => k.name.toLowerCase());
    const lt = langTop(p);
    return [st && st.id !== 'free' ? `ухаживает ${st.name.toLowerCase()}` : '', lt.length ? `любит ${lt.join(' и ')}` : '', cards.length ? `его жесты: ${cards.join(', ')}` : '', r.base.hard.length ? `никогда: ${r.base.hard.map(h => rlimitById(h.k)?.name || h.t).join(', ').toLowerCase()}` : ''].filter(Boolean).join('; ');
}

/** Её мечты романтики к месту: where — ключевые слова через запятую, place — где сцена. */
export function dreamsHere(list, { place = '', names = [] } = {}) {
    const hay = norm(place);
    return arr(list).filter(f => !f.done && (!arr(f.who).length || f.who.every(w => names.some(n => norm(n).includes(norm(w)) || norm(w).includes(norm(short(n))))))).map(f => {
        const keys = String(f.where || '').split(/[,;]/).map(norm).filter(Boolean);
        return { ...f, hit: keys.length ? keys.some(k => hay.includes(k)) : false };
    });
}

export { RSTYLES, RPRESETS, RLIMITS, RCARDS };
