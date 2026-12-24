// ✦ Будуар — вход. Живёт рядом с Life (мост LifeBridge): его модели, тело, триггеры, доверие, фазы близости.
// Заметка модели — через Life; границы — своим ключом в самый конец промпта (после режимов Life).
// Плитка в основном Пульте Life, трекер «🌹 Будуар» в Сцене, чипы — в Пульте близости, сторож — под постом.
// 0.2: журнал поста — свайп и удаление откатывают ступени и желания; «что ушло модели» — в «Что записал пост».
// 0.3 (её вопрос «Там Нико никого не дублирует?»): своих «режимов» больше нет — вайбы горят по Life (состояние
// «Внутри» и «Поведение на сцену»); «🌐 Общее» переехало в Life → Правила сцены (там 🎲 шанс); плавающей 🌹 и строки
// под постом нет — это есть у Life (кнопка, плитка, чипы, «Что записал пост»).
// 0.4 (её «Как пульт близости и будуар, нужно такое же для романтики», 12.12.2026): 💗 романтика — своя основа,
// карточки с силой и «когда», ступени, сторож, химия, машина, пульт; моменты (на чувствах, свидание, после ссоры…)
// — по Life. Плитка «💌 Романтика» в Пульте Life, чипы — в листе «💗 Пульт романтики».
// 0.6 (её «кроме границ нужен еще список обязательных „правил в сексе“», 24.12.2026): 📜 правила — rules.js; уходят после
// всех границ, самыми последними, и уже в тот ответ, к которому ведёт её пост.

import * as C from './core.js';
import * as R from './rcore.js';
import * as RU from './rui.js';
import * as S from './store.js';
import * as U from './ui.js';
import * as F from './fit.js';
import { rulesFor } from './rules.js';
import { arr, str, esc, short } from './kit.js';

const ID = 'buduar';
const END_KEY = 'zzz_life_zz_buduar';
let api = null;
let last = null;

const ctx = () => SillyTavern.getContext();
const cfg = () => U.cfg();
/** Проза поста — без заметок и «компаса» (там идеи вроде «страстной близости», а не то, что было). */
const plainOf = (mes) => { try { if (api?.plainText) return api.plainText(mes); } catch { /* */ } return String(mes || '').replace(/<(details|horae\w*|compass|matrix|preg)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, ' ').replace(/<[^>]+>/g, ' '); };
const HOT = /(секс|трах|раздева|расст[её]г|стон|оргазм|кончи|возбужд|в постел|нагот|обнаж|член|бёдр|бедр)/i;

// ───────────── кто в сцене — для заметки ─────────────

function peopleFor(hot) {
    const names = U.scenePeople(hot);
    const st = U.chat();
    const mute = arr(st.mute);
    const defs = S.get().modes;
    const out = [];
    for (const n of names) {
        const p = U.prof(n, false);
        const key = p?.key || U.keyOf(n);
        const user = U.same(n, U.userName());
        // вайбы — только у персонажей и только по Life: за неё пишет она сама
        out.push({ key, name: n, user, p, mute: mute.includes(key), vibes: user ? [] : C.vibesOf(defs, U.lifeSig(n)) });
    }
    for (const P of out) {
        // 0.6.1: в постели — кто рядом, вне постели — его пара (раньше у неё — первый в списке, у остальных — всегда она)
        const pn = U.partnerIn(P.name, names, hot);
        P.partner = pn ? { name: pn, p: out.find(x => U.same(x.name, pn))?.p || U.prof(pn, false) } : null;
        P.together = names.some(n => U.same(n, pn));
    }
    return out;
}

function senses(names) {
    const body = {};
    const facts = {};
    const trig = {};
    for (const n of names) {
        const s = api?.senses || {};
        const lines = [];
        const f = {};
        try { const x = s.state?.(n); if (x?.id) f.state = x.id; } catch { /* */ }
        try { const p = s.preg?.(n); if (p?.ow) { f.pregWeek = p.ow; lines.push(`${p.ow}-я неделя: без давления на живот, грудь чувствительнее`); } } catch { /* */ }
        try { const h = s.hurt?.(n); if (h?.lvl >= 2) { f.hurt = h.lvl; lines.push(`свежие раны (тяжесть ${h.lvl}/4) — не задевать`); } } catch { /* */ }
        try { const a = s.arm?.(n); if (a && (a.st === 'off' || a.st === 'service')) lines.push('протез снят — металлической руки сейчас нет'); else if (a && (a.st === 'broken' || a.st === 'glitch')) lines.push('рука барахлит — осторожнее'); } catch { /* */ }
        try { const st = s.stones?.(); if (st && U.same(st.who, n) && st.lvl >= 2) { f.stones = st.lvl; lines.push(st.mode === 'attack' ? 'приступ Камней — тише и медленнее' : 'Камни гудят — бережнее'); } } catch { /* */ }
        try { const sl = s.sleep?.(n); if (sl?.debt >= 2) f.sleep = sl.debt; } catch { /* */ }
        try { trig[n] = arr(s.trigs?.(n)).map(x => str(x?.t || x)).filter(Boolean); } catch { trig[n] = []; }
        body[n] = lines;
        facts[n] = f;
    }
    return { body, facts, trig };
}

function trustOf(a, b) {
    try { const r = api?.senses?.rel?.(a, b); return Number.isFinite(r?.trust) ? r.trust : null; } catch { return null; }
}

const moodNow = () => { try { return api?.senses?.mood?.() || {}; } catch { return {}; } };
const heatNow = () => { try { const h = api?.chatMeta?.()?.heat?.cur; return h ? { live: true, phase: h.phase || 'act' } : null; } catch { return null; } };

function build() {
    const mood = moodNow();
    const heat = heatNow();
    const hot = C.phaseNow(mood, heat) !== 'out';
    const people = peopleFor(hot);
    const sn = senses(people.map(p => p.name));
    let where = 'home';
    try { const loc = String(api?.worldState?.()?.scene?.location || ''); where = /кафе|ресторан|бар|улиц|парк|офис|база|штаб|приём|гала|магазин|cafe|bar|street|office/i.test(loc) ? 'public' : 'home'; } catch { /* */ }
    const st = U.sceneNow();
    const d = S.get();
    const out = C.buildPrompt({
        people, mood, heat, scene: st, body: sn.body, facts: sn.facts, trig: sn.trig, trust: trustOf, where,
        fantasies: d.fantasies, modes: d.modes, rules: d.rules, userName: U.userName(),
        settings: U.kidsHere() ? { ...cfg(), outside: false, wishes: false } : cfg(),   // при детях вне постели — без намёков
    });
    // 0.5: тело к телу — кубики сцены (размер, теснота, первый раз), один раз на сцену Life
    try {
        const hc = api?.chatMeta?.()?.heat?.cur;
        if (hc && cfg().fit !== false) {
            const stc = U.chat();
            const key = String(hc.from ?? '');
            if (!stc.fit || stc.fit.key !== key) { stc.fit = { key, mes: Number(hc.from), res: F.rollScene(people.filter(P => !P.mute)), closed: false }; S.save(); U.saveChat(); }
            const note = F.sceneNote(stc.fit.res, short);
            if (note) out.life = [out.life, note].filter(Boolean).join('\n');
        }
    } catch (e) { console.warn('[Будуар] тело к телу', e); }
    // 0.4 — романтика: свои люди (все в сцене, с парой), свои моменты; пока идёт секс — только её границы
    try {
        const rp = RU.romPeople();
        const rs = senses(rp.map(P => P.name));
        let hearts = null;
        try { hearts = api?.senses?.hearts?.() || null; } catch { /* */ }
        const oc = RU.occasion();
        const ro = R.buildRomance({
            people: rp, mood, place: (() => { try { return String(api?.worldState?.()?.scene?.location || ''); } catch { return ''; } })(), hearts, dateEv: oc.date, fest: oc.fest,
            facts: rs.facts, trust: trustOf, scene: RU.romScene(), lift: st.lift, dreams: d.dreams, settings: cfg(), userName: U.userName(), hot,
        });
        out.life = [out.life, ro.life].filter(Boolean).join('\n');
        out.end = [out.end, ro.end].filter(Boolean).join('\n');
        out.rrolls = ro.rolls;
        out.rmoments = ro.moments;
    } catch (e) { console.warn('[Будуар] романтика', e); }
    out.end = [out.end, out.rules.text].filter(Boolean).join('\n');   // правила — последними: пресет велит «без check-ins», спор решает конец
    return out;
}

function setEnd(text) {
    const c = ctx();
    try { c.setExtensionPrompt(END_KEY, text || '', c.extension_prompt_types?.IN_CHAT ?? 1, 0, false, c.extension_prompt_roles?.SYSTEM ?? 0); } catch (e) { console.warn('[Будуар] границы', e); }
}

function prompt(type) {
    if (!cfg().on || !S.isReady() || !api?.hasChat?.() || type === 'quiet' || type === 'impersonate' || U.silent()) { if (type !== 'quiet') setEnd(''); return ''; }
    const fresh = typeof type === 'string' && type && type !== 'continue';
    if (!fresh && last) {
        // «🌒 раскрыть» и «⤓ продолжить»: до постели дошёл сам прошлый ответ — границ и правил он ещё не видел
        if (last.phase === 'out' && C.phaseNow(moodNow(), heatNow()) !== 'out') { try { const now = build(); last.end = now.end; last.phase = now.phase; } catch (e) { console.warn('[Будуар] границы к продолжению', e); } }
        setEnd(last.end);
        return last.life;
    }
    let out;
    try { out = build(); } catch (e) { console.warn('[Будуар] заметка', e); setEnd(''); return ''; }
    last = out;
    setEnd(out.end);
    if (fresh) {
        out.fresh = true;   // что ушло модели — запишу к посту, когда он придёт (MESSAGE_RECEIVED)
        const st = U.chat().scene;   // её прямая просьба (lift) не гаснет: она про этот пост, и новый вариант ответа — на него же
        if (st.cue.length || st.r.cue.length) { st.cue = []; st.r.cue = []; U.saveChat(); }
    }
    return out.life;
}

// ───────────── что ушло модели — к посту и свайпу ─────────────

function onReceived(id, type) {
    if (!last?.fresh || type === 'impersonate' || type === 'quiet') return;
    const i = Number(id);
    const m = ctx().chat?.[i];
    if (!m || m.is_user || m.is_system) return;
    last.fresh = false;
    const sw = m.swipe_id ?? 0;
    const d = S.get();
    const rec = { ...C.recMark(m, sw), at: Date.now(), picks: [], rpicks: [], rules: last.rules?.n || 0, modes: { ...(last.modes || {}) }, rmoments: { ...(last.rmoments || {}) } };
    for (const [key, r] of Object.entries(last.rolls || {})) {
        const who = d.profiles[key]?.name || key;
        for (const x of arr(r.pick)) rec.picks.push({ who, key, kid: x.k.id, name: x.k.name, roll: x.roll, ch: x.ch, focus: !!x.e.focus, first: !!x.e.first, mode: arr(rec.modes[key]).find(id => x.k.modes.includes(id)) || '' });
        if (r.hint) rec.picks.push({ who, key, kid: r.hint.k.id, name: r.hint.k.name, roll: r.hint.roll, ch: r.hint.ch, hint: true });
    }
    for (const [key, r] of Object.entries(last.rrolls || {})) {
        const who = d.profiles[key]?.name || key;
        for (const x of arr(r.pick)) rec.rpicks.push({ who, key, cid: x.k.id, name: x.k.name, roll: x.roll, ch: x.ch, focus: !!x.e.focus, first: !!x.e.first });
    }
    const s = U.chat();
    (s.ind[i] ||= {})[sw] = rec;
    const keys = Object.keys(s.ind).map(Number).sort((a, b) => a - b);
    if (keys.length > 200) for (const k of keys.slice(0, keys.length - 200)) delete s.ind[k];
    U.saveChat();
    paintSoon();
}

// ───────────── Летописец: сторож, ступени, желания ─────────────

function chron(i) {
    if (!cfg().on || !S.isReady() || U.silent()) return null;
    const m = ctx().chat?.[i];
    if (!m || m.is_user) return null;
    let hot = false;
    try { const mood = api?.senses?.mood?.() || {}; hot = !!(mood.intimOn || mood.intimLevel || api?.chatMeta?.()?.heat?.cur) || HOT.test(plainOf(m.mes)); } catch { /* */ }
    const people = peopleFor(hot);
    const hasWish = people.some(P => P.p?.wishes?.some(w => w.hidden && !w.voiced));
    // 0.4: романтика — у тех, кто в сцене со своей парой (или в разлуке с ней); её «никогда» сторож сверяет всегда
    const rp = cfg().romOn !== false ? RU.romPeople().filter(P => P.partner && P.p && R.hasRomance(P.p)) : [];
    if (!hot && !hasWish && !rp.length) return null;
    const rl = hot && cfg().rulesOn !== false && cfg().rulesGuard !== false && cfg().guard !== false ? rulesFor(S.get().rules, people.map(x => x.name)) : [];
    const P = hot ? people : people.map(x => ({ ...x, p: x.p ? { ...x.p, base: { ...x.p.base, hard: [] }, kinks: [] } : null }));
    const input = C.guardInput(P, rp, rl);
    if (!input) return null;
    return { key: '"bd": {"broke": [], "seen": [], "rseen": [], "voiced": []}', rule: C.guardRule(rl.length > 0), tokens: rl.length ? 340 : 260, input };
}

function afterPost(i, j, m) {
    if (!cfg().on || !S.isReady()) return;
    // 0.5: сцена кончилась — «первый раз» становится «уже было» (с кем и когда)
    try {
        const stc = U.chat();
        const hc = api?.chatMeta?.()?.heat?.cur;
        if (stc.fit && !stc.fit.closed && (!hc || String(hc.from ?? '') !== stc.fit.key)) {
            let day = '';
            try { day = String(api?.worldState?.()?.timestamp?.story_date || ''); } catch { /* */ }
            const names = F.closeFirst(stc.fit.res, (k) => S.get().profiles[k], day);
            stc.fit.closed = true;
            if (names.length) S.save();
            U.saveChat();
        }
    } catch (e) { console.warn('[Будуар] тело к телу', e); }
    const msg = m || ctx().chat?.[i];
    if (!msg) return;
    const sw = msg.swipe_id ?? 0;
    const d = S.get();
    const people = [...peopleFor(true), ...peopleFor(false)].filter((P, k, a) => a.findIndex(x => x.name === P.name) === k);
    const rp = cfg().romOn !== false ? RU.romPeople().filter(P => P.partner && P.p && R.hasRomance(P.p)) : [];
    const res = C.guardApply({ post: msg.mes, j, people, rpeople: rp, rules: d.rules, settings: cfg() });
    const s = U.chat();
    const G = (s.guard[i] && !s.guard[i].list && typeof s.guard[i] === 'object') ? s.guard[i] : (s.guard[i] = {});
    if (res.broke.length) G[sw] = { list: res.broke, at: Date.now(), ...C.recMark(msg, sw) }; else delete G[sw];
    if (!Object.keys(G).length) delete s.guard[i];
    // журнал поста: этот свайп заменяет другой — тот откатывается (ступени, желания — как до поста)
    const L = (s.log[i] ||= {});
    for (const [k, rec] of Object.entries(L)) if (Number(k) !== sw && rec.on) { C.undoJournal(d, s, rec.list); rec.on = false; }
    const legacy = !!s.done?.[i] && !Object.keys(L).some(k => Number(k) !== sw);   // запись 0.1 — без журнала: повторно не применяю
    const toasts = [];
    if (!L[sw] && !legacy) {
        const list = [];
        const partnerOf = (who) => people.find(P => P.name === who)?.partner?.name || '';
        for (const c of C.applySeen(d, res.seen, partnerOf, i, list)) if (c.to === 'once') toasts.push(`впервые: ${esc(c.kink)} — ${esc(short(c.who))}`); else toasts.push(`теперь их обычное: ${esc(c.kink)}`);
        for (const v of C.applyVoiced(d, res.voiced, i, list)) toasts.push(`${esc(short(v.who))} проговорился: ${esc(v.t)}`);
        // 0.4 — романтика: ступени пары («впервые: танец на кухне») и высказанные мечты
        const rPartnerOf = (who) => rp.find(P => P.name === who)?.partner?.name || '';
        for (const c of R.applyRSeen(d, res.rseen, rPartnerOf, i, list)) toasts.push(c.to === 'once' ? `💗 впервые: ${esc(c.card)} — ${esc(short(c.who))}` : `💗 теперь их обычное: ${esc(c.card)}`);
        for (const v of R.applyRVoiced(d, res.rvoiced, i, list)) toasts.push(`💗 ${esc(short(v.who))} проговорился о мечте: ${esc(v.t)}`);
        // Летописец Life заметил вкусы — сразу в профиль (вкусы — «может», жёсткий отказ — граница)
        for (const t of arr(j?.turnons).slice(0, 4)) {
            const who = people.find(P => U.same(P.name, t?.who))?.name || t?.who;
            if (!who || !str(t?.t)) continue;
            const p = U.prof(who);
            if (!p) continue;
            if (t.kind === 'nogo') { if (C.addLimit(p, str(t.t))) toasts.push(`граница ${esc(short(who))}: ${esc(t.t)}`); }
            else if (t.kind === 'kink' || t.kind === 'fetish') { if (!p.kinks.some(k => k.name.toLowerCase() === str(t.t).toLowerCase())) { p.kinks.push(C.fixKink({ name: str(t.t, 60), text: str(t.t), state: 'maybe', src: 'life' })); toasts.push(`заметил у ${esc(short(who))}: ${esc(t.t)}`); } }
            else if (t.kind === 'cold' && !p.base.cold.includes(str(t.t))) p.base.cold = [p.base.cold, str(t.t)].filter(Boolean).join('; ');
        }
        L[sw] = { on: true, list, ...C.recMark(msg, sw), at: Date.now() };
        const keys = Object.keys(s.log).map(Number).sort((a, b) => a - b);
        if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete s.log[k];
        S.save();
    } else if (L[sw] && !L[sw].on) { C.redoJournal(d, s, L[sw].list); L[sw].on = true; S.save(); }
    if (j?.scene?.end) { s.scene.focus = {}; s.scene.off = {}; s.scene.adj = {}; s.scene.first = null; }   // романтика — своя сцена (scene.r), её это не гасит
    const gk = Object.keys(s.guard).map(Number).sort((a, b) => a - b);
    if (gk.length > 80) for (const k of gk.slice(0, gk.length - 80)) delete s.guard[k];
    U.saveChat();
    const missed = res.broke.filter(x => x.kind === 'rule');
    const crossed = res.broke.filter(x => x.kind !== 'rule');
    if (crossed.length) U.toast('warning', `⚠ граница в посте #${i}: ${crossed.map(x => esc(x.lim)).join(', ')} — под постом можно переписать`, crossed.every(x => x.kind === 'rom') ? '💌 Романтика' : '🌹 Будуар', { timeOut: 5000 });
    if (missed.length) U.toast('warning', `📜 правило пропущено в посте #${i}: ${missed.map(x => esc(x.lim)).join(', ')} — под постом можно поправить`, '🌹 Будуар', { timeOut: 5000 });
    if (toasts.length) U.toast('info', toasts.join('<br>'), '🌹 Будуар', { timeOut: 5000 });
    try { api?.updatePrompt?.(); } catch { /* */ }
    setTimeout(U.paintAll, 60);
    U.renderSoon();
}

// ───────────── свайп, удаление, правка — журнал за ними ─────────────

function onSwiped(id) {
    const i = Number(id);
    const m = ctx().chat?.[i];
    if (!m || !S.isReady()) return;
    const sw = m.swipe_id ?? 0;
    const s = U.chat();
    const L = s.log?.[i];
    const d = S.get();
    let ch = false;
    if (L) {
        for (const [k, rec] of Object.entries(L)) if (Number(k) !== sw && rec.on) { C.undoJournal(d, s, rec.list); rec.on = false; ch = true; }
        const cur = L[sw];
        if (cur && !cur.on) { C.redoJournal(d, s, cur.list); cur.on = true; ch = true; }
    }
    if (ch) { S.save(); U.saveChat(); try { api?.updatePrompt?.(); } catch { /* */ } U.renderSoon(); }
    paintSoon();
}

function onDeleted() {
    if (!S.isReady()) return;
    const s = U.chat();
    const d = S.get();
    const chat = ctx().chat || [];
    // удалили сразу несколько постов — откат с последнего к первому (иначе бережный откат споткнётся о более свежий)
    let ch = C.healJournal(s.log, chat, d, s);
    ch = C.healByText(s.ind, chat) || ch;
    ch = C.healByText(s.guard, chat) || ch;
    for (const k of Object.keys(s.done || {})) if (Number(k) >= chat.length) { delete s.done[k]; ch = true; }
    if (ch) { S.save(); U.saveChat(); try { api?.updatePrompt?.(); } catch { /* */ } U.renderSoon(); }
    paintSoon();
}

/** Пост поправили (руками или Life переписал кусок) — запись остаётся за ним: новый хеш текста. */
function onEdited(id) {
    const i = Number(id);
    const m = ctx().chat?.[i];
    if (!m || !S.isReady()) return;
    const sw = m.swipe_id ?? 0;
    const s = U.chat();
    let ch = false;
    for (const store of [s.log, s.ind, s.guard]) {
        const rec = store?.[i]?.[sw];
        if (rec && typeof rec === 'object') { const mk = C.recMark(m, sw); if (rec.h !== mk.h) { rec.h = mk.h; ch = true; } if (!rec.d && mk.d) rec.d = mk.d; }
    }
    if (ch) U.saveChat();
    paintSoon();
}

let pt = 0;
function paintSoon() { clearTimeout(pt); pt = setTimeout(U.paintAll, 120); }

// ───────────── «Что записал пост» в Life — строки Будуара ─────────────

function recs(i) {
    if (!cfg().on || !S.isReady()) return [];
    const m = ctx().chat?.[i];
    if (!m || m.is_user) return [];
    const sw = m.swipe_id ?? 0;
    const s = U.chat();
    const out = [];
    const ind = s.ind?.[i]?.[sw];
    if (ind) {
        if (ind.rules) out.push({ id: 'bdrl', g: 'Будуар', icon: 'shield', t: `ушло модели: правила в сексе — ${ind.rules}` });
        arr(ind.picks).forEach((x, n) => out.push({ id: `bdp${n}`, g: 'Будуар', icon: x.hint ? 'spark' : 'dice', t: `ушло модели: ${short(x.who)} — ${x.name}${x.focus ? ' (взвела в пульте)' : x.first ? ' (впервые)' : x.hint ? ` (намёк вне постели, кубик ${x.roll})` : ` (кубик ${x.roll} из ${x.ch})`}${x.mode ? ` · режим «${U.modeName(x.mode)}»` : ''}` }));
        for (const [key, ids0] of Object.entries(ind.modes || {})) { const ids = Array.isArray(ids0) ? ids0 : ids0 ? [ids0] : []; if (ids.length) out.push({ id: `bdm${key}`, g: 'Будуар', icon: 'flame', t: `${short(S.get().profiles[key]?.name || key)}: ${ids.map(id => U.modeName(id)).join(', ')} (по Life) — модель знала, как это у него` }); }
        arr(ind.rpicks).forEach((x, n) => out.push({ id: `bdr${n}`, g: 'Романтика', icon: 'heart', t: `ушло модели: ${short(x.who)} — ${x.name}${x.focus ? ' (взвела в пульте)' : x.first ? ' (впервые)' : ` (кубик ${x.roll} из ${x.ch})`}` }));
        for (const [key, ms] of Object.entries(ind.rmoments || {})) { if (arr(ms).some(m => m !== 'day')) out.push({ id: `bdrm${key}`, g: 'Романтика', icon: 'heart', t: `${short(S.get().profiles[key]?.name || key)}: момент — ${arr(ms).map(U.rwhenName).join(', ')}` }); }
    }
    const L = s.log?.[i]?.[sw];
    if (L?.on) {
        L.list.forEach((e, n) => {
            const del = async () => { C.undoJournal(S.get(), U.chat(), [e]); L.list = L.list.filter(x => x !== e); S.save(); U.saveChat(); U.renderSoon(); };
            if (e.t === 'seen' && e.from !== e.to) out.push({ id: `bdj${n}`, g: 'Будуар', icon: 'heart', t: `${e.to === 'once' ? 'впервые' : 'теперь их обычное'}: ${e.name} — ${short(e.who)}`, del });
            else if (e.t === 'voiced') out.push({ id: `bdj${n}`, g: 'Будуар', icon: 'ear', t: `${short(e.who)} проговорился: ${e.name}`, del });
            else if (e.t === 'rseen' && e.from !== e.to) out.push({ id: `bdj${n}`, g: 'Романтика', icon: 'heart', t: `${e.to === 'once' ? 'впервые' : 'теперь их обычное'}: ${e.name} — ${short(e.who)}`, del });
            else if (e.t === 'rvoiced') out.push({ id: `bdj${n}`, g: 'Романтика', icon: 'ear', t: `${short(e.who)} проговорился о мечте: ${e.name}`, del });
        });
    }
    const g = U.guardOf(i, m);
    arr(g?.list).forEach((x, n) => { if (!x.off) out.push({ id: `bdg${n}`, g: x.kind === 'rom' ? 'Романтика' : 'Будуар', icon: 'triangle', t: `${x.kind === 'rule' ? '📜 пропущено правило' : '⚠ граница'}: ${x.lim}${x.who ? ` — ${short(x.who)}` : ''}${x.done ? ' (переписано)' : ''}`, del: async () => { x.off = true; U.saveChat(); } }); });
    return out;
}

// 0.5: 🌸 «Первый раз» под первым постом сцены
function paintFit(el, id) {
    const f = U.chat().fit;
    const old = el.querySelector(':scope .bd-first');
    const html = f && f.mes === id ? F.plaqueHtml(f.res, esc, short) : '';
    if (!html) { old?.remove(); return; }
    if (old?.dataset.sig === String(html.length)) return;
    old?.remove();
    (el.querySelector('.mes_block') || el).insertAdjacentHTML('beforeend', html.replace('class="bd-first"', `class="bd-first" data-sig="${html.length}"`));
}

// ───────────── регистрация ─────────────

function register() {
    const B = globalThis.LifeBridge;
    if (!B?.register) return false;
    if (B.modules?.().includes(ID)) return true;
    B.register({
        id: ID,
        init(a) { api = a; U.setApi(a); },
        prompt: (type) => prompt(type),
        chron: (i) => chron(i),
        afterPost: (i, j, m) => afterPost(i, j, m),
        paint: (el, id) => { U.paint(el, id); try { paintFit(el, id); } catch (e) { console.warn('[Будуар] 🌸', e); } },
        tile: { ico: '🌹', label: 'Будуар', open: () => U.open() },
        // ⭐ «✎ править» Life → тап по абзацу → «🌹 В Будуар»: абзац образцом к фетишу или жесту (Life 1.2.1+)
        line: { ico: '🌹', label: 'В Будуар', sub: 'этот абзац — образцом к фетишу или жесту', run: (i, line, sent, who) => U.fromLine(i, line, sent, who) },
        sceneHtml: () => '',
    });
    // 0.4 — плитка «💌 Романтика» рядом с «🌹 Будуар» (Пульт Life → «Близость и соседи»): открывает крыло романтики
    try { if (!B.modules?.().includes('buduar-rom')) B.register({ id: 'buduar-rom', tile: { ico: '💌', label: 'Романтика', open: () => U.open('romance') } }); } catch (e) { console.warn('[Будуар] плитка романтики', e); }
    try { if (Array.isArray(B.joins) && !B.joins.includes(join)) B.joins.push(join); } catch { /* */ }
    try {
        api?.shelf?.tracker?.({
            id: 'buduar', ico: '🌹', name: 'Будуар',
            on: () => cfg().on,
            hint: 'Пульт сцены: фетиш — тап 🔥 в фокус, ещё тап 🚫 сегодня нет; «впервые» — для того, чего ещё не было; фантазии — к месту в следующий ответ. Вайбы (флирт, искра) горят по Life: «Внутри» и «Поведение на сцену».',
            idle: 'Профилей пока нет — открой Будуар.',
            state: () => { try { const m = api?.senses?.mood?.() || {}; return m.intimOn || m.intimLevel ? 'сцена' : U.vibesLabel(); } catch { return ''; } },
            html: () => U.pultHtml(true),
        });
    } catch (e) { console.warn('[Будуар] трекер', e); }
    try { api?.shelf?.recs?.((i) => recs(i)); } catch (e) { console.warn('[Будуар] что записал пост', e); }
    S.load(cfg().file).then(() => { moveCommon(); try { api?.updatePrompt?.(); } catch { /* */ } U.paintAll(); });
    return true;
}

/**
 * 0.3 — «🌐 Общее» Будуара → Life «Правила сцены» (у правил теперь 🎲 шанс и «всегда — без сверки»).
 * Переносит, когда Life отдаёт rules.add (1.3.2+); старый Life — заметки лежат как были, ничего не теряется.
 */
function moveCommon() {
    const d = S.get();
    if (!S.isReady() || !d.common.length || typeof api?.rules?.add !== 'function') return 0;
    let n = 0;
    const left = [];
    for (const c of d.common) {
        const r = C.commonRule(c, d.modes);
        if (!r) continue;
        try { if (api.rules.add(r)) n++; } catch (e) { console.warn('[Будуар] общее → правила', e); left.push(c); }
    }
    d.common = left;
    S.save();
    if (n) U.toast('success', `🌐 Общее переехало в Life → Правила сцены: ${n}. Шанс 🎲 и «когда» — при них.`, '🌹 Будуар', { timeOut: 7000 });
    return n;
}

// «Не пропусти»: в её посте прямая просьба того, что «только если»; и ведёт ли пост к сексу — тогда границы и правила уходят
// уже в этот ответ (Life узнаёт о сцене из поста по явным словам или после ответа, а первый шаг бывает прямо в нём)
function join(u) {
    if (!cfg().on || !S.isReady() || U.silent()) return null;
    const softs = [];
    const people = peopleFor(true);
    for (const P of people) for (const s of arr(P.p?.base?.soft)) softs.push({ id: s.id, t: s.t, cond: s.cond, who: P.name });
    // 0.4: «только если» романтики («нежности на людях — только если она сама начнёт») — та же её прямая просьба
    if (cfg().romOn !== false) for (const P of RU.romPeople()) if (!P.user && P.partner && U.same(P.partner.name, U.userName())) for (const s of arr(P.p?.romance?.base?.soft)) if (!softs.some(x => x.id === s.id)) softs.push({ id: s.id, t: s.t, cond: s.cond, who: P.name });
    const ruled = cfg().rulesOn !== false && rulesFor(S.get().rules, people.map(P => P.name)).length > 0;
    if (!softs.length && !ruled) return null;
    const lift = `\n\nbd_lift — Будуар: просит ли игрок в ЭТОМ посте прямо (словами или явным действием) то, что разрешено только по её просьбе: ${softs.map(s => `${s.id} — ${s.t} (${String(s.cond || '').replace(/\{\{user\}\}/g, U.userName())})`).join('; ')}. Добавь в ответ поле "bd_lift": ["id", …] — только явная просьба, намёк не считается; нет — [].`;
    const go = '\n\nbd_go — Будуар: ведёт ли игрок в ЭТОМ посте к сексу — словами или делом (зовёт в постель, раздевает, просит, продолжает начатое). Добавь в ответ поле "bd_go": true или false; поцелуй, объятия, нежность и шутка про секс сами по себе — false.';
    return {
        system: `${softs.length ? lift : ''}${ruled ? go : ''}`,
        input: '',
        tokens: (softs.length ? 50 : 0) + (ruled ? 10 : 0),
        take: (j) => {
            const ids = arr(j?.bd_lift).filter(id => softs.some(s => s.id === id));
            const st = U.chat().scene;
            const led = j?.bd_go === true || j?.bd_go === 'true';
            if (ids.length || led || st.lift.length || st.go) { st.lift = ids; st.go = led; st.askAt = u; U.saveChat(); }
            if (ids.length) U.toast('info', `Она попросила прямо: ${ids.map(id => esc(softs.find(s => s.id === id)?.t || '')).join(', ')} — в этот ответ можно`, '🌹 Будуар', { timeOut: 3500 });
        },
    };
}

function addWand() {
    const menu = document.getElementById('extensionsMenu');
    if (!menu) return false;
    if (document.getElementById('bd-wand')) return true;
    const el = document.createElement('div');
    el.id = 'bd-wand';
    el.className = 'list-group-item flex-container flexGap5 interactable';
    el.tabIndex = 0;
    el.innerHTML = '<div class="fa-solid fa-fire-flame-curved extensionsMenuExtensionButton"></div><span>Будуар</span>';
    el.addEventListener('click', () => { try { $('#extensionsMenu').fadeOut(200); } catch { /* */ } U.open(); });
    menu.append(el);
    return true;
}

function settingsDrawer() {
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!host || document.getElementById('bd-drawer')) return;
    const s = cfg();
    host.insertAdjacentHTML('beforeend', `
    <div id="bd-drawer" class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header"><b>🌹 Будуар</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
        <div class="inline-drawer-content">
            <label class="checkbox_label"><input type="checkbox" id="bd_on" ${s.on ? 'checked' : ''}> Включено</label>
            <small>Профили близости: основа, фетиши с силой и контекстом, вайбы (флирт, искра, свои — горят по Life), химия, фетиш-машина на Гроке. 💗 Романтика — такая же: основа, карточки, ступени, сторож, химия, машина, пульт. Пульт Life → «Близость и соседи» → 🌹 или 💌, палочка → «Будуар», команда <code>/buduar</code> (<code>/buduar rom</code>). Нужен Life 1.3.2+ (Пульт романтики — 1.5).</small>
            <div class="menu_button" id="bd_open" style="margin-top:6px">Открыть</div>
        </div>
    </div>`);
    document.getElementById('bd_on')?.addEventListener('change', (e) => { cfg().on = !!e.target.checked; U.saveCfg(); try { api?.updatePrompt?.(); } catch { /* */ } if (!cfg().on) setEnd(''); });
    document.getElementById('bd_open')?.addEventListener('click', () => U.open());
}

function registerSlash() {
    try {
        const { SlashCommandParser, SlashCommand } = ctx();
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'buduar',
            helpString: 'Будуар: профили близости. /buduar pult — пульт сцены; rules — правила в сексе; lib — все профили; machine — фетиш-машина; chem — химия; rom — романтика (rpult — её пульт, rchem — химия, rmachine — машина романтики).',
            returns: 'ничего',
            unnamedArgumentList: [],
            callback: (_a, v) => {
                const w = String(v || '').trim().toLowerCase();
                const map = { pult: 'pult', пульт: 'pult', rules: 'rules', правила: 'rules', machine: 'machine', машина: 'machine', tender: 'romance', нежность: 'romance', rom: 'romance', romance: 'romance', романтика: 'romance', rpult: 'rpult', rchem: 'rchem', rmachine: 'rmachine', chem: 'chem', химия: 'chem', lib: 'lib', все: 'lib', библиотека: 'lib', cfg: 'cfg' };
                U.open(map[w] || '');
                return '';
            },
        }));
    } catch (e) { console.warn('[Будуар] команда', e); }
}

globalThis.Buduar = {
    version: C.VERSION,
    open: (tab, who) => U.open(tab, who),
    /** ⭐ Абзац поста — образцом к фетишу или жесту (лист выбора). */
    fromLine: (i, line, sent, who) => U.fromLine(i, line, sent, who),
    /**
     * Life не шлёт своё, когда это ведёт Будуар: 'tastes' — строку «Вкусы в постели» (Пульт близости);
     * 'bed' + кто — «как он в постели» из «Внутри» (1.3.2), если у его профиля есть основа, границы или фетиши.
     */
    owns: (what, who = '') => {
        if (!cfg().on || !S.isReady()) return false;
        if (what === 'tastes') return Object.values(S.get().profiles).some(p => p.kinks.length || p.base.hard.length);
        if (what === 'bed') { const p = who ? U.prof(who, false) : null; return !!p && (!!p.base.style || !!p.base.note || p.base.hard.length > 0 || p.kinks.some(k => k.state === 'yes' || k.state === 'maybe')); }
        // 0.4: «как он ухаживает» ведёт романтика Будуара — Life «Внутри» тогда свою строку стиля не шлёт
        if (what === 'court') { if (cfg().romOn === false) return false; const p = who ? U.prof(who, false) : null; return !!p && R.ownsCourt(p); }
        return false;
    },
    /** 0.4 — коротко, как он ухаживает: Life кладёт это в идеи инициативы, чтобы его ухаживания были его, а не общие. */
    courtBrief: (who) => { try { if (cfg().romOn === false || !S.isReady()) return ''; return R.courtBrief(U.prof(who, false)); } catch { return ''; } },
    /** 0.4 — пульт романтики (чипы карточек тех, кто в сцене) для листа «💗 Пульт романтики» Life. */
    romPultHtml: () => { try { return U.rpultHtml(true); } catch { return ''; } },
    /** 0.4 — какие моменты романтики идут сейчас у него: ['day', 'bond', …] (что модель получила в прошлый раз). */
    romMoments: (who) => { try { const p = U.prof(who, false); return p ? arr(last?.rmoments?.[p.key]) : []; } catch { return []; } },
    /** Колпак на оттенок секса Life. */
    capTone: (tone, o = {}) => { try { return C.capTone(tone, { manual: !!o.manual, people: peopleFor(true), scene: U.sceneNow(), settings: cfg() }); } catch { return tone; } },
    /** Чипы для Пульта близости Life. */
    pultHtml: () => { try { return U.pultHtml(true); } catch { return ''; } },
    /** Для листа «💗» Life до 1.5 — теперь это пульт романтики. */
    bondHtml: () => { try { return U.rpultHtml(true); } catch { return ''; } },
    /** Из Шкафа: хэды 18+ → профиль. items: [{ t, kind: 'kink'|'limit'|'after'|'words'|'other', name }] */
    importShkaf: (who, items) => { const p = U.prof(who); if (!p) return 0; const n = C.fromShkaf(p, items); if (n) S.save(); U.renderSoon(); return n; },
    lastRolls: () => last?.rolls || null,
    /** 0.3 — какие вайбы у него горят сейчас (по Life): [{ id, name, ico }]. Ставит их Life: «Внутри» и «Поведение на сцену». */
    vibesOf: (who) => { try { return C.vibesOf(S.get().modes, U.lifeSig(who)).map(id => ({ id, name: U.modeName(id), ico: U.modeIco(id) })); } catch { return []; } },
    /** Всё целиком — для копии (тот же формат, что ⬇ в ⚙). */
    exportAll: () => C.exportAll(S.get()),
};

jQuery(async () => {
    U.cfg();
    S.setFailHandler((e) => U.toast('warning', `Не записала профили на сервер: ${esc(e?.message || e)}. Копия есть в браузере — попробую ещё раз при следующей правке.`));
    document.addEventListener('click', U.onClick, true);
    document.addEventListener('change', U.onChange);
    document.addEventListener('input', U.onInput);
    document.addEventListener('paste', U.onPaste, true);
    settingsDrawer();
    registerSlash();
    if (!addWand()) { let t = 0; const iv = setInterval(() => { if (addWand() || ++t > 40) clearInterval(iv); }, 500); }
    let tries = 0;
    const iv = setInterval(() => {
        if (register()) { clearInterval(iv); console.log('[Будуар] подключился к Life'); return; }
        if (++tries > 120) { clearInterval(iv); window.toastr?.warning?.('Будуар живёт рядом с Life, а Life не найден или старый (нужен мост LifeBridge).', '🌹 Будуар', { timeOut: 12000 }); }
    }, 500);
    try {
        const { eventSource, event_types: E } = ctx();
        eventSource.on(E.CHAT_CHANGED, () => { last = null; U.onChatChanged(); if (U.isOpen()) U.close(); setEnd(''); paintSoon(); });
        for (const ev of [E.CHARACTER_MESSAGE_RENDERED, E.MESSAGE_UPDATED, E.MORE_MESSAGES_LOADED]) if (ev) eventSource.on(ev, paintSoon);
        if (E.MESSAGE_RECEIVED) eventSource.on(E.MESSAGE_RECEIVED, (id, type) => { try { onReceived(id, type); } catch (e) { console.warn('[Будуар] что ушло модели', e); } });
        if (E.MESSAGE_SWIPED) eventSource.on(E.MESSAGE_SWIPED, (id) => { try { onSwiped(id); } catch (e) { console.warn('[Будуар] свайп', e); } });
        for (const ev of [E.MESSAGE_DELETED, E.MESSAGE_SWIPE_DELETED]) if (ev) eventSource.on(ev, () => { setTimeout(() => { try { onDeleted(); } catch (e) { console.warn('[Будуар] удаление', e); } }, 50); });
        for (const ev of [E.MESSAGE_EDITED, E.MESSAGE_UPDATED]) if (ev) eventSource.on(ev, (id) => { try { onEdited(id); } catch (e) { console.warn('[Будуар] правка', e); } });
    } catch (e) { console.warn('[Будуар] события', e); }
});
