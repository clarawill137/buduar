// ✦ Будуар 0.4 — 💗 крыло романтики: профиль (основа, языки любви, карточки, растапливает/ранит, тайные мечты), листы,
// ⚖ химия, 💌 машина, 🎛 пульт сцены. Её просьба 12.12.2026: «Как пульт близости и будуар, нужно такое же для
// романтики» — поэтому всё устроено как у 🔥 страсти: те же жесты и листы, свои данные (p.romance) и свои моменты.
// Тапы — data-bd="r-…": общий слушатель ui.js отдаёт их сюда (handle), поля — onChange.

import * as R from './rcore.js';
import { RCARDS, RCATS, RWHEN, RTONES, RWHERE, RSTATES, RROLES, RWITH, RLIMITS, RSTYLES, RPRESETS, RVIBES, WARM_WORDS, rcardById, rlimitById, rstyleById, rcatName, rwhenName, rwhenIco, rtoneName } from './rcatalog.js';
import { LANGS } from './catalog.js';
import { str, txt, arr, num, clamp, esc, norm, short, plural, similar } from './kit.js';

let V = null;   // ui.js отдаёт свои помощники и состояние панели (init — в конце ui.js)
export function init(v) { V = v; }
const A = () => V.api();
const ui = () => V.ui;

// ───────────── кто в сцене и с кем (то же, что уходит модели) ─────────────

/** Люди сцены для романтики: у каждого — пара (у неё — тот, у кого есть романтика) и вместе ли они сейчас. */
export function romPeople() {
    const names = V.scenePeople(false);
    const user = V.userName();
    let present = [];
    try { present = arr(A()?.worldState?.()?.scene?.characters_present).map(V.canon).filter(Boolean); } catch { /* */ }
    const here = (n) => !present.length || present.some(x => V.same(x, n));
    const userHere = here(user);
    const mute = arr(V.chat().mute);
    const out = names.map(n => { const p = V.prof(n, false); const key = p?.key || V.keyOf(n); return { key, name: n, user: V.same(n, user), p, mute: mute.includes(key) }; });
    const me = out.find(x => x.user) || { name: user, p: V.prof(user, false) };
    const chars = out.filter(x => !x.user);
    const love = chars.find(x => x.p && R.hasRomance(x.p)) || chars[0] || null;
    for (const P of out) {
        if (P.user) { P.partner = love ? { name: love.name, p: love.p } : null; P.together = !!love && userHere && here(love.name); }
        else { P.partner = { name: me.name, p: me.p }; P.together = userHere && here(P.name); }
    }
    return out;
}

/** Сцена романтики в чате: фокус, «сегодня нет», ±, впервые, её заказ. Новая глава (место) — взведённое гаснет. */
export function romScene() {
    const r = V.chat().scene.r;
    let ch = -1;
    try { const L = A()?.chapters?.() || []; ch = L.length ? (L[L.length - 1]?.start ?? -1) : -1; } catch { /* */ }
    if (r.ch !== ch) {
        if (r.ch !== null && (Object.keys(r.focus).length || Object.keys(r.off).length || r.first)) { r.focus = {}; r.off = {}; r.adj = {}; r.first = null; }
        r.ch = ch;
        V.saveChat();
    }
    return r;
}

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Повод сегодня (праздник, годовщина, день рождения, свадьба) и свидание по календарю Life. */
export function occasion() {
    let fest = false;
    let date = false;
    try { if (A()?.season?.now?.()?.now) fest = true; } catch { /* */ }
    try {
        const t = A()?.cal?.today?.();
        if (t) {
            const d = ymd(t);
            const ev = arr(A()?.cal?.between?.(d, d));
            if (ev.some(e => ['anniversary', 'birthday', 'wedding', 'holiday'].includes(e?.kind))) fest = true;
            if (ev.some(e => e?.kind === 'date' && e?.st !== 'done')) date = true;
        }
    } catch { /* */ }
    return { fest, date };
}

/** Что Life знает о нём сейчас — для градуса нежности. */
export function romFacts(who) {
    const s = A()?.senses || {};
    const f = {};
    try { const x = s.state?.(who); if (x?.id) f.state = x.id; } catch { /* */ }
    try { const x = s.sleep?.(who); if (x?.debt) f.sleep = x.debt; } catch { /* */ }
    try { const x = s.hurt?.(who); if (x?.lvl) f.hurt = x.lvl; } catch { /* */ }
    try { const x = s.stones?.(); if (x && V.same(x.who, who)) f.stones = x.lvl; } catch { /* */ }
    return f;
}
function momentsOf(P) {
    const mood = (() => { try { return A()?.senses?.mood?.() || {}; } catch { return {}; } })();
    let place = '';
    try { place = String(A()?.worldState?.()?.scene?.location || ''); } catch { /* */ }
    let hearts = null;
    try { hearts = A()?.senses?.hearts?.() || null; } catch { /* */ }
    const oc = occasion();
    const fp = P.partner ? romFacts(P.partner.name) : {};
    return R.momentsNow({ partner: !!P.partner, together: P.together !== false, mood, place, date: !!(hearts?.date || oc.date), fest: oc.fest, partnerHurt: fp.hurt, partnerStones: fp.stones >= 2 });
}

// ───────────── 💗 профиль романтики ─────────────

const stR = (s) => (RSTATES.find(x => x[0] === s) || RSTATES[0]);
const whenTxt = (k) => R.rWhen(k).map(w => rwhenIco(w)).join('');

function profCard(p) {
    const d = V.S.get();
    const here = V.cast().some(n => V.keyOf(n) === p.key);
    const muted = arr(V.chat().mute).includes(p.key);
    const isUser = V.same(p.name, V.userName());
    const r = p.romance;
    const n = (s) => r.cards.filter(k => k.state === s).length;
    const max = r.max;
    return `<div class="bd-card bd-prof rom">
        <div class="bd-prof-h">${V.avatarOf(p, 'md')}<div><b>${esc(p.name)}</b><small>${V.eraLabel(p.key) ? `🕰 ${esc(V.eraLabel(p.key))} · ` : ''}💗 ${n('yes')} · 🤔 ${n('maybe')} · ✨ ${n('fantasy')} · ⛔ ${r.base.hard.length}${max !== null ? ` · за ответ: ${max}` : ''}${muted ? ' · 🔕 в этом чате — только границы' : ''}</small>
            ${p.tags.length ? `<span class="bd-row wrap">${p.tags.map(V.tagById).filter(Boolean).map(V.tagPill).join('')}</span>` : ''}</div>
            <button class="bd-chip ghost sm" data-bd="prof-tog">${ui().profOpen ? 'свернуть' : '⚙ профиль'}</button></div>
        ${ui().profOpen ? `
        <label class="bd-l">Карточек за ответ ${V.helpBtn('rlimit')}</label>
        <div class="bd-row">${V.chip(max === null, 'r-max', 'data-v=""', `общий · ${V.cfg().romMax}`)}${[0, 1, 2, 3, 4].map(k => V.chip(max === k, 'r-max', `data-v="${k}"`, String(k))).join('')}</div>
        <label class="bd-l">Теги</label>
        <div class="bd-row wrap">${d.tags.map(t => V.tagChip(t, p.tags.includes(t.id), 'p-tag', `data-id="${t.id}"`)).join('')}<button class="bd-chip add sm" data-bd="tag-new" data-for="p">＋ тег</button></div>
        <div class="bd-actions">
            <button class="bd-btn ghost" data-bd="ava-open">🖼 Аватар</button>
            <button class="bd-btn ghost" data-bd="p-export">⬇ В файл</button>
            <button class="bd-btn ghost" data-bd="p-import">⬆ Из файла</button>
            ${here && !isUser ? `<button class="bd-btn ghost" data-bd="p-mute" data-key="${esc(p.key)}">${muted ? '🔔 Снова слать всё' : '🔕 Без Будуара в этом чате'}</button>` : ''}
        </div>` : ''}
    </div>`;
}

export function viewRomance(p) {
    const r = p.romance;
    const b = r.base;
    const pn = V.partnerFor(p.name);
    const isUser = V.same(p.name, V.userName());
    const st = rstyleById(b.style);
    const nm = esc(short(p.name));
    const P = romPeople().find(x => V.same(x.name, p.name));
    const ms = P ? momentsOf(P) : [];
    const f = romFacts(p.name);
    const fp = pn ? romFacts(pn) : {};
    const w = R.warmthNow(p, { state: f.state, sleep: f.sleep, hurt: f.hurt, apart: ms.includes('apart'), partnerHurt: fp.hurt, occasion: ms.includes('date') || ms.includes('fest') });
    const flt = ui().rfilter;
    const tf = ui().rtagF && V.tagById(ui().rtagF) ? ui().rtagF : '';
    const d = V.S.get();
    const list = r.cards.filter(k => (flt === 'all' || (flt === 'pause' ? k.on === false : k.state === flt)) && (!tf || k.tags.includes(tf)));
    const many = list.length > 60 && !ui().rAll && !ui().rq;
    const shown = many ? list.slice(0, 40) : list;
    const paused = r.cards.filter(k => k.on === false).length;
    const others = Object.keys(d.profiles).filter(k => k !== p.key && norm(k.split('@')[0]) === norm(p.key.split('@')[0]));
    const life = lifeCourt(p.name);
    return `
    ${profCard(p)}
    ${ms.length ? `<div class="bd-moments">${ms.map(m => `<span class="${m === 'day' ? '' : 'on'}">${rwhenIco(m)} ${esc(rwhenName(m))}</span>`).join('')}<small>${pn ? `с ${esc(short(pn))} — ` : ''}сейчас по Life</small></div>` : ''}
    <div class="bd-card bd-base rom">
        ${V.sec('Основа романтики', isUser ? 'как с ней можно и как нельзя — он получает это, когда сцена про чувства' : 'стабильный минимум — как он с ней всегда, в любой сцене', 'rbase')}
        <div class="bd-row">${RPRESETS.map(pr => V.chip(false, 'r-preset', `data-v="${pr.id}" title="${esc(pr.d)}"`, `✦ ${esc(pr.name)}`, 'ghost')).join('')}</div>
        ${isUser ? '' : `<label class="bd-l">Как ухаживает по умолчанию</label>
        <div class="bd-row wrap">${RSTYLES.map(s => V.chip(b.style === s.id, 'r-style', `data-v="${s.id}"`, esc(s.name))).join('')}</div>
        ${st?.d ? `<div class="bd-hint">${esc(st.d)}</div>` : ''}`}
        <textarea class="bd-in" rows="2" data-bd-rin="note" placeholder="${isUser ? 'своими словами: какая она в любви' : 'своими словами: какой он с ней — с миром сдержан, с ней нет…'}">${esc(b.note)}</textarea>
        ${life && !isUser ? `<div class="bd-auto"><b>Life «Внутри» — как ухаживает</b> <small>${R.ownsCourt(p) ? 'модели сейчас говорит Будуар — эта строка не уходит' : 'пока уходит из Life'}</small><div>${esc(str(life, 260))}</div><div class="bd-row"><button class="bd-chip sm ghost" data-bd="r-life-court" data-v="${esc(p.name)}">↪ В основу</button></div></div>` : ''}
        <label class="bd-l">⛔ Никогда <small>${isUser ? 'с ней' : `ни он сам, ни с ${esc(short(pn) || 'ней')}`} — сторож сверяет пост</small></label>
        <div class="bd-row wrap">${b.hard.map(h => `<span class="bd-tag no">${esc(rlimitById(h.k)?.name || h.t)}<button data-bd="r-hard-del" data-id="${h.id}">✕</button></span>`).join('') || '<span class="bd-hint">пока ничего</span>'}
            <button class="bd-chip add" data-bd="r-hard-add">＋ граница</button></div>
        <label class="bd-l">⚠ Только если</label>
        ${b.soft.map(x => `<div class="bd-soft"><span><b>${esc(x.t)}</b> — ${esc((x.cond || 'по её прямой просьбе').replace(/\{\{user\}\}/g, short(V.userName())))}</span><button data-bd="r-soft-del" data-id="${x.id}">✕</button></div>`).join('')}
        <div class="bd-add2"><input class="bd-in" data-bd-new="rsoft-t" placeholder="нежности на людях…"><input class="bd-in" data-bd-new="rsoft-c" placeholder="только если она сама начнёт"><button class="bd-btn" data-bd="r-soft-add">＋</button></div>
        <label class="bd-l">Слова</label>
        ${V.field2('words.call', b.words.call, isUser ? 'зовёт его' : `зовёт ${short(pn) || 'её'}`, '«куколка», по имени, по-русски…')}
        ${V.field2('words.never', b.words.never, 'никогда не скажет', '«детка», «малышка» — в кавычках сторож ловит по словам')}
        ${V.field2('words.lang', b.words.lang, 'о чувствах', 'коротко, делом, по-бруклински…')}
        <label class="bd-l">Нежность <small>сейчас: ${esc(WARM_WORDS[w.lvl])}${w.why.length ? ` — ${esc(w.why.join(', '))}` : ''}</small></label>
        <div class="bd-row">${[1, 2, 3, 4, 5].map(k => V.chip(b.warmth.lvl === k, 'r-warm', `data-v="${k}"`, String(k))).join('')}<span class="bd-hint">${esc(WARM_WORDS[b.warmth.lvl])}</span></div>
        ${V.field2('warmth.note', b.warmth.note, 'градус', 'что прибавляет нежности, что гасит')}
        ${V.field2('mend', b.mend, 'мирится', 'первым ставит чайник, «иди сюда»…')}
        ${V.field2('closes', b.closes, 'закрывается', 'когда она рискует молча, когда давят…')}
        ${V.field2('exp', b.exp, 'любил раньше', 'в сороковых — танцы и письма; потом никого…')}
    </div>

    <div class="bd-card">
        ${V.sec('Языки любви', isUser ? 'как она слышит любовь — 0…5' : 'как он показывает любовь — 0…5')}
        ${LANGS.map(([k, l]) => `<div class="bd-lang"><span>${esc(l)}</span><div class="bd-row">${[0, 1, 2, 3, 4, 5].map(n => V.chip(r.lang[k] === n, 'lang', `data-f="${k}" data-v="${n}"`, String(n), 'sm')).join('')}</div></div>`).join('')}
    </div>

    <div class="bd-card">
        ${V.sec('Карточки романтики', `${r.cards.length}${paused ? ` · ⏸ ${paused}` : ''} · сила, частота, когда и где — у каждой своё`, 'rcards')}
        <input class="bd-in bd-search" type="search" data-bd-q="rcards" placeholder="🔍 поиск: имя, текст, тег" value="${esc(ui().rq)}">
        <div class="bd-row wrap">${V.chip(flt === 'all', 'r-filter', 'data-v="all"', 'все')}${RSTATES.map(([id, l, ic]) => V.chip(flt === id, 'r-filter', `data-v="${id}"`, `${ic} ${l} <i>${r.cards.filter(k => k.state === id).length}</i>`)).join('')}${paused ? V.chip(flt === 'pause', 'r-filter', 'data-v="pause"', `⏸ пауза <i>${paused}</i>`) : ''}</div>
        ${d.tags.length ? `<div class="bd-row">${V.chip(!tf, 'r-tag-f', 'data-v=""', '🏷 все', 'sm ghost')}${d.tags.map(t => V.tagChip(t, tf === t.id, 'r-tag-f', `data-v="${t.id}"`)).join('')}</div>` : ''}
        <div class="bd-klist">${shown.map(k => cardRow(k, p, pn)).join('') || '<div class="bd-hint">Пусто. Каталог, своё, машина или «Собрать по карточке».</div>'}</div>
        <div class="bd-hint bd-q-none" hidden>Ничего не нашлось.</div>
        ${many ? `<button class="bd-btn ghost wide" data-bd="r-more">Показать ещё ${list.length - shown.length}</button>` : ''}
        <div class="bd-actions">
            <button class="bd-btn" data-bd="r-cat-open">📖 Каталог</button>
            <button class="bd-btn" data-bd="r-own-add">＋ Своё</button>
            <button class="bd-btn" data-bd="r-collect">${ui().busy.has('rcollect') ? '⏳ Собираю…' : '✨ Собрать по карточке'}</button>
            ${others.length ? '<button class="bd-btn ghost" data-bd="copy-era">🕰 Из другой эпохи</button>' : ''}
        </div>
    </div>

    <div class="bd-card">
        ${V.sec(isUser ? 'Её растапливает' : 'Его растапливает')}
        ${lines(r.melts, 'melt')}
        ${V.sec('Ранит — не делать', 'эмоциональные границы: уходят модели, когда сцена про чувства')}
        ${lines(r.hurts, 'hurt')}
    </div>

    ${isUser ? '' : `<div class="bd-card">
        ${V.sec('💭 Тайные мечты о двоих', `чего он хочет для них, но не скажет — может проговориться к месту`)}
        ${r.wishes.map(x => `<div class="bd-wish${x.voiced ? ' voiced' : ''}"><span>${esc(x.t)}${x.voiced ? ` <i>высказано${Number.isFinite(x.mes) ? ` в #${x.mes}` : ''}</i>` : ''}</span>${x.voiced ? `<button data-bd="r-wish-card" data-id="${x.id}" title="в карточки мечтой">→ ✨</button>` : ''}<button data-bd="r-wish-del" data-id="${x.id}">✕</button></div>`).join('') || '<div class="bd-hint">Пока нет.</div>'}
        <div class="bd-add2"><input class="bd-in" data-bd-new="rwish" placeholder="свозить её туда, где был молод…"><button class="bd-btn" data-bd="r-wish-add">＋</button></div>
    </div>`}`;
}
const lines = (list, kind) => `${list.map(x => `<div class="bd-ex"><span>${esc(x.t)}</span><button data-bd="line-del" data-k="${kind}" data-id="${x.id}">✕</button></div>`).join('')}<div class="bd-add2"><input class="bd-in" data-bd-new="${kind}" placeholder="${kind === 'melt' ? 'что растапливает' : 'что ранит'}"><button class="bd-btn" data-bd="line-add" data-k="${kind}">＋</button></div>`;

/** Life «Внутри» → «как ухаживает» (его текст) — для переноса в основу. */
function lifeCourt(who) {
    try {
        const all = A()?.settings?.()?.sim?.prof || {};
        const k = str(A()?.lore?.key?.(who)) || V.canon(who);
        const pr = all[k] || all[Object.keys(all).find(x => V.same(x, who)) || ''];
        return pr?.romance?.level && pr.romance.level !== 'off' ? txt(pr.romance.style) : '';
    } catch { return ''; }
}

function cardRow(k, p, pn) {
    const c = rcardById(k.k);
    const [, sl, si] = stR(k.state);
    const ws = pn ? R.rWithStatus(k, pn) : '';
    const wl = ws ? (RWITH.find(x => x[0] === ws) || ['', ''])[1] : '';
    const tags = k.tags.map(V.tagById).filter(Boolean);
    const q = norm([k.name, k.text, c?.d || '', k.ex.join(' '), ...tags.map(t => t.name)].join(' '));
    const hide = ui().rq && !norm(ui().rq).split(' ').every(w => q.includes(w));
    const where = k.where !== 'any' ? (RWHERE.find(x => x[0] === k.where) || ['', ''])[1] : '';
    return `<button class="bd-k rom s-${k.state}${k.on === false ? ' paused' : ''}" data-bd="r-open" data-id="${k.id}" data-q="${esc(q)}"${hide ? ' hidden' : ''}>
        <span class="bd-k-h"><b>${k.on === false ? '⏸ ' : ''}${esc(k.name)}</b><span class="bd-k-st">${si} ${sl}</span></span>
        <span class="bd-k-m">${V.dots(k.power)}<span>🎲 ${k.chance}%</span><span>${whenTxt(k)}</span>${k.trust ? `<span>🔒 ${k.trust}</span>` : ''}${k.src === 'gen' ? '<span>💌</span>' : k.src === 'gesture' ? '<span>жест</span>' : ''}</span>
        <span class="bd-k-c">${esc(rcatName(k.cat))}${where ? ` · ${esc(where)}` : ''}${k.tones.length ? ` · ${esc(k.tones.map(rtoneName).join(', '))}` : ''}${k.role === 'gets' ? ' · любит получать' : k.role === 'both' ? ' · вдвоём' : ''}${wl ? ` · с ${esc(short(pn))}: ${esc(wl)}` : ''}</span>
        ${tags.length ? `<span class="bd-row wrap">${tags.map(V.tagPill).join('')}</span>` : ''}
        ${k.text ? `<span class="bd-k-t">${esc(str(k.text, 140))}</span>` : c ? `<span class="bd-k-t dim">${esc(c.d)}</span>` : ''}
    </button>`;
}

// ───────────── листы ─────────────

function cardOfSheet() { const s = ui().sheet; const p = s ? V.S.get().profiles[s.key] : null; return { p, k: p?.romance.cards.find(x => x.id === s?.id) }; }

export function cardSheet(key, id, again = false) {
    const p = V.S.get().profiles[key];
    const k = p?.romance.cards.find(x => x.id === id);
    if (!k) return;
    ui().sheet = { kind: 'rcard', key, id };
    const d = V.S.get();
    const nm = short(p.name);
    const isUser = V.same(p.name, V.userName());
    const others = V.cast().filter(n => !V.same(n, p.name));
    const c = rcardById(k.k);
    const eff = R.rWhen(k);
    const html = `
        <input class="bd-in big" data-bd-r="name" value="${esc(k.name)}">
        ${c ? `<div class="bd-hint">${esc(c.d)}</div>` : ''}
        <div class="bd-row wrap">${RSTATES.map(([v, l, ic]) => V.chip(k.state === v, 'r-set', `data-f="state" data-v="${v}"`, `${ic} ${l}`)).join('')}</div>
        <label class="bd-check"><input type="checkbox" data-bd-r="on" ${k.on !== false ? 'checked' : ''}> в игре <small>выкл — ⏸ пауза: лежит, но кубик её не трогает</small></label>
        <label class="bd-l">Сила <small>насколько заметно в ответе — не шанс</small></label>
        <div class="bd-row">${[1, 2, 3, 4, 5].map(n => V.chip(k.power === n, 'r-set', `data-f="power" data-v="${n}"`, String(n))).join('')}<span class="bd-hint">${['', 'мимолётно', 'мелочью', 'заметно', 'держит кусок', 'в центре'][k.power]}</span></div>
        <label class="bd-l">Частота — кубик <b data-bd-out="r-chance">${k.chance}%</b> <small>«между делом» — от него ${V.cfg().romDay}%</small></label>
        <input type="range" min="0" max="100" step="5" value="${k.chance}" data-bd-r="chance">
        <label class="bd-l">Кто кому</label>
        <div class="bd-row wrap">${RROLES.map(([v, l]) => V.chip(k.role === v, 'r-set', `data-f="role" data-v="${v}"`, v === 'both' ? l : `${esc(nm)} ${l}`)).join('')}</div>
        ${isUser ? '<div class="bd-hint">У тебя к месту только «любит получать» и «взаимно» — что делаешь ты сама, пишешь ты.</div>' : ''}
        <label class="bd-l">Когда — моменты <small>${k.when.length ? 'свои' : 'пусто — по каталогу'}</small></label>
        <div class="bd-row wrap">${RWHEN.map(([v, l, ic]) => V.chip(eff.includes(v), 'r-tog', `data-f="when" data-v="${v}"`, `${ic} ${l}`)).join('')}</div>
        <label class="bd-l">Где</label>
        <div class="bd-row wrap">${RWHERE.map(([v, l]) => V.chip(k.where === v, 'r-set', `data-f="where" data-v="${v}"`, l, 'sm')).join('')}</div>
        <label class="bd-l">Оттенки близости Life <small>пусто — любой; держится, только когда сцена на чувствах</small></label>
        <div class="bd-row wrap">${RTONES.map(([v, l]) => V.chip(k.tones.includes(v), 'r-tog', `data-f="tones" data-v="${v}"`, l, 'sm')).join('')}</div>
        <label class="bd-l">Замок по доверию <b data-bd-out="r-trust">${k.trust ? `≥ ${k.trust}` : 'нет'}</b> <small>шкала «Доверие» пары в Life</small></label>
        <input type="range" min="0" max="100" step="5" value="${k.trust}" data-bd-r="trust">
        ${others.length ? `<label class="bd-l">Ступени — с кем как</label>${others.map(o => `<div class="bd-with"><span>${V.avatar(o, 'xs')} ${esc(short(o))}</span><div class="bd-row">${RWITH.map(([v, l]) => V.chip(R.rWithStatus(k, o) === v, 'r-with', `data-o="${esc(o)}" data-v="${v}"`, l, 'sm')).join('')}</div></div>`).join('')}` : ''}
        <label class="bd-l">Теги</label>
        <div class="bd-row wrap">${d.tags.map(t => V.tagChip(t, k.tags.includes(t.id), 'r-tog', `data-f="tags" data-v="${t.id}"`)).join('')}<button class="bd-chip add sm" data-bd="tag-new" data-for="r">＋ тег</button></div>
        <label class="bd-l">Как это у ${esc(nm)}</label>
        <textarea class="bd-in" rows="4" data-bd-r="text" placeholder="его манерой: что делает, как, что говорит. Можно {{char}} и {{user}}">${esc(k.text)}</textarea>
        <div class="bd-row"><button class="bd-btn" data-bd="r-describe">${ui().busy.has(`rd:${k.id}`) ? '⏳ Пишу…' : '✨ Как у него + примеры'}</button></div>
        <label class="bd-l">Примеры — как звучит в посте</label>
        ${k.ex.map((e, n) => `<div class="bd-ex"><span>${esc(e)}</span><button data-bd="r-ex-del" data-n="${n}">✕</button></div>`).join('') || '<div class="bd-hint">Нет. ✨ напишет модель, или ⭐ — тапни абзац живого поста и «в Будуар».</div>'}
        <div class="bd-add2"><input class="bd-in" data-bd-new="rex" placeholder="строка прозой"><button class="bd-btn" data-bd="r-ex-add">＋</button></div>
        <div class="bd-actions"><button class="bd-btn danger" data-bd="r-del">Удалить</button><button class="bd-btn primary" data-bd="sheet-close">Готово</button></div>`;
    V.sheetSet(`${c ? '📖' : '✦'} ${esc(k.name)}`, html, again);
}

function catalogSheet() {
    const p = V.cur();
    const have = new Set(p.romance.cards.map(k => k.k).filter(Boolean));
    V.openSheet('📖 Каталог романтики', `<div class="bd-hint">Тап — добавить и открыть. Описания общие; ✨ в карточке перепишет «как у него».</div>
        <input class="bd-in bd-search" type="search" data-bd-q="rcat" placeholder="🔍 поиск по каталогу">
        ${RCATS.filter(([id]) => id !== 'own').map(([id, name, ic]) => `<div class="bd-catg"><label class="bd-l">${ic} ${esc(name)}</label><div class="bd-row wrap">${RCARDS.filter(k => k.cat === id).map(k => `<span data-q="${esc(norm(`${k.name} ${k.d}`))}">${V.chip(have.has(k.id), 'r-cat-add', `data-v="${k.id}" title="${esc(k.d)}"`, esc(k.name))}</span>`).join('')}</div></div>`).join('')}`);
}

export function limitSheet(again = false) {
    const p = V.cur();
    ui().sheet = { kind: 'rlimit' };
    const have = new Set(p.romance.base.hard.map(h => h.k).filter(Boolean));
    V.sheetSet('⛔ Никогда — романтика', `${RLIMITS.map(l => `<button class="bd-lim${have.has(l.id) ? ' on' : ''}" data-bd="r-hard-pick" data-v="${l.id}"><b>${esc(l.name)}</b><small>${esc(l.d)}${l.re ? ' · сторож видит по словам' : ''}</small></button>`).join('')}
        <label class="bd-l">Своё</label><div class="bd-add2"><input class="bd-in" data-bd-new="rhard" placeholder="чего с ней никогда"><button class="bd-btn" data-bd="r-hard-own">＋</button></div>`, again);
}

// ───────────── ⚖ химия ─────────────

export function viewChem(p) {
    const people = V.cast().filter(n => !V.same(n, p.name));
    if (!people.length) return '<div class="bd-empty">Химия — на двоих: нужен второй человек в чате.</div>';
    if (!ui().chemB || !people.some(n => V.same(n, ui().chemB))) ui().chemB = people.find(n => V.same(n, V.userName())) || people[0];
    const q = V.prof(ui().chemB);
    const ch = R.rchemistry(p, q);
    const a = short(p.name);
    const b = short(q.name);
    const st = (s) => (s ? `${stR(s)[2]} ${stR(s)[1]}` : '—');
    const block = (title, sub, list, cls) => `<div class="bd-card bd-chem ${cls}">${V.sec(title, `${list.length}${sub ? ` · ${sub}` : ''}`)}${list.map(r => `<div class="bd-crow"><b>${esc(r.name)}</b><span>${esc(a)}: ${st(r.a)}</span><span>${esc(b)}: ${st(r.b)}</span></div>`).join('') || '<div class="bd-hint">—</div>'}</div>`;
    const miss = ch.langs.filter(x => x.v === 'miss');
    return `<div class="bd-row wrap">${people.map(n => V.chip(V.same(n, ui().chemB), 'chem-b', `data-v="${esc(n)}"`, `${esc(a)} × ${esc(short(n))}`)).join('')}</div>
        <div class="bd-card bd-langs">${V.sec('Языки любви', miss.length ? 'где они говорят на разных' : 'как каждый показывает и слышит любовь')}
            ${ch.langs.map(x => `<div class="bd-lrow ${x.v}"><span>${esc((LANGS.find(l => l[0] === x.k) || ['', x.k])[1])}</span><span class="bd-lbar"><i style="--v:${x.a / 5}"></i><small>${esc(a)} ${x.a}</small></span><span class="bd-lbar"><i style="--v:${x.b / 5}"></i><small>${esc(b)} ${x.b}</small></span><b>${x.v === 'ok' ? '🟢' : x.v === 'miss' ? '↔' : ''}</b></div>`).join('')}
            ${miss.length ? `<div class="bd-hint">↔ ${miss.map(x => { const l = (LANGS.find(y => y[0] === x.k) || ['', x.k])[1]; return `${esc(l)}: ${esc(a)} ${x.a} — ${esc(b)} ${x.b}`; }).join('; ')}. Где один говорит громко, а другой почти молчит, — мелкие недопонимания и нежные попытки выучить чужой язык.</div>` : ''}
        </div>
        ${block('🟢 Совпадают', 'оба «его»', ch.match, 'ok')}
        ${block('🟡 Договариваются', '«его» и «может»', ch.talk, 'mid')}
        ${block('🔴 Нельзя', 'у одного «нет» или граница — модель это не тронет', ch.clash, 'bad')}
        ${block('✨ Мечты', 'чего ещё не было', ch.dream, 'dream')}
        ${block('◦ Только у одного', 'второй ничего не сказал', ch.one, 'one')}`;
}

// ───────────── 💌 машина ─────────────

export function viewMachine(p) {
    const m = ui().rmach;
    const by = V.cfg().romBy === '18' && V.AI.has18(V.cfg()) ? `Грок · «${esc(V.cfg().model18)}»` : 'умная модель Life';
    return `<div class="bd-card">
        ${V.sec('Машина романтики', by)}
        <div class="bd-hint">Придумывает жесты, слова, свидания и сюрпризы под ${esc(short(p.name))}: по карточке, лору, эпохе и тому, как он любит. Не повторяет записанное и не лезет за «никогда».</div>
        <label class="bd-l">Настрой</label>
        <div class="bd-row wrap">${RVIBES.map(([v, l]) => V.chip(m.vibes.includes(v), 'r-m-vibe', `data-v="${v}"`, esc(l))).join('')}</div>
        <label class="bd-l">Сколько</label>
        <div class="bd-row">${[3, 4, 5, 6].map(n => V.chip(m.n === n, 'r-m-n', `data-v="${n}"`, String(n))).join('')}
            <label class="bd-check"><input type="checkbox" data-bd-rm="dice" ${m.dice ? 'checked' : ''}> 🎲 сила — кубиком d20</label></div>
        <div class="bd-actions"><button class="bd-btn primary wide" data-bd="r-m-roll" ${m.busy ? 'disabled' : ''}>${m.busy ? '💌 Сочиняю…' : m.cards.length ? '💌 Ещё' : '💌 Придумать'}</button></div>
    </div>
    ${m.cards.map((c, n) => `<div class="bd-card bd-mc rom${c.taken ? ' taken' : ''}">
        <div class="bd-k-h"><b>${esc(c.k.name)}</b>${c.d20 ? `<span class="bd-d20${c.d20 === 20 ? ' crit' : c.d20 === 1 ? ' fail' : ''}">d20: ${c.d20}</span>` : ''}</div>
        <div class="bd-k-m">${V.dots(c.k.power)}<span>${esc(rcatName(c.k.cat))}</span><span>${stR(c.k.state)[2]} ${stR(c.k.state)[1]}</span><span>${whenTxt(c.k)}</span></div>
        <p>${esc(c.k.text)}</p>
        ${c.k.ex[0] ? `<p class="bd-mc-ex">«${esc(c.k.ex[0].replace(/^[«"]+|[»"]+$/g, ''))}»</p>` : ''}
        ${c.why ? `<small>${esc(c.why)}</small>` : ''}
        <div class="bd-row">${c.taken ? `<span class="bd-hint">✓ в профиле — ${esc(stR(c.taken)[1])}</span>` : `${V.chip(false, 'r-m-take', `data-n="${n}" data-v="yes"`, '💗 его')}${V.chip(false, 'r-m-take', `data-n="${n}" data-v="maybe"`, '🤔 может')}${V.chip(false, 'r-m-take', `data-n="${n}" data-v="fantasy"`, '✨ мечта')}${V.chip(false, 'r-m-drop', `data-n="${n}"`, '✕', 'ghost')}`}</div>
    </div>`).join('')}`;
}

// ───────────── 🎛 пульт сцены романтики ─────────────

function lastHtml() {
    const ch = V.ctx().chat || [];
    let i = ch.length - 1;
    while (i >= 0 && (ch[i]?.is_user || ch[i]?.is_system)) i--;
    if (i < 0) return '';
    const m = ch[i];
    const sw = m.swipe_id ?? 0;
    const r = V.chat().ind?.[i]?.[sw];
    const L = V.chat().log?.[i]?.[sw];
    const rows = [];
    for (const [key, ms] of Object.entries(r?.rmoments || {})) if (arr(ms).length) rows.push(`<div>${arr(ms).map(rwhenIco).join('')} <b>${esc(short(V.S.get().profiles[key]?.name || key))}</b> <small>${esc(arr(ms).map(rwhenName).join(', '))}</small></div>`);
    for (const x of arr(r?.rpicks)) rows.push(`<div>🎲 <b>${esc(short(x.who))}</b> — ${esc(x.name)} <small>${x.focus ? 'взвела в пульте' : x.first ? 'впервые' : `кубик ${x.roll} из ${x.ch}`}</small></div>`);
    for (const e of arr(L?.on ? L.list : [])) {
        if (e.t === 'rseen' && e.from !== e.to) rows.push(`<div>💞 ${e.to === 'once' ? 'впервые' : 'теперь их обычное'}: ${esc(e.name)} <small>${esc(short(e.who))}</small></div>`);
        if (e.t === 'rvoiced') rows.push(`<div>💭 ${esc(short(e.who))} проговорился: ${esc(e.name)}</div>`);
    }
    return `<div class="bd-pult-f bd-last"><b>🎲 Последний ответ · #${i}</b><small>что ушло модели из романтики и что поменял пост · свайп и удаление откатывают</small>${rows.join('') || '<div class="bd-hint">Из романтики в этот ответ ничего не уходило.</div>'}</div>`;
}

export function rpultHtml(compact = false) {
    if (!A()?.hasChat?.() || !V.S.isReady()) return compact ? '' : '<div class="bd-empty">Загружаю…</div>';
    if (V.cfg().romOn === false) return compact ? '' : '<div class="bd-empty">Романтика выключена — ⚙.</div>';
    const rs = romScene();
    const people = romPeople().filter(P => P.p && R.hasRomance(P.p) && P.partner);
    const out = [];
    const main = people.find(P => !P.user) || people[0];
    const ms = main ? momentsOf(main) : [];
    let hot = false;
    try { const m = A()?.senses?.mood?.() || {}; hot = !!(m.intimOn || A()?.chatMeta?.()?.heat?.cur); } catch { /* */ }
    out.push(`<div class="bd-pult-h rom"><span>${hot ? '🔥 идёт близость — романтика молчит, кроме «никогда»' : ms.length ? ms.map(m => `${rwhenIco(m)} ${esc(rwhenName(m))}`).join(' · ') : '◦ пары в сцене нет'}</span>${!compact ? `${V.helpBtn('rpult')}<button class="bd-chip ghost sm" data-bd="r-reset">сбросить</button>` : ''}</div>`);
    for (const P of people) {
        const p = P.p;
        const pn = P.partner.name;
        const kk = p.romance.cards.filter(k => (k.state === 'yes' || k.state === 'maybe') && k.on !== false && !(P.user && k.role === 'gives'));
        const firsts = p.romance.cards.filter(k => k.state !== 'no' && k.on !== false && !(P.user && k.role === 'gives') && R.rWithStatus(k, pn) === 'never');
        if (!kk.length && !firsts.length) continue;
        const fo = arr(rs.focus[p.key]);
        const of = arr(rs.off[p.key]);
        out.push(`<div class="bd-pult-p${P.mute ? ' muted' : ''}"><div class="bd-pult-n">${V.avatar(P.name, 'xs')}<b>${esc(short(P.name))}</b>${!P.user ? V.chip(P.mute, 'p-mute', `data-key="${esc(p.key)}"`, P.mute ? '🔕 без Будуара' : '🔔', 'sm ghost') : ''}<small>${P.mute ? 'в этом чате ему уходят только границы' : P.user ? 'что она любит получать — тап: 💗 в фокус' : `${P.together === false ? 'не вместе — ' : ''}тап: 💗 в фокус → 🚫 сегодня нет → как обычно`}</small></div>
            ${kk.length ? `<div class="bd-row wrap">${kk.map(k => {
                const s = fo.includes(k.id) ? 'focus' : of.includes(k.id) ? 'off' : '';
                const adj = num(rs.adj[k.id], 0);
                return `<span class="bd-pc rom ${s}"><button data-bd="r-cycle" data-key="${esc(p.key)}" data-id="${k.id}">${s === 'focus' ? '💗 ' : s === 'off' ? '🚫 ' : ''}${esc(k.name)}${adj ? ` <i>${adj > 0 ? '+' : ''}${adj}</i>` : ''}</button>${s === 'focus' ? `<button class="adj" data-bd="r-adj" data-id="${k.id}" data-v="-1">−</button><button class="adj" data-bd="r-adj" data-id="${k.id}" data-v="1">＋</button>` : ''}</span>`;
            }).join('')}</div>` : ''}
            ${firsts.length ? `<div class="bd-row wrap"><small class="bd-hint">впервые:</small>${firsts.map(k => V.chip(rs.first?.key === p.key && rs.first?.kid === k.id, 'r-first', `data-key="${esc(p.key)}" data-id="${k.id}"`, `✨ ${esc(k.name)}`, 'sm')).join('')}</div>` : ''}
        </div>`);
    }
    if (out.length === 1) out.push(`<div class="bd-hint">${people.length ? 'У тех, кто в сцене, пока нет карточек «его/может» — открой 💌 Романтику.' : 'Романтики у тех, кто в сцене, пока нет — открой 💌 Романтику и заполни (или «✨ Собрать по карточке»).'}</div>`);
    const d = V.S.get();
    let place = '';
    try { place = A()?.worldState?.()?.scene?.location || ''; } catch { /* */ }
    const dreams = R.dreamsHere(d.dreams, { place, names: people.map(P => P.name) });
    if (dreams.length || !compact) {
        out.push(`<div class="bd-pult-f"><b>✨ Её мечты на потом</b><small>${place ? `сейчас: ${esc(place)}` : ''} · тап — пусть случится в следующем ответе</small>
            <div class="bd-row wrap">${dreams.map(f => `<span class="bd-pc rom${rs.cue.includes(f.id) ? ' focus' : ''}${f.hit ? ' hit' : ''}"><button data-bd="r-cue" data-id="${f.id}">${f.hit ? '📍 ' : ''}${esc(f.t)}</button>${!compact ? `<button class="adj" data-bd="r-d-done" data-id="${f.id}" title="было">✓</button><button class="adj" data-bd="r-d-del" data-id="${f.id}">✕</button>` : ''}</span>`).join('') || '<span class="bd-hint">пусто</span>'}</div>
            ${!compact ? '<div class="bd-add2"><input class="bd-in" data-bd-new="rd-t" placeholder="танец под снегом, крыша и огни…"><input class="bd-in" data-bd-new="rd-w" placeholder="где к месту: двор, крыша…"><button class="bd-btn" data-bd="r-d-add">＋</button></div>' : ''}
        </div>`);
    }
    if (!compact) out.push(lastHtml());
    if (compact) out.push('<div class="bd-row"><button class="bd-chip ghost" data-bd="r-open-wing">💌 Открыть романтику</button></div>');
    return `<div class="bd-pult rom${compact ? ' compact' : ''}">${out.join('')}</div>`;
}

// ───────────── модели ─────────────

const by = () => (V.cfg().romBy === '18' ? '18' : 'deep');
async function describe() {
    const { p, k } = cardOfSheet();
    if (!p || !k) return;
    const key = `rd:${k.id}`;
    if (ui().busy.has(key)) return;
    ui().busy.add(key);
    V.repaintSheet();
    try {
        const about = await V.AI.aboutOf(A(), p.name, { intim: false, max: 5000 });
        const j = await V.AI.askSmart(A(), R.rdescribeMessages({ who: p.name, k, about, partner: V.partnerFor(p.name), era: V.eraLabel(p.key) }), 2400, V.cfg(), { what: 'как у него', check: (x) => typeof x?.text === 'string' && x.text.trim().length > 10 }, by());
        k.text = txt(j.text);
        for (const e of arr(j.ex)) if (txt(e) && !k.ex.includes(txt(e))) k.ex.push(txt(e));
        k.ex = k.ex.slice(-8);
        V.changed(false);
    } finally { ui().busy.delete(key); V.repaintSheet(); V.renderSoon(); }
}
async function collect() {
    if (ui().busy.has('rcollect')) return;
    const p = V.cur();
    ui().busy.add('rcollect');
    V.render();
    try {
        const about = await V.AI.aboutOf(A(), p.name, { intim: false, max: 9000 });
        const j = await V.AI.askSmart(A(), R.rcollectMessages({ who: p.name, about, court: lifeCourt(p.name), p, partner: V.partnerFor(p.name), era: V.eraLabel(p.key) }), 4500, V.cfg(), { what: 'романтика по карточке', check: (x) => x && (x.base || x.cards || x.lang) }, by());
        const n = R.applyRCollected(p, j);
        V.toast(n ? 'success' : 'info', n ? `💗 ${esc(short(p.name))}: нового — ${n}. Проверь основу и карточки.` : 'Нового в карточке и лоре не нашлось.', '💌 Романтика');
        V.changed();
    } finally { ui().busy.delete('rcollect'); V.render(); }
}
async function machine() {
    const m = ui().rmach;
    if (m.busy) return;
    const p = V.cur();
    const pn = V.partnerFor(p.name);
    m.busy = true;
    V.render();
    try {
        const about = await V.AI.aboutOf(A(), p.name, { intim: false, max: 7000 });
        const j = await V.AI.askSmart(A(), R.rmachineMessages({ who: p.name, about, p, partner: pn, pp: pn ? V.prof(pn, false) : null, vibes: m.vibes, n: m.n, era: V.eraLabel(p.key) }), 3200, V.cfg(), { what: 'машина романтики', check: (x) => Array.isArray(x?.cards) && x.cards.length }, by());
        const cards = R.parseRMachine(j, { dice: m.dice }).filter(c => !p.romance.cards.some(k => norm(k.name) === norm(c.k.name)));
        m.cards = [...cards, ...m.cards].slice(0, 18);
        if (!cards.length) V.toast('info', 'Машина повторилась — ещё раз', '💌 Романтика');
    } finally { m.busy = false; V.render(); }
}

// ───────────── тапы и поля ─────────────

/** Тапы крыла романтики. → true, если тап наш. */
export async function handle(act, el, root) {
    const d = V.S.get();
    const id = el.dataset.id;
    const cur = () => V.cur();
    const val = (sel) => V.val(sel, root);
    switch (act) {
        case 'r-open-wing': await V.open('romance'); return true;
        case 'r-preset': { R.rApplyPreset(cur(), el.dataset.v); V.toast('success', `Основа романтики ${esc(short(cur().name))}: «${esc(RPRESETS.find(x => x.id === el.dataset.v)?.name || '')}»`, '💌 Романтика'); V.changed(); return true; }
        case 'r-style': cur().romance.base.style = el.dataset.v; V.changed(); return true;
        case 'r-warm': cur().romance.base.warmth.lvl = clamp(num(el.dataset.v, 3), 1, 5); V.changed(); return true;
        case 'r-max': { const p = cur(); p.romance.max = el.dataset.v === '' ? null : clamp(num(el.dataset.v, 2), 0, 9); V.changed(); return true; }
        case 'r-hard-add': limitSheet(); return true;
        case 'r-hard-pick': { const p = cur(); const has = p.romance.base.hard.find(h => h.k === el.dataset.v); if (has) p.romance.base.hard = p.romance.base.hard.filter(h => h !== has); else R.rAddLimit(p, el.dataset.v); V.changed(); limitSheet(true); return true; }
        case 'r-hard-own': { const t = val('[data-bd-new="rhard"]'); if (t) { R.rAddLimit(cur(), t); V.changed(); V.closeSheet(); } return true; }
        case 'r-hard-del': { const p = cur(); p.romance.base.hard = p.romance.base.hard.filter(h => h.id !== id); V.changed(); return true; }
        case 'r-soft-add': { const t = val('[data-bd-new="rsoft-t"]'); if (!t) return true; cur().romance.base.soft.push({ id: `rs${Date.now().toString(36)}`, t, cond: val('[data-bd-new="rsoft-c"]') }); V.changed(); return true; }
        case 'r-soft-del': { const p = cur(); p.romance.base.soft = p.romance.base.soft.filter(x => x.id !== id); V.changed(); return true; }
        case 'r-life-court': {
            const p = cur();
            const t = lifeCourt(el.dataset.v || p.name);
            if (!t) return true;
            if (norm(p.romance.base.note).includes(norm(t).slice(0, 40))) { V.toast('info', 'Это уже в основе', '💌 Романтика'); return true; }
            p.romance.base.note = [p.romance.base.note, t].filter(Boolean).join(' ');
            V.toast('success', `${esc(short(p.name))}: «как ухаживает» из Life — в основу. Теперь эту строку модели говорит Будуар.`, '💌 Романтика');
            V.changed();
            return true;
        }
        case 'r-wish-add': { const t = val('[data-bd-new="rwish"]'); if (!t) return true; cur().romance.wishes.push(R.fixRWish({ t })); V.changed(); return true; }
        case 'r-wish-del': { const p = cur(); p.romance.wishes = p.romance.wishes.filter(x => x.id !== id); V.changed(); return true; }
        case 'r-wish-card': { const p = cur(); const w = p.romance.wishes.find(x => x.id === id); if (w) { R.rAddCustom(p, str(w.t, 50), { state: 'fantasy', text: w.t, src: 'wish' }); p.romance.wishes = p.romance.wishes.filter(x => x !== w); V.toast('success', 'В карточках — мечтой: первый раз можно взвести в пульте', '💌 Романтика'); V.changed(); } return true; }
        case 'r-filter': ui().rfilter = el.dataset.v; V.render(); return true;
        case 'r-tag-f': ui().rtagF = el.dataset.v || ''; V.render(); return true;
        case 'r-more': ui().rAll = true; V.render(); return true;
        case 'r-open': cardSheet(cur().key, id); return true;
        case 'r-set': { const { k } = cardOfSheet(); if (!k) return true; const f = el.dataset.f; k[f] = f === 'power' ? clamp(num(el.dataset.v, 3), 1, 5) : el.dataset.v; V.changed(false); V.repaintSheet(); V.renderSoon(); return true; }
        case 'r-tog': {
            const { k } = cardOfSheet();
            if (!k) return true;
            const f = el.dataset.f;
            const v = el.dataset.v;
            if (f === 'when' && !k.when.length) k.when = [...R.rWhen(k)];   // было «по каталогу» — теперь своё
            k[f] = k[f].includes(v) ? k[f].filter(x => x !== v) : [...k[f], v];
            if (f === 'when' && !k.when.length) V.toast('info', 'Без моментов карточка берёт моменты каталога', '💌 Романтика');
            V.changed(false); V.repaintSheet(); V.renderSoon();
            return true;
        }
        case 'r-with': { const { k } = cardOfSheet(); if (!k) return true; k.with[R.rk(el.dataset.o)] = el.dataset.v; V.changed(false); V.repaintSheet(); V.renderSoon(); return true; }
        case 'r-ex-add': { const { k } = cardOfSheet(); const t = val('[data-bd-new="rex"]'); if (k && t) { k.ex.push(t); V.changed(false); V.repaintSheet(); } return true; }
        case 'r-ex-del': { const { k } = cardOfSheet(); if (k) { k.ex.splice(num(el.dataset.n, 0), 1); V.changed(false); V.repaintSheet(); } return true; }
        case 'r-del': { const { p, k } = cardOfSheet(); if (p && k && confirm(`Убрать «${k.name}»?`)) { p.romance.cards = p.romance.cards.filter(x => x !== k); V.closeSheet(); V.changed(); } return true; }
        case 'r-describe': await describe(); return true;
        case 'r-cat-open': catalogSheet(); return true;
        case 'r-cat-add': { const k = R.rAddFromCatalog(cur(), el.dataset.v); V.changed(false); if (k) cardSheet(cur().key, k.id); return true; }
        case 'r-own-add': { const n = prompt('Название — жест, слово, привычка:'); if (!str(n)) return true; const k = R.rAddCustom(cur(), n); V.changed(false); if (k) cardSheet(cur().key, k.id); return true; }
        case 'r-collect': await collect(); return true;
        case 'r-m-vibe': { const v = el.dataset.v; const m = ui().rmach; m.vibes = m.vibes.includes(v) ? m.vibes.filter(x => x !== v) : [...m.vibes, v]; V.render(); return true; }
        case 'r-m-n': ui().rmach.n = num(el.dataset.v, 4); V.render(); return true;
        case 'r-m-roll': await machine(); return true;
        case 'r-m-take': { const c = ui().rmach.cards[num(el.dataset.n, 0)]; if (!c) return true; const p = cur(); c.k.state = el.dataset.v; if (!p.romance.cards.some(x => norm(x.name) === norm(c.k.name))) p.romance.cards.push(R.fixRCard({ ...c.k })); c.taken = el.dataset.v; V.changed(); return true; }
        case 'r-m-drop': ui().rmach.cards.splice(num(el.dataset.n, 0), 1); V.render(); return true;
        // пульт
        case 'r-cycle': {
            const rs = romScene();
            const key = el.dataset.key;
            const fo = arr(rs.focus[key]);
            const of = arr(rs.off[key]);
            if (fo.includes(id)) { rs.focus[key] = fo.filter(x => x !== id); rs.off[key] = [...of, id]; }
            else if (of.includes(id)) { rs.off[key] = of.filter(x => x !== id); delete rs.adj[id]; }
            else rs.focus[key] = [...fo, id];
            V.saveChat(); V.changed(); A()?.renderSoon?.();
            return true;
        }
        case 'r-adj': { const rs = romScene(); rs.adj[id] = clamp(num(rs.adj[id], 0) + num(el.dataset.v, 0), -3, 3); V.saveChat(); V.changed(); A()?.renderSoon?.(); return true; }
        case 'r-first': { const rs = romScene(); rs.first = rs.first?.kid === id ? null : { key: el.dataset.key, kid: id }; V.saveChat(); V.changed(); A()?.renderSoon?.(); V.toast('info', rs.first ? 'Следующий ответ — впервые у них: неловко и по-настоящему' : 'Снято', '💌 Романтика'); return true; }
        case 'r-cue': { const rs = romScene(); rs.cue = rs.cue.includes(id) ? rs.cue.filter(x => x !== id) : [...rs.cue, id]; V.saveChat(); V.changed(); A()?.renderSoon?.(); return true; }
        case 'r-reset': { const rs = romScene(); rs.focus = {}; rs.off = {}; rs.adj = {}; rs.first = null; rs.cue = []; V.saveChat(); V.changed(); A()?.renderSoon?.(); V.toast('info', 'Сцена романтики сброшена: фокусы, «сегодня нет», впервые, заказы', '💌 Романтика'); return true; }
        case 'r-d-add': { const t = val('[data-bd-new="rd-t"]'); if (!t) return true; d.dreams.push({ id: `f${Date.now().toString(36)}`, t, who: [], where: val('[data-bd-new="rd-w"]'), done: false }); V.changed(); return true; }
        case 'r-d-del': d.dreams = d.dreams.filter(f => f.id !== id); V.changed(); return true;
        case 'r-d-done': { const f = d.dreams.find(x => x.id === id); if (f) f.done = true; V.changed(); return true; }
        default: return false;
    }
}

/** Поля крыла романтики. → true, если наше. */
export function onChange(el) {
    if (el.dataset.bdRin) {
        const p = V.cur();
        if (!p) return true;
        const path = el.dataset.bdRin.split('.');
        let o = p.romance.base;
        for (const k of path.slice(0, -1)) o = o[k];
        o[path[path.length - 1]] = txt(el.value);
        V.changed(false);
        return true;
    }
    if (el.dataset.bdR) {
        const { k } = cardOfSheet();
        if (!k) return true;
        const f = el.dataset.bdR;
        if (f === 'on') k.on = !!el.checked;
        else if (f === 'chance' || f === 'trust') k[f] = clamp(num(el.value, 0), 0, 100);
        else if (f === 'name') k.name = str(el.value) || k.name;
        else k[f] = txt(el.value);
        V.changed(false);
        V.renderSoon();
        return true;
    }
    if (el.dataset.bdRm === 'dice') { ui().rmach.dice = !!el.checked; return true; }
    return false;
}
export function onInput(el) {
    if (el.dataset.bdR && el.type === 'range') {
        const out = el.closest('.bd-sheet')?.querySelector(`[data-bd-out="r-${el.dataset.bdR}"]`);
        if (out) out.textContent = el.dataset.bdR === 'trust' ? (Number(el.value) ? `≥ ${el.value}` : 'нет') : `${el.value}%`;
        return true;
    }
    return false;
}

/** ⭐ «Образец из поста»: карточки романтики — тем же листом, что фетиши. */
export function lineCards(p, t) {
    const score = (k) => similar(t, `${k.name} ${k.text} ${rcardById(k.k)?.d || ''} ${k.ex.join(' ')}`);
    return p.romance.cards.filter(k => k.state !== 'no').map(k => ({ k, s: score(k) })).sort((a, b) => b.s - a.s);
}
export { plural };
