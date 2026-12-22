// ✦ Будуар — модели. 18+ тексты (машина, «как у него», примеры, сбор профиля) — через профиль подключения с Гроком;
// без профиля — умной моделью Life. Ответ — JSON с одним переспросом, если оборвался или пришёл не JSON.

import { extractJson } from './kit.js';

const ctx = () => SillyTavern.getContext();
const chatNow = () => { try { return String(ctx().getCurrentChatId?.() || ''); } catch { return ''; } };
export const profiles = () => ctx().extensionSettings?.connectionManager?.profiles || [];
const findProfile = (name) => (name ? profiles().find(x => x.name === name) || profiles().find(x => x.id === name) : null);

async function send(prof, messages, tokens, override, waitSec, label) {
    const c = ctx();
    if (!c.ConnectionManagerRequestService?.sendRequest) throw new Error('в таверне нет Connection Manager');
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    let timer = null;
    try {
        const r = await Promise.race([
            c.ConnectionManagerRequestService.sendRequest(prof.id, messages, tokens, ac ? { signal: ac.signal } : {}, override),
            new Promise((_, rej) => { timer = setTimeout(() => { try { ac?.abort(); } catch { /* */ } rej(new Error(`${label} не ответил вовремя`)); }, waitSec * 1000); }),
        ]);
        return String(typeof r === 'string' ? r : (r?.content ?? ''));
    } finally { clearTimeout(timer); }
}

/** Есть ли профиль Грока. */
export const has18 = (cfg) => !!findProfile(cfg.model18);

export async function ask18(messages, tokens, cfg) {
    const p = findProfile(cfg.model18);
    if (!p) throw new Error('Выбери профиль Грока: Будуар → ⚙ → «Модель 18+»');
    const override = cfg.model18Name ? { model: String(cfg.model18Name).trim() } : {};
    const was = chatNow();
    const out = await send(p, messages, tokens, override, 240, 'Грок');
    // пока Грок думал, открыли другой чат — чужое туда не пишем (у запросов через Life такая проверка своя, 1.9)
    if (was && chatNow() !== was) throw Object.assign(new Error('Пока модель думала, открылся другой чат — сюда не записала. Вернись и нажми ещё раз'), { stale: true });
    return out;
}

function withRetryNote(messages, why) {
    const last = messages[messages.length - 1];
    const note = `\n\n[Прошлый ответ ${why}. Ответь заново: строго один JSON по схеме, компактно, без пояснений и без markdown.]`;
    const content = Array.isArray(last.content) ? [...last.content, { type: 'text', text: note }] : `${last.content}${note}`;
    return [...messages.slice(0, -1), { ...last, content }];
}

/** JSON у Грока: один переспрос с запасом токенов. */
export async function askJson18(messages, tokens, cfg, { what = 'ответ', check = null } = {}) {
    const ok = (j) => !!j && (!check || !!check(j));
    let out = await ask18(messages, tokens, cfg);
    let j = extractJson(out);
    if (ok(j)) return j;
    const why = !out.trim() ? 'пустой' : j ? 'без нужных полей' : 'не разобрался как JSON';
    console.warn(`[Будуар] ${what}: ${why} — переспрашиваю`);
    out = await ask18(withRetryNote(messages, why), Math.min(Math.round(tokens * 1.6), 16000), cfg);
    j = extractJson(out);
    if (ok(j)) return j;
    throw new Error(`${what}: ${out.trim() ? `ответ не JSON («${out.slice(0, 80).replace(/\s+/g, ' ')}…»)` : 'пустой ответ — похоже, фильтр модели'}`);
}

/**
 * Умно: by — '18' (Грок, если профиль выбран) или 'deep' (умная модель Life). Без Грока — Life.
 * A — api Life (askDeepJson / askJson).
 */
export async function askSmart(A, messages, tokens, cfg, o, by = '18') {
    if (by === '18' && has18(cfg)) return askJson18(messages, tokens, cfg, o);
    if (A?.askDeepJson) return A.askDeepJson(messages, tokens, { what: `Будуар: ${o.what}`, check: o.check });
    if (A?.askJson) return A.askJson(messages, tokens, { what: `Будуар: ${o.what}`, check: o.check });
    throw new Error('Нужен Life или профиль Грока (Будуар → ⚙)');
}

/** Что известно о человеке: карточка, ядро, лор (с упором на близость). */
export async function aboutOf(A, who, { intim = true, max = 7000 } = {}) {
    const out = [];
    try { const t = A?.lore?.card?.(who, 3500); if (t) out.push(`Карточка:\n${t}`); } catch { /* */ }
    try { const t = A?.lore?.core?.(who); if (t) out.push(`Ядро характера:\n${String(t).slice(0, 1400)}`); } catch { /* */ }
    try {
        const re = intim ? /секс|постел|интим|близост|желан|ласк|тело|триггер|травм|страх|любов|nsfw|sex|kink|bed|intim/i : null;
        const t = await A?.lore?.about?.(who, { re, max: Math.max(1500, max - out.join('').length) });
        if (t) out.push(`Лорбуки:\n${t}`);
    } catch { /* */ }
    return out.join('\n\n').slice(0, max + 2000);
}
