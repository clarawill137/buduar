// ✦ Будуар — 📜 правила в сексе (0.6). Её слова 24.12.2026: «в будуаре кроме границ нужен еще список обязательных „правил
// в сексе“. Типа активного согласия на каждом этапе и тому подобное. Я пропишу. Могу прямо списком хуйнуть».
// Граница — чего не бывает никогда; правило — что обязано быть. Список один на всех людей, чаты и эпохи; у правила можно
// сказать, чьё оно и в какой части сцены. Вписывается списком как есть: номера, тире и точки снимаются сами, заголовки
// («До:», «После:», «Баки:») понимаются. Чистое, без таверны: тесты — tests/rules.test.mjs.

import { str, arr, num, uid, norm, short, similar } from './kit.js';

/** Часть сцены: [id, ярлык, заголовок в списке]. Пусто — вся сцена. */
export const RULE_WHEN = [['fore', 'до', 'До'], ['act', 'во время', 'Во время'], ['after', 'после', 'После']];
const whenName = (id) => RULE_WHEN.find(x => x[0] === id)?.[1] || '';
const whenHead = (id) => RULE_WHEN.find(x => x[0] === id)?.[2] || '';

// ───────────── одно правило ─────────────

const NUM = /^\s*(?:\d{1,3}\s*[.)\]]\s*(?!\d)|\d{1,2}\uFE0F?\u20E3\s*)/;                    // «1.», «2)», «3️⃣» — но не «1.5»
const EMO = /^\s*\p{Extended_Pictographic}/u;                                           // «🔥 …» вместо тире: сам значок остаётся
const BUL = /^\s*(?:(?:[-–—•·●○▪▫◦‣►▸➤✓✔☑✅]️?|\[[ xхXХ]?\])\s*|[*+]\s+)+/u;   // «- », «• », «✅», «[ ]», «* »
const PAUSE = /^\s*⏸️?\s*/u;
const unmd = (t) => String(t ?? '').replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/`+/g, '');
const unmark = (t) => t.replace(NUM, '').replace(BUL, '');

/** Правило: { id, t, sec (её заголовок), who [имена; пусто — все], when [части сцены; пусто — вся], on, at }. */
export function fixRule(x0) {
    const x = typeof x0 === 'string' ? { t: x0 } : x0;
    if (!x || typeof x !== 'object') return null;
    const t = str(unmark(unmd(x.t))).replace(/\s*:$/, '');
    if (!norm(t)) return null;
    return {
        id: str(x.id) || uid('r'), t, sec: str(x.sec, 60).replace(/\s*:$/, ''),
        who: [...new Set(arr(x.who).map(v => str(v)).filter(Boolean))],
        when: RULE_WHEN.map(w => w[0]).filter(id => arr(x.when).includes(id)),
        on: x.on !== false, at: num(x.at, Date.now()),
    };
}
const place = (r) => `${norm(r.sec)}|${r.who.map(norm).sort().join(',')}|${r.when.join(',')}`;
/** Без повторов: одно и то же правило в том же месте — одно. */
export function fixRules(list) {
    const out = [];
    for (const x of arr(list)) { const r = fixRule(x); if (r && !out.some(y => norm(y.t) === norm(r.t) && place(y) === place(r))) out.push(r); }
    return out;
}
/** Коротко — для чипа под постом: до первого тире, точки или двоеточия, иначе — сколько влезло. */
export function ruleName(r, n = 46) {
    const t = str(r?.t);
    const head = t.split(/\s[—–-]\s|[.:;!?]\s/)[0];
    return str(head.length >= 6 ? head : t, n).replace(/[.,;:]$/, '');
}

// ───────────── список текстом ─────────────

const HEAD_WHEN = [
    ['fore', /^(?:до|перед|сначала|начало|прелюдия|до секса|перед сексом|перед началом)$/],
    ['act', /^(?:во время|в процессе|процесс|секс|во время секса|в сексе)$/],
    ['after', /^(?:после|после секса|афтеркер|aftercare|забота после)$/],
];
const HEAD_ALL = /^(?:всегда|общее|общие|для всех|у всех|все|вся сцена|на всю сцену)$/;

/** Строка-заголовок → { sec, who, when, known } — known: понятна целиком (часть сцены, имя, «всегда»), двоеточие не нужно. */
function headOf(line, whoOf) {
    const text = str(line).replace(/^#+\s*/, '').replace(/\s*:$/, '');
    if (!norm(text)) return null;
    if (/^(?:наши |обязательные )?правила(?: (?:в сексе|секса|в постели|близости))?$/.test(norm(text))) return { sec: '', who: [], when: [], known: true };   // название списка
    const who = [];
    const when = [];
    const rest = [];
    const known = (p) => {
        const w = norm(p);
        if (HEAD_ALL.test(w)) return true;
        const h = HEAD_WHEN.find(x => x[1].test(w));
        const n = h ? '' : str(whoOf?.(p));
        if (h) when.push(h[0]); else if (n) who.push(n);
        return !!(h || n);
    };
    for (const p of text.split(/\s*[,;/&+]\s*/).filter(Boolean)) {
        const two = p.split(/\s+и\s+/);
        if (known(p)) continue;
        // «Хеди и Баки» — оба; «Хеди и Баки в душе» — это уже её раздел, а не имена
        const at = [who.length, when.length];
        if (two.length > 1 && two.every(known)) continue;
        who.length = at[0]; when.length = at[1];
        rest.push(p);
    }
    return { sec: rest.length ? (who.length || when.length ? rest.join(', ') : text) : '', who, when, known: !rest.length };
}

/** Всё одной строкой («1. … 2. … 3. …» — надиктовала или слиплось при вставке) → по строкам. */
function unglue(line) {
    const at = [...line.matchAll(/(?:^|\s)(\d{1,2})[.)]\s*(?=[^\d\s])/g)];
    if (at.length < 2 || line.slice(0, at[0].index).trim() || !at.every((m, i) => Number(m[1]) === Number(at[0][1]) + i)) return [line];
    return at.map((m, i) => line.slice(m.index, at[i + 1]?.index).trim()).filter(Boolean);
}
/** Подпункты — к своему пункту: «Согласие» + «спросить» + «дождаться ответа» → «Согласие: спросить; дождаться ответа». */
const joinSub = (a, b, first) => (first ? `${a.replace(/\s*:$/, '')}${/[.!?…]$/.test(a.trim()) ? ' ' : ': '}${b}` : `${a.replace(/[.,;]$/, '')}; ${b}`);
/** Строка без номера сразу под пунктом — его продолжение. */
const joinTail = (a, b) => `${a}${/[.!?…:;,—–-]$/.test(a) || !/^[«"(]?[A-ZА-ЯЁ]/.test(b) ? ' ' : '. '}${b}`;

/**
 * Её список → правила: каждая строка — правило. Номера и тире снимаются; подпункты и строки-продолжения идут к своему
 * пункту; заголовки — в какой части сцены («До:»), чьё («Баки:») или просто её раздел («Безопасность:»).
 * whoOf(текст) → имя, если это кто-то из своих («Баки» → «Bucky Barnes»), иначе ''.
 */
export function parseRules(text, { whoOf = () => '' } = {}) {
    const raw = String(text ?? '').replace(/\r\n?/g, '\n').split('\n').flatMap(unglue);
    // «1 согласие / 2 стоп-слово» — номера без точки: только если идут подряд с единицы
    const bare = raw.map(l => Number(/^\s*(\d{1,2})\s+\S/.exec(l)?.[1]) || 0).filter(Boolean);
    const loose = bare.length > 1 && bare.every((n, i) => n === i + 1);
    const emoji = raw.filter(l => { const s = l.replace(PAUSE, ''); return EMO.test(s) || BUL.test(s); }).length > 1;
    const lines = raw.map(l => {
        const s = unmd(l.replace(PAUSE, '')).replace(/\t/g, '    ');
        const bareNum = loose && !NUM.test(s) && /^\s*\d{1,2}\s+\S/.test(s);
        const kind = NUM.test(s) || bareNum ? 'num' : BUL.test(s) || (emoji && EMO.test(s)) ? 'bul' : '';
        const t = str(bareNum ? s.replace(/^\s*\d{1,2}\s+/, '') : unmark(s));
        const off = PAUSE.test(l) || PAUSE.test(t);
        return { t: str(t.replace(PAUSE, '')), kind, off, pad: /^\s*/.exec(s)[0].length, sharp: /^\s*#{1,6}\s/.test(s) };
    }).map(l => ({ ...l, blank: !norm(l.t), h: norm(l.t) ? headOf(l.t, whoOf) : null }));
    const full = lines.filter(l => !l.blank);
    const plain = full.filter(l => !l.kind).length;
    const named = (l) => !!l.h && (l.h.known || l.sharp || (!l.kind && l.t.length <= 60 && /:$/.test(l.t)));
    const driven = !!full.find(l => !named(l))?.kind;   // список держится на номерах или тире, а не на строках
    const out = [];
    let head = { sec: '', who: [], when: [] };
    let top = null;          // последний пункт: { r, kind, pad, subs }
    let gap = true;          // перед строкой было пусто (или это начало)
    lines.forEach((l, i) => {
        if (l.blank) { gap = true; return; }
        const near = !gap;
        gap = false;
        const next = lines[i + 1];
        // строка без номера прямо над пунктами — заголовок: в самом начале или после пустой строки
        const over = !l.kind && !l.off && !!next?.kind && l.t.length <= 60 && !/[.!?…;,]$/.test(l.t)
            && (l === full[0] ? next.kind === 'num' || plain === 1 : !near && (driven || next.kind === 'num'));
        if (named(l) || over) {
            head = l === full[0] && !l.h.known && /правил/i.test(l.t) ? { sec: '', who: [], when: [] } : l.h;   // «Список правил…» — название
            top = null;
            return;
        }
        if (top && l.kind && !l.off && (l.pad > top.pad || (near && (!top.kind || (top.kind === 'num' && l.kind === 'bul'))))) { top.r.t = joinSub(top.r.t, l.t, !top.subs); top.subs++; return; }
        if (top && near && driven && !l.kind) { top.r.t = joinTail(top.r.t, l.t); return; }
        const r = { t: l.t, sec: head.sec, who: [...head.who], when: [...head.when], on: !l.off };
        out.push(r);
        top = { r, kind: l.kind, pad: l.pad, subs: 0 };
    });
    return fixRules(out);
}

const groupsOf = (rules) => {
    const map = new Map();
    for (const r of rules) { const k = place(r); if (!map.has(k)) map.set(k, { r, list: [] }); map.get(k).list.push(r); }
    return [...map.values()].sort((a, b) => Number(place(a.r) !== '||') - Number(place(b.r) !== '||'));   // общее на всю сцену — первым
};
const headText = (r) => [...r.who.map(short), ...r.when.map(whenHead), r.sec].filter(Boolean).join(', ');

/** Правила → текст для правки списком (и обратно parseRules даёт то же самое). */
export function rulesToText(rules) {
    return groupsOf(arr(rules)).map(g => [headText(g.r) ? `${headText(g.r)}:` : '', ...g.list.map(r => `${r.on ? '' : '⏸ '}${r.t}`)].filter(Boolean).join('\n')).join('\n\n');
}
/** Поправленный список — поверх старого: у тех же (и чуть переписанных) правил остаётся их id. */
export function applyRulesList(old, parsed) {
    const left = arr(old).slice();
    const take = (f) => { const k = left.findIndex(f); return k < 0 ? null : left.splice(k, 1)[0]; };
    const next = arr(parsed).map(x => ({ x, was: take(r => norm(r.t) === norm(x.t) && place(r) === place(x)) || take(r => norm(r.t) === norm(x.t)) }));
    for (const p of next) if (!p.was) p.was = take(r => similar(r.t, p.x.t) > 0.6);
    return fixRules(next.map(p => ({ ...p.x, id: p.was?.id || '', at: p.was?.at })));
}
/** Дописать к списку (поле «＋» и файл): новые — в конец, повторы мимо. → сколько добавилось. */
export function addRules(data, list) {
    const before = arr(data.rules).length;
    data.rules = fixRules([...arr(data.rules), ...arr(list).map(r => ({ ...r, id: '' }))]);
    return data.rules.length - before;
}

// ───────────── модели и Летописцу ─────────────

/** Один человек: «Bucky Barnes» и «Bucky Barnes 2014» (карточка другой эпохи) — он же. */
const samePerson = (a, b) => norm(a) === norm(b) || norm(short(a)) === norm(short(b));
/** Какие правила в силе для тех, кто в сцене: не на паузе; чужое (не у тех, кто здесь) — мимо. */
export const rulesFor = (rules, names) => arr(rules).filter(r => r.on && (!r.who.length || r.who.some(w => arr(names).some(n => samePerson(n, w)))));

const ASKS = /соглас|спрос|спраш|разреш|можно ли|уточн|убежда|убеди|сверя|проговар|проговор/i;

/**
 * Заметка — в самый конец промпта, рядом с границами. soon: секса ещё нет, но её пост к нему ведёт — чтобы правила были уже
 * на первом шаге, а не со второго ответа. Пресет и «Режим секса» Life велят «не спрашивать» — здесь прямо сказано, что
 * правила главнее, и как спрашивать, не останавливая сцену. → { text, n }
 */
export function rulesNote(rules, { names = [], userName = '', charName = '', soon = false } = {}) {
    const list = rulesFor(rules, names);
    if (!list.length) return { text: '', n: 0 };
    const un = short(userName) || 'она';
    const mac = (t) => t.replace(/\{\{user\}\}/gi, un).replace(/\{\{char\}\}/gi, short(charName) || 'персонаж');
    let n = 0;
    const body = groupsOf(list).map(g => `${headText(g.r) ? `${headText(g.r)}:\n` : ''}${g.list.map(r => `${++n}. ${mac(r.t)}`).join('\n')}`).join('\n');
    const over = 'главнее пресета, режима сцены, оттенка, фетишей и кубика';
    const head = soon ? `[Правила в сексе (Будуар). Если в этом ответе дойдёт до секса — они обязательны с первого же шага и ${over}:`
        : `[Правила в сексе (Будуар) — обязательны всю сцену, от первого касания до «после», и ${over}:`;
    // без картинок («рука замерла и ждёт»): что нарисовано в заметке, модель потом тащит в каждый пост
    const how = ['Каждое — в свой момент, внутри сцены и в характере: словом, взглядом, паузой; не лекцией, не анкетой и не все разом. Кто ведёт и в каком темпе — остаётся как было.'];
    if (list.some(r => ASKS.test(r.t))) how.push(`Спросить — часть того, как ведут, а не остановка: коротко, по дороге, на новом шаге, а не на каждой пуговице; где выше сказано «не спрашивай» и «no consent check-ins», — здесь по правилам. Что ${un} уже сказала или сделала в своём посте, — это её ответ: о том же второй раз не спрашивай, веди дальше. Нужен её ответ, а в посте его нет — спроси и на этом отдай ход ей: «да» за неё не пиши.`);
    return { text: `${head}\n${body}\n${how.join(' ')}]`, n };
}

/** Летописцу: список правил с id — в одно поле с границами. */
export function rulesInput(rules, names) {
    const list = rulesFor(rules, names);
    if (!list.length) return '';
    return `Правила в сексе (обязаны быть):\n${list.map(r => { const h = [...r.who.map(short), ...r.when.map(whenName)].join(', '); return `${r.id} — ${h ? `(${h}) ` : ''}${r.sec ? `${r.sec}: ` : ''}${r.t}`; }).join('\n')}`;
}
export const RULES_RULE = ' Есть ещё «Правила в сексе» — их id тоже идут в broke, но наоборот: правило обязано быть. Пиши, только если в посте секс или прелюдия, момент для правила настал, а его пропустили; who — кто пропустил, q — место, где это случилось. Выполнено хоть словом, взглядом или жестом, до него ещё не дошло, решает сам игрок или сомневаешься — не пиши.';
