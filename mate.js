// ✦ Будуар — кто с кем и кого тут нет совсем (без таверны, проверяется тестами). 0.6.1.
// Её «у Хеди Сэм» (24.12.2026): парой ставился первый по списку группы, а первым там Сэм; в 2013-м — Рассказчик, в 2014-м —
// Тони, её отец; у всех остальных парой всегда была она. Теперь пара — по тому, что знает Life («Семья», влечение), или
// как выбрала она сама. Рассказчик и родня парой не бывают, младше 18 — в Будуаре нет вообще.

import { arr, txt, norm } from './kit.js';

/** Рассказчик, мастер, голос хроники — не люди (тот же список, что в Life). */
export const isNarrator = (n) => /рассказчик|narrator|(^|[^а-яё])мастер([^а-яё]|$)|game ?master|(^|[^a-z])gm([^a-z]|$)|мнемозина/i.test(String(n || ''));

// ───────────── возраст ─────────────

const ONES = { один: 1, одна: 1, одного: 1, два: 2, две: 2, двух: 2, три: 3, трех: 3, четыре: 4, четырех: 4, пять: 5, пяти: 5, шесть: 6, шести: 6, семь: 7, семи: 7, восемь: 8, восьми: 8, девять: 9, девяти: 9,
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const TEENS = [[/^десят/, 10], [/^одиннадцат/, 11], [/^двенадцат/, 12], [/^тринадцат/, 13], [/^четырнадцат/, 14], [/^пятнадцат/, 15], [/^шестнадцат/, 16], [/^семнадцат/, 17], [/^восемнадцат/, 18], [/^девятнадцат/, 19],
    [/^ten$/, 10], [/^eleven$/, 11], [/^twelve$/, 12], [/^thirteen$/, 13], [/^fourteen$/, 14], [/^fifteen$/, 15], [/^sixteen$/, 16], [/^seventeen$/, 17], [/^eighteen$/, 18], [/^nineteen$/, 19]];
const TENS = [[/^двадцат/, 20], [/^тридцат/, 30], [/^сорок/, 40], [/^пят(?:ь|и)десят/, 50], [/^шест(?:ь|и)десят/, 60], [/^сем(?:ь|и)десят/, 70], [/^вос(?:емь|ьми)десят/, 80], [/^девяност/, 90],
    [/^twent(?:y|ies)$/, 20], [/^thirt(?:y|ies)$/, 30], [/^fort(?:y|ies)$/, 40], [/^fift(?:y|ies)$/, 50], [/^sixt(?:y|ies)$/, 60], [/^sevent(?:y|ies)$/, 70], [/^eight(?:y|ies)$/, 80], [/^ninet(?:y|ies)$/, 90]];
const BIG = /^(?:сто$|ста$|сот(?:ни|ен|ня)|двест|двухсот|трист|трехсот|\S+сот$|тысяч|тыщ|веков$|века$|hundred|thousand|centur|millenni)/;
const CHILD = /^(?:подрост|школьни|несовершеннолет|ребен|малыш|младен|новорожд|дошкол|teen|toddler|infant|newborn|child$|kid$|baby$|minor$|schoolboy$|schoolgirl$)/;
const TINY = /^(?:мес|недел|дн|день|сут|час|мин|month|week|day|hour|minute)/;
const LOOKS = /выгляд(?:ит|ят|ел\p{L}*)|на вид|внешне|телом|физически|биологически|(?<!\p{L})(?:looks?(?!\s+(?:after|for)(?!\p{L}))|appears?|biologically|physically|by the body)(?!\p{L})/giu;
const UNIT = /^\s*(?:['"’′″%]|(?:ft|cm|см|kg|кг|lbs?|фунт\p{L}*|шрам\p{L}*|scars?|раз|times)(?!\p{L}))/iu;
const REL_AFTER = /^[\s-]*(?:лет|год\p{L}*|years?)?\s*(?:моложе|старше|младше|younger|older)/iu;   // «на пять лет старше Хеди» — не его возраст
const REL_BEFORE = /(?:моложе|старше|младше|younger|older|разниц\p{L}*)[^,;.]{0,24}(?:на|by|в|of)\s*$/iu;

/** Числа в строке — цифрами и словами: [{ n, at, end }]. «Подросток», «teenager» — тоже возраст. */
function numbers(s) {
    const T = [...String(s).toLowerCase().replace(/ё/g, 'е').matchAll(/\d{1,3}(?:[ \u00a0\u202f,]\d{3})+(?!\d)|\d+|\p{L}+/gu)].map(m => ({ w: m[0], at: m.index, end: m.index + m[0].length }));
    const out = [];
    for (let i = 0; i < T.length; i++) {
        const t = T[i];
        const next = T[i + 1];
        let n = null;
        let end = t.end;
        if (/^\d/.test(t.w)) n = Number(t.w.replace(/\D/g, ''));
        else if (BIG.test(t.w)) n = 1000;
        else if (CHILD.test(t.w)) n = 10;
        else {
            const ten = TENS.find(([re]) => re.test(t.w));
            const teen = !ten && TEENS.find(([re]) => re.test(t.w));
            if (ten) {
                n = ten[1];
                if (next && next.at - t.end <= 2 && ONES[next.w]) { n += ONES[next.w]; end = next.end; i++; }
            } else if (teen) n = teen[1];
            else if (Object.hasOwn(ONES, t.w)) n = ONES[t.w];
        }
        if (n === null) continue;
        const after = T[i + 1];
        if (after && n < 1000 && after.at - end <= 2 && BIG.test(after.w)) { n = 1000; end = after.end; i++; }
        else if (after && after.at - end <= 2 && TINY.test(after.w)) { if (out.length) continue; n = 0; }
        if (REL_AFTER.test(s.slice(end, end + 24)) || REL_BEFORE.test(s.slice(Math.max(0, t.at - 44), t.at))) continue;
        out.push({ n, at: t.at, end, odd: UNIT.test(s.slice(end, end + 12)) });
    }
    return out;
}

/** Возраст из значения строки «Возраст»: сколько лет — и на сколько выглядит, если сказано; берём меньшее. → число или null. */
export function ageIn(value) {
    // «(род. 2001; старше сестры на 12 минут)» — не возраст, а «(выглядит на 15)» — возраст; дальше в той же строке бывает другое поле
    const s = String(value ?? '').split(/[\]}|]|[,;.]\s*\p{L}[\p{L} ]{1,24}[:=]/u)[0].replace(/\([^)]*\)?/g, m => (m.search(LOOKS) >= 0 ? m : ' '.repeat(m.length))).slice(0, 220);
    const all = numbers(s);
    if (!all.length) return null;
    const got = [all[0].n];
    for (const m of s.matchAll(LOOKS)) {
        const a = all.find(x => !x.odd && x.at >= m.index && x.at - m.index < 48);
        const b = all.findLast(x => !x.odd && x.end <= m.index && m.index - x.end < 24);
        if (a) got.push(a.n);
        if (b) got.push(b.n);
    }
    return Math.min(...got);
}

const LABEL = /(?:^|[\n;,{[(|])[\s"'*_#>•·–—-]*(?:current\s+|текущий\s+|полный\s+)?(?:age|возраст)["'*_]*\s*(?:\([^)\n]{0,60}\))?\s*["'*_]*\s*[:：=(—–-]+\s*([^\n]{1,220})/i;
/** Возраст из карточки или персоны — по строке «Возраст: …» / «Age: …». Строки нет — null (не знаю). */
export function ageOf(card) {
    const m = String(card ?? '').match(LABEL);
    return m ? ageIn(m[1]) : null;
}

/** Полных лет на дату истории: «ДД.ММ.ГГГГ» или «ГГГГ-ММ-ДД» (Life → «Возраст и знаки»). */
export function ageAt(dob, date) {
    const t = String(dob ?? '').trim();
    const a = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const b = t.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
    const [y, m, d] = a ? [+a[1], +a[2], +a[3]] : b ? [+b[3], +b[2], +b[1]] : [0, 0, 0];
    if (!y || !(date instanceof Date) || isNaN(date)) return null;
    const n = date.getFullYear() - y - (date.getMonth() + 1 < m || (date.getMonth() + 1 === m && date.getDate() < d) ? 1 : 0);
    return n >= 0 && n < 200 ? n : null;
}

/** Человек без карточки — из «Людей» Life: { age, role, bio }. */
export function ageOfNpc(x) {
    const a = ageIn(x?.age);
    if (a !== null) return a;
    for (const t of [x?.role, x?.bio]) {
        const m = String(t ?? '').match(/(?:^|[,;(—–-])\s*(\d{1,2}|\p{L}+(?:[ -]\p{L}+)?)\s*(?:лет|годик\p{L}*|года?|years? old|y\.?\s?o\.?)\s*(?=[,;).—–-]|$)/iu);
        const n = m ? numbers(m[1])[0]?.n : undefined;
        if (n !== undefined) return n;
    }
    return numbers(String(x?.role ?? '')).find(n => n.n === 10 && !/\d/.test(String(x.role).slice(n.at, n.end)))?.n ?? null;
}

// ───────────── родня ─────────────

/**
 * Кто они друг другу по «Семье» Life: links [{ a, b, rel }], parent — «a родитель b». → 'spouse', 'kin' или ''.
 * Родня: предок и потомок, братья и сёстры, общий предок, дядя и племянница, мачеха и отчим.
 */
export function kinOf(links, a, b, same = (x, y) => norm(x) === norm(y)) {
    const L = arr(links);
    const par = (x) => L.filter(l => l.rel === 'parent' && same(l.b, x)).map(l => l.a);
    const up = (x) => { const out = [x]; for (let i = 0; i < out.length && out.length < 40; i++) for (const p of par(out[i])) if (!out.some(y => same(y, p))) out.push(p); return out; };
    const tied = (x, y, rel) => L.some(l => l.rel === rel && ((same(l.a, x) && same(l.b, y)) || (same(l.a, y) && same(l.b, x))));
    const A = up(a);
    const B = up(b);
    if (A.some(x => B.some(y => same(x, y) || tied(x, y, 'sibling')))) return 'kin';
    if (par(a).some(x => tied(x, b, 'spouse')) || par(b).some(x => tied(x, a, 'spouse'))) return 'kin';
    return tied(a, b, 'spouse') ? 'spouse' : '';
}

const KIN = '(?:дочь|дочка|дочери|дочерью|сын|сына|сестра|сестры|брат|брата|мать|матери|отец|отца|мама|папа|тётя|дядя|бабушка|дедушка|племянник|племянница|внук|внучка|daughter|son|sister|brother|mother|father|uncle|aunt|niece|nephew)';
const NAME = '(\\p{Lu}[\\p{L}\'’]+(?:\\s+\\p{Lu}[\\p{L}\'’]+)?)';
/** Имена родни из шапки карточки: «…что Хеди Барлоу — его дочь», «отец Хеди Барлоу». Только шапка: ниже речь уже о других. */
export function kinNames(card) {
    const head = String(card ?? '').replace(/\s+/g, ' ').slice(0, 420);
    const out = [];
    for (const m of head.matchAll(new RegExp(`${NAME}\\s*(?:—|–|-|is)\\s*(?:его|её|ее|his|her)\\s+(?:\\p{Ll}+\\s+)?${KIN}(?!\\p{L})`, 'gu'))) out.push(m[1]);
    for (const m of head.matchAll(new RegExp(`(?<!\\p{L})${KIN}\\s+(?:of\\s+)?${NAME}`, 'gu'))) out.push(m[1]);
    return out;
}

// ───────────── пара ─────────────

/** Влечение, с которого Life считает их парой: у всех по умолчанию 30. */
export const DESIRE = 60;

/**
 * С кем он в паре. I: { user, people: [имена чата], same(a, b), can(a, b) — могут ли они быть парой, own(n) — её выбор
 * (имя, '-' — никого, '' — сам), spouses(n), ties(n) — чувства из Life [{ to, desire, love, closeness }], seen(n) — пара этой эпохи
 * из другого чата, romance(n) — заполнена ли у него романтика «с ней», filled(n) — заполнен ли профиль вообще }.
 * → { name, why }: own, back, kin, desire, seen, only, filled, user, none или '' — не знаю.
 */
export function pickMate(who, I) {
    const { same } = I;
    const own = I.own(who);
    if (own === '-') return { name: '', why: 'none' };
    if (own) return { name: own, why: 'own' };
    const all = arr(I.people).filter(n => !same(n, who));
    const ok = all.filter(n => I.can(who, n));
    const strong = (n) => arr(I.ties(n)).filter(t => t?.to && Number(t.desire) >= DESIRE && I.can(n, t.to))
        .sort((a, b) => (b.desire - a.desire) || ((b.love || 0) - (a.love || 0)) || ((b.closeness || 0) - (a.closeness || 0)))[0];
    const back = ok.find(n => { const o = I.own(n); return o && o !== '-' && same(o, who); });
    if (back) return { name: back, why: 'back' };
    const wed = arr(I.spouses(who)).find(n => I.can(who, n));
    if (wed) return { name: wed, why: 'kin' };
    const love = strong(who);
    if (love) return { name: love.to, why: 'desire', n: Math.round(love.desire) };
    const seen = I.seen(who);
    if (seen && I.can(who, seen)) return { name: seen, why: 'seen' };
    if (same(who, I.user)) {
        if (ok.length === 1) return { name: ok[0], why: 'only' };
        // заполнен профиль только у одного — и он не чей-то ещё
        const f = ok.filter(n => I.filled(n) && !I.own(n) && !arr(I.spouses(n)).length && !strong(n));
        return f.length === 1 ? { name: f[0], why: 'filled' } : { name: '', why: '' };
    }
    if (!all.some(n => same(n, I.user)) || !I.can(who, I.user)) return { name: '', why: '' };
    if (ok.length === 1) return { name: I.user, why: 'only' };
    // про её пару ничего не известно (новый чат) или романтику «с ней» она заполнила ему сама — тогда он с ней
    const hers = pickMate(I.user, I).name;
    return !hers || same(hers, who) || I.romance(who) ? { name: I.user, why: 'user' } : { name: '', why: '' };
}

// ───────────── «собрано не под того» — переписать под настоящую пару ─────────────

/** Все строки профиля, где может быть речь о паре: [{ what, t, get(), set(v) }]. Границы, тело и цифры от пары не зависят. */
export function textSlots(p) {
    const out = [];
    const add = (what, o, f) => { const t = txt(o?.[f]); if (t) out.push({ what, t, get: () => o[f], set: (v) => { o[f] = v; } }); };
    const words = (w, tag) => { add(`как зовёт пару${tag}`, w, 'call'); add(`чего паре никогда не скажет${tag}`, w, 'never'); add(`язык и речь с парой${tag}`, w, 'lang'); };
    const b = p.base;
    words(b.words, ', в постели');
    add('основа в постели', b, 'note');
    add('желание', b.libido, 'note');
    add('что нужно после', b, 'after');
    add('что гасит', b, 'cold');
    add('опыт', b, 'exp');
    for (const x of b.soft) { add('только если — что', x, 't'); add('только если — когда можно', x, 'cond'); }
    for (const k of p.kinks) { add(`фетиш «${k.name}»`, k, 'text'); k.ex.forEach((_, n) => add(`пример к «${k.name}»`, k.ex, n)); }
    for (const w of p.wishes) add('тайное желание', w, 't');
    for (const m of Object.values(p.modeNotes || {})) add('каков вне постели', m, 'note');
    const r = p.romance;
    words(r.base.words, ', в отношениях');
    add('основа романтики', r.base, 'note');
    add('нежность', r.base.warmth, 'note');
    add('как мирится', r.base, 'mend');
    add('когда закрывается', r.base, 'closes');
    add('опыт в любви', r.base, 'exp');
    for (const x of r.base.soft) { add('в романтике только если — что', x, 't'); add('в романтике только если — когда можно', x, 'cond'); }
    for (const k of r.cards) { add(`романтика «${k.name}»`, k, 'text'); k.ex.forEach((_, n) => add(`пример к «${k.name}»`, k.ex, n)); }
    for (const x of r.melts) add('что растапливает', x, 't');
    for (const x of r.hurts) add('что ранит', x, 't');
    for (const w of r.wishes) add('тайная мечта', w, 't');
    return out;
}

/** Собирали ли профиль моделью (или заполнено «как зовёт пару») — тогда смена пары его портит. p — и сырой, из файла. */
export const madeByModel = (p) => [...arr(p?.kinks), ...arr(p?.romance?.cards)].some(k => k?.src === 'card') || !!txt(p?.base?.words?.call) || !!txt(p?.romance?.base?.words?.call);

export function retargetMessages({ who, from, to, slots, about = '', era = '' }) {
    const sys = `Ты редактор профиля персонажа для взрослой литературной ролевой: все персонажи совершеннолетние, всё — по обоюдному согласию. Профиль собрали с ошибкой: парой посчитали не того человека — ${from}. На самом деле пара — ${to}.
Верни ТОЛЬКО строки, которые из-за этого неверны: назван ${from} или речь явно про него; как зовёт пару и что говорит ей — если с ${to} это иначе. Остальные строки верны и от пары не зависят — их не возвращай. Манера и длина — как были; новых фактов не придумывай, опирайся на описание.
Ответ — строго один JSON по-русски: {"lines":[{"n":номер строки,"t":"строка целиком, исправленная, без пометки в скобках"}]}. Менять нечего — {"lines":[]}.`;
    const user = [
        `Персонаж: ${who}${era ? ` · эпоха: ${era}` : ''}\nПара: ${to} (не ${from})`,
        about ? `Что о нём известно:\n${about}` : '',
        `Строки профиля:\n${slots.map((s, i) => `${i + 1}. [${s.what}] ${s.t.replace(/\s*\n+\s*/g, ' ')}`).join('\n')}`,
    ].filter(Boolean).join('\n\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

/** Исправленные строки — на места. → что поменялось: [{ s, was, now }] (для «вернуть как было»). */
export function applyRetarget(slots, j) {
    const out = [];
    const done = new Set();
    for (const x of arr(j?.lines)) {
        const i = Number(x?.n) - 1;
        const s = Number.isInteger(i) ? slots[i] : null;
        const t = txt(x?.t).replace(/^\d+[.)]\s*/, '').replace(new RegExp(`^\\[${(s?.what || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\s*`), '');
        if (!s || !t || done.has(i) || norm(t) === norm(s.t)) continue;
        done.add(i);
        out.push({ s, was: s.get(), now: t });
        s.set(t);
    }
    return out;
}
/** Ступени («было однажды», «обычное») писались на того, кто стоял парой по ошибке, — отдать настоящей паре; своё у неё не трогать. */
export function moveSteps(p, from, to) {
    const a = norm(from);
    const b = norm(to);
    if (!a || !b || a === b) return;
    for (const k of [...p.kinks, ...p.romance.cards]) {
        if (k.with[a] !== undefined && k.with[b] === undefined) { k.with[b] = k.with[a]; k.seenWith[b] = k.seenWith[a] || 0; }
        delete k.with[a];
        delete k.seenWith[a];
    }
}
/** Вернуть как было — только там, где с тех пор ничего не правили. → сколько вернулось. */
export function undoRetarget(list) {
    let n = 0;
    for (const x of arr(list)) if (x.s.get() === x.now) { x.s.set(x.was); n++; }
    return n;
}
