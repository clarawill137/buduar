// 🌸 Тело к телу (0.5 / волна Life 1.6) — по мотивам «кубика размера и тесноты» и «первого раза» TavernOS HUD
// (alewwi): идеи из описания, код свой (NOTICE.md). Её выбор 15.12 — пп. 65–66.
// В основе у человека: размер (у кого есть) и теснота (у кого есть) — выбрать или «кубиком» (бросается один раз и
// запоминается, «🎲 заново» — перебросить); «первый раз» — да / уже было. Когда в Life начинается секс, на сцену
// бросается свой кубик (расслаблены, торопятся, напряжена) — и модель знает, как тела подходят друг другу: легко,
// плотно, тесно. Первый раз — 🌸 плашка под постом, боль по кубику и иногда немного крови; сцена кончилась —
// «уже было» (с кем и когда), вернуть можно в основе.

export const SIZE = [['s', 'небольшой'], ['m', 'средний'], ['l', 'крупный'], ['xl', 'очень крупный']];
export const TIGHT = [['loose', 'свободно'], ['norm', 'обычно'], ['tight', 'тесно'], ['vtight', 'очень тесно']];
const rank = (list, k) => list.findIndex(x => x[0] === k) + 1;
const word = (list, k) => list.find(x => x[0] === k)?.[1] || '';
const d = (n, rng = Math.random) => 1 + Math.floor(rng() * n);
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Поле основы: { size, tight, first, firstWith, firstAt } — size/tight: '' | 'dice' | ключ; rolled — что выпало кубиком. */
export function fixFit(f) {
    const o = f && typeof f === 'object' ? f : {};
    const ok = (list, v) => (v === 'dice' || list.some(x => x[0] === v) ? v : '');
    return {
        size: ok(SIZE, str(o.size)), tight: ok(TIGHT, str(o.tight)),
        sizeRoll: SIZE.some(x => x[0] === o.sizeRoll) ? o.sizeRoll : '', tightRoll: TIGHT.some(x => x[0] === o.tightRoll) ? o.tightRoll : '',
        first: ['yes', 'no'].includes(o.first) ? o.first : '', firstWith: str(o.firstWith).slice(0, 60), firstAt: str(o.firstAt).slice(0, 20),
    };
}
export function rollSize(rng = Math.random) { const r = d(20, rng); return r <= 4 ? 's' : r <= 13 ? 'm' : r <= 18 ? 'l' : 'xl'; }
export function rollTight(rng = Math.random) { const r = d(20, rng); return r <= 3 ? 'loose' : r <= 12 ? 'norm' : r <= 18 ? 'tight' : 'vtight'; }
/** Что у него/неё на самом деле: выбранное или выпавшее (кубик бросается один раз и запоминается). */
export function sizeOf(fit, rng) { if (!fit?.size) return ''; if (fit.size !== 'dice') return fit.size; if (!fit.sizeRoll) fit.sizeRoll = rollSize(rng); return fit.sizeRoll; }
export function tightOf(fit, rng) { if (!fit?.tight) return ''; if (fit.tight !== 'dice') return fit.tight; if (!fit.tightRoll) fit.tightRoll = rollTight(rng); return fit.tightRoll; }

const MOOD = [[-1, 'расслаблены и готовы'], [0, ''], [1, 'напряжены и торопятся']];
const EASY = 'легко, без трения', SNUG = 'плотно — первые движения медленнее, нужна смазка или долгая прелюдия', TIGHT_ = 'тесно — без подготовки больно: медленно, бережно, с паузами', VERY = 'очень тесно — только с долгой подготовкой, и всё равно может быть больно';
// сумма рангов (размер 1–4 + теснота 1–4 ± кубик сцены): 2–4 легко, 5 плотно, 6–7 тесно, 8–9 очень тесно
const FEEL = ['', '', EASY, EASY, EASY, SNUG, TIGHT_, TIGHT_, VERY, VERY];
const PAIN = [[5, 'почти не больно'], [13, 'неприятно, тянущая боль в начале'], [18, 'больно — нужна пауза'], [20, 'очень больно — остановиться, переждать']];

/**
 * Кубики сцены: people — [{ key, name, p }]. Возвращает { pairs: [{ a, b, size, tight, mood, feel }], first: [{ name, key, pain, blood, with }] }.
 * Бросается один раз на сцену (ключ — начало сцены в Life), дальше то же.
 */
export function rollScene(people, rng = Math.random) {
    const pairs = [];
    const first = [];
    for (const A of people) for (const B of people) {
        if (A === B || !A.p || !B.p) continue;
        const s = sizeOf(A.p.base?.fit, rng), t = tightOf(B.p.base?.fit, rng);
        if (!s || !t) continue;
        const r6 = d(6, rng);
        const m = MOOD[r6 <= 2 ? 0 : r6 <= 4 ? 1 : 2];
        const score = Math.max(2, Math.min(9, rank(SIZE, s) + rank(TIGHT, t) + m[0]));
        pairs.push({ a: A.name, b: B.name, size: s, tight: t, mood: m[1], feel: FEEL[score] });
    }
    for (const P of people) {
        if (P.p?.base?.fit?.first !== 'yes') continue;
        const r = d(20, rng);
        const pain = PAIN.find(([n]) => r <= n)[1];
        const other = people.find(x => x !== P);
        first.push({ name: P.name, key: P.key, pain, roll: r, blood: d(100, rng) <= 35, with: other?.name || '' });
    }
    return { pairs, first };
}

export function sceneNote(res, short = (n) => n) {
    if (!res) return '';
    const rows = res.pairs.map(x => `у ${short(x.a)} — ${word(SIZE, x.size)}, у ${short(x.b)} — ${word(TIGHT, x.tight)}${x.mood ? ` (сегодня ${x.mood})` : ''}: ${x.feel}`);
    const firsts = res.first.map(x => `у ${short(x.name)} это ПЕРВЫЙ раз — ${x.pain}${x.blood ? ', немного крови' : ''}; волнение, неловкость, бережность партнёра`);
    if (!rows.length && !firsts.length) return '';
    return `[Тела в этой близости: ${[...rows, ...firsts].join('; ')}. Играй это телом и реакцией — дыхание, паузы, «подожди», — без лекций и без цифр.]`;
}

/** 🌸 под первым постом сцены. */
export function plaqueHtml(res, esc, short = (n) => n) {
    const f = res?.first || [];
    if (!f.length) return '';
    return `<div class="bd-first">${f.map(x => `<span>🌸 <b>Первый раз</b> · ${esc(short(x.name))}${x.with ? ` и ${esc(short(x.with))}` : ''} — ${esc(x.pain)}${x.blood ? ' · немного крови' : ''} <small>🎲 ${x.roll}</small></span>`).join('')}</div>`;
}

/** Сцена кончилась: «первый раз» → «уже было», с кем и когда. Возвращает, кому поменяла. */
export function closeFirst(res, profileOf, day = '') {
    const out = [];
    for (const x of res?.first || []) {
        const p = profileOf(x.key);
        const f = p?.base?.fit;
        if (!f || f.first !== 'yes') continue;
        f.first = 'no'; f.firstWith = x.with || ''; f.firstAt = day || '';
        out.push(x.name);
    }
    return out;
}
