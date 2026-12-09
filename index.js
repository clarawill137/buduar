// ✦ Будуар — вход. Живёт рядом с Life (мост LifeBridge): его модели, тело, триггеры, доверие, фазы близости.
// Заметка модели — через Life; границы — своим ключом в самый конец промпта (после режимов Life).
// Плитка в основном Пульте Life, трекер «🌹 Будуар» в Сцене, чипы — в Пульте близости, сторож — под постом.

import * as C from './core.js';
import * as S from './store.js';
import * as U from './ui.js';
import { arr, str, esc, short, norm } from './kit.js';

const ID = 'buduar';
const END_KEY = 'zzz_life_zz_buduar';
let api = null;
let last = null;

const ctx = () => SillyTavern.getContext();
const cfg = () => U.cfg();
const HOT = /(секс|трах|раздева|расст[её]г|стон|оргазм|кончи|возбужд|в постел|нагот|обнаж|член|бёдр|бедр)/i;

// ───────────── кто в сцене — для заметки ─────────────

function peopleFor(hot) {
    const names = U.scenePeople(hot);
    const out = [];
    for (const n of names) {
        const p = U.prof(n, false);
        out.push({ key: p?.key || U.keyOf(n), name: n, user: U.same(n, U.userName()), p });
    }
    for (const P of out) {
        const pn = P.user ? out.find(x => !x.user)?.name : (out.find(x => x.user)?.name || out.find(x => x !== P)?.name);
        P.partner = pn ? { name: pn, p: out.find(x => x.name === pn)?.p || U.prof(pn, false) } : null;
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

function build() {
    const mood = (() => { try { return api?.senses?.mood?.() || {}; } catch { return {}; } })();
    const heat = (() => { try { const h = api?.chatMeta?.()?.heat?.cur; return h ? { live: true, phase: h.phase || 'act' } : null; } catch { return null; } })();
    const hot = C.phaseNow(mood, heat) !== 'out';
    const people = peopleFor(hot);
    const sn = senses(people.map(p => p.name));
    let where = 'home';
    try { const loc = String(api?.worldState?.()?.scene?.location || ''); where = /кафе|ресторан|бар|улиц|парк|офис|база|штаб|приём|гала|магазин|cafe|bar|street|office/i.test(loc) ? 'public' : 'home'; } catch { /* */ }
    const st = U.chat().scene;
    const out = C.buildPrompt({
        people, mood, heat, scene: st, body: sn.body, facts: sn.facts, trig: sn.trig, trust: trustOf, where,
        fantasies: S.get().fantasies, settings: cfg(), userName: U.userName(),
    });
    // жесты, которые она сама взвела в «💗 Близость»
    const g = [];
    for (const id of arr(st.cueG)) {
        for (const P of people) { const x = P.p?.romance.gestures.find(y => y.id === id); if (x) g.push(`${short(P.name)} — ${x.t}`); }
    }
    if (g.length) out.life = [out.life, `[Будуар — к месту в этом ответе (её выбор): ${g.join('; ')}. Естественно, между делом.]`].filter(Boolean).join('\n');
    return out;
}

function setEnd(text) {
    const c = ctx();
    try { c.setExtensionPrompt(END_KEY, text || '', c.extension_prompt_types?.IN_CHAT ?? 1, 0, false, c.extension_prompt_roles?.SYSTEM ?? 0); } catch (e) { console.warn('[Будуар] границы', e); }
}

function prompt(type) {
    if (!cfg().on || !S.isReady() || !api?.hasChat?.() || type === 'quiet' || type === 'impersonate') { if (type !== 'quiet') setEnd(''); return ''; }
    const fresh = typeof type === 'string' && type && type !== 'continue';
    if (!fresh && last) { setEnd(last.end); return last.life; }
    let out;
    try { out = build(); } catch (e) { console.warn('[Будуар] заметка', e); setEnd(''); return ''; }
    last = out;
    setEnd(out.end);
    if (fresh) {
        const st = U.chat().scene;
        if (st.cue.length || st.cueG.length || st.lift.length) { st.cue = []; st.cueG = []; st.lift = []; U.saveChat(); }
    }
    return out.life;
}

// ───────────── Летописец: сторож, ступени, желания ─────────────

function chron(i) {
    if (!cfg().on || !S.isReady()) return null;
    const m = ctx().chat?.[i];
    if (!m || m.is_user) return null;
    let hot = false;
    try { const mood = api?.senses?.mood?.() || {}; hot = !!(mood.intimOn || mood.intimLevel || api?.chatMeta?.()?.heat?.cur) || HOT.test(String(m.mes || '').slice(0, 8000)); } catch { /* */ }
    const people = peopleFor(hot);
    const hasWish = people.some(P => P.p?.wishes?.some(w => w.hidden && !w.voiced));
    if (!hot && !hasWish) return null;
    const P = hot ? people : people.map(x => ({ ...x, p: x.p ? { ...x.p, base: { ...x.p.base, hard: [] }, kinks: [] } : null }));
    const input = C.guardInput(P);
    if (!input) return null;
    return { key: '"bd": {"broke": [], "seen": [], "voiced": []}', rule: C.GUARD_RULE, tokens: 220, input };
}

function afterPost(i, j, m) {
    if (!cfg().on || !S.isReady()) return;
    const msg = m || ctx().chat?.[i];
    if (!msg) return;
    const people = [...peopleFor(true), ...peopleFor(false)].filter((P, k, a) => a.findIndex(x => x.name === P.name) === k);
    const res = C.guardApply({ post: msg.mes, j, people, settings: cfg() });
    const s = U.chat();
    if (res.broke.length) s.guard[i] = { list: res.broke, at: Date.now() }; else delete s.guard[i];
    if (!s.done || typeof s.done !== 'object') s.done = {};
    const toasts = [];
    if (!s.done[i]) {
        s.done[i] = 1;
        const partnerOf = (who) => people.find(P => P.name === who)?.partner?.name || '';
        for (const c of C.applySeen(S.get(), res.seen, partnerOf, i)) if (c.to === 'once') toasts.push(`впервые: ${esc(c.kink)} — ${esc(short(c.who))}`); else toasts.push(`теперь их обычное: ${esc(c.kink)}`);
        for (const v of C.applyVoiced(S.get(), res.voiced, i)) toasts.push(`${esc(short(v.who))} проговорился: ${esc(v.t)}`);
        // Летописец Life заметил вкусы — сразу в профиль (вкусы — «может», жёсткий отказ — граница)
        for (const t of arr(j?.turnons).slice(0, 4)) {
            const who = people.find(P => U.same(P.name, t?.who))?.name || t?.who;
            if (!who || !str(t?.t)) continue;
            const p = U.prof(who);
            if (t.kind === 'nogo') { if (C.addLimit(p, str(t.t))) toasts.push(`граница ${esc(short(who))}: ${esc(t.t)}`); }
            else if (t.kind === 'kink' || t.kind === 'fetish') { if (!p.kinks.some(k => norm(k.name) === norm(t.t))) { p.kinks.push(C.fixKink({ name: str(t.t, 60), text: str(t.t), state: 'maybe', src: 'life' })); toasts.push(`заметил у ${esc(short(who))}: ${esc(t.t)}`); } }
            else if (t.kind === 'cold' && !p.base.cold.includes(str(t.t))) p.base.cold = [p.base.cold, str(t.t)].filter(Boolean).join('; ');
        }
        const keys = Object.keys(s.done).map(Number).sort((a, b) => a - b);
        if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete s.done[k];
        S.save();
    }
    if (j?.scene?.end) { s.scene.focus = {}; s.scene.off = {}; s.scene.adj = {}; s.scene.first = null; }
    const gk = Object.keys(s.guard).map(Number).sort((a, b) => a - b);
    if (gk.length > 80) for (const k of gk.slice(0, gk.length - 80)) delete s.guard[k];
    U.saveChat();
    if (res.broke.length) U.toast('warning', `⚠ граница в посте #${i}: ${res.broke.map(x => esc(x.lim)).join(', ')} — под постом можно переписать`, '🌹 Будуар', { timeOut: 5000 });
    if (toasts.length) U.toast('info', toasts.join('<br>'), '🌹 Будуар', { timeOut: 5000 });
    setTimeout(U.paintAll, 60);
    U.renderSoon();
}

// «Не пропусти»: в её посте прямая просьба того, что «только если»
function join(u) {
    if (!cfg().on || !S.isReady()) return null;
    const softs = [];
    for (const P of peopleFor(true)) for (const s of arr(P.p?.base?.soft)) softs.push({ id: s.id, t: s.t, cond: s.cond, who: P.name });
    if (!softs.length) return null;
    return {
        system: `\n\nbd_lift — Будуар: просит ли игрок в ЭТОМ посте прямо (словами или явным действием) то, что разрешено только по её просьбе: ${softs.map(s => `${s.id} — ${s.t} (${String(s.cond || '').replace(/\{\{user\}\}/g, U.userName())})`).join('; ')}. Добавь в ответ поле "bd_lift": ["id", …] — только явная просьба, намёк не считается; нет — [].`,
        input: '',
        tokens: 50,
        take: (j) => {
            const ids = arr(j?.bd_lift).filter(id => softs.some(s => s.id === id));
            const st = U.chat().scene;
            if (ids.length || st.lift.length) { st.lift = ids; U.saveChat(); }
            if (ids.length) U.toast('info', `Она попросила прямо: ${ids.map(id => esc(softs.find(s => s.id === id)?.t || '')).join(', ')} — в этот ответ можно`, '🌹 Будуар', { timeOut: 3500 });
        },
    };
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
        paint: (el, id) => U.paint(el, id),
        tile: { ico: '🌹', label: 'Будуар', open: () => U.open() },
        // ⭐ «✎ править» Life → тап по абзацу → «🌹 В Будуар»: абзац образцом к фетишу или жесту (Life 1.2.1+)
        line: { ico: '🌹', label: 'В Будуар', sub: 'этот абзац — образцом к фетишу или жесту', run: (i, line, sent, who) => U.fromLine(i, line, sent, who) },
        sceneHtml: () => '',
    });
    try { if (Array.isArray(B.joins) && !B.joins.includes(join)) B.joins.push(join); } catch { /* */ }
    try {
        api?.shelf?.tracker?.({
            id: 'buduar', ico: '🌹', name: 'Будуар',
            on: () => cfg().on,
            hint: 'Пульт сцены: тап по фетишу — 🔥 в фокус, ещё тап — 🚫 сегодня нет. «Впервые» — для того, чего ещё не было. Фантазии — к месту в следующий ответ.',
            idle: 'Профилей пока нет — открой Будуар.',
            state: () => { try { const m = api?.senses?.mood?.() || {}; return m.intimOn || m.intimLevel ? 'сцена' : ''; } catch { return ''; } },
            html: () => U.pultHtml(true),
        });
    } catch (e) { console.warn('[Будуар] трекер', e); }
    S.load(cfg().file).then(() => { try { api?.updatePrompt?.(); } catch { /* */ } U.paintAll(); });
    return true;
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
            <small>Профили близости: основа, фетиши с силой и контекстом, нежность, химия, фетиш-машина на Гроке. Пульт Life → «Близость» → 🌹, палочка → «Будуар», команда <code>/buduar</code>. Нужен Life 1.2+.</small>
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
            helpString: 'Будуар: профили близости. /buduar pult — пульт сцены; machine — фетиш-машина; tender — нежность; chem — химия.',
            returns: 'ничего',
            unnamedArgumentList: [],
            callback: (_a, v) => {
                const w = String(v || '').trim().toLowerCase();
                const map = { pult: 'pult', пульт: 'pult', machine: 'machine', машина: 'machine', tender: 'tender', нежность: 'tender', chem: 'chem', химия: 'chem', cfg: 'cfg' };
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
    /** Life не шлёт свою строку «Вкусы в постели», когда Будуар уже ведёт вкусы. */
    owns: (what) => {
        if (!cfg().on || !S.isReady()) return false;
        if (what === 'tastes') return Object.values(S.get().profiles).some(p => p.kinks.length || p.base.hard.length);
        return false;
    },
    /** Колпак на оттенок секса Life. */
    capTone: (tone, o = {}) => { try { return C.capTone(tone, { manual: !!o.manual, people: peopleFor(true), scene: U.chat().scene, settings: cfg() }); } catch { return tone; } },
    /** Чипы для Пульта близости Life. */
    pultHtml: () => { try { return U.pultHtml(true); } catch { return ''; } },
    /** Жесты для «💗 Близость» Life. */
    bondHtml: () => { try { return U.bondHtml(); } catch { return ''; } },
    /** Из Шкафа: хэды 18+ → профиль. items: [{ t, kind: 'kink'|'limit'|'after'|'words'|'other', name }] */
    importShkaf: (who, items) => { const p = U.prof(who); const n = C.fromShkaf(p, items); if (n) S.save(); U.renderSoon(); return n; },
    lastRolls: () => last?.rolls || null,
};

jQuery(async () => {
    U.cfg();
    S.setFailHandler((e) => U.toast('warning', `Не записала профили на сервер: ${esc(e?.message || e)}. Копия есть в браузере — попробую ещё раз при следующей правке.`));
    document.addEventListener('click', U.onClick, true);
    document.addEventListener('change', U.onChange);
    document.addEventListener('input', U.onInput);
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
        let pt = 0;
        const paintSoon = () => { clearTimeout(pt); pt = setTimeout(U.paintAll, 120); };
        eventSource.on(E.CHAT_CHANGED, () => { last = null; if (U.isOpen()) U.close(); setEnd(''); paintSoon(); });
        for (const ev of [E.CHARACTER_MESSAGE_RENDERED, E.MESSAGE_UPDATED, E.MESSAGE_SWIPED, E.MORE_MESSAGES_LOADED]) if (ev) eventSource.on(ev, paintSoon);
    } catch (e) { console.warn('[Будуар] события', e); }
});
