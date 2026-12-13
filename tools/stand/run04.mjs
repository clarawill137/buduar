// Стенд 0.4 (её просьба 12.12 «Как пульт близости и будуар, нужно такое же для романтики»): крыло 💗 Романтика —
// основа, карточки (каталог, своё, сбор, машина), моменты по Life, пульт сцены, её мечты, химия с языками любви,
// сторож «никогда» под постом, ⭐ образец из поста, плитка «💌 Романтика» в Пульте Life; лист Life «💗 Пульт романтики»
// (Life 1.5: оттенок, «Сердца в сцене», кубик, чипы-команды и чипы Будуара).
// node tools/stand/run04.mjs [папка снимков]   (клоны рядом: /home/claude/{buduar,shkaf,life}, Chrome, playwright)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const TOOLS = process.env.NODE_TOOLS || '/opt/npm-tools/node_modules';
const { chromium } = require(`${TOOLS}/playwright`);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const SHOTS = process.argv[2] || '/tmp/stand-bd04';
fs.mkdirSync(SHOTS, { recursive: true });

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
}).listen(0);
const PORT = srv.address().port;
const url = `http://127.0.0.1:${PORT}/buduar/tools/stand/stand.html`;

let fails = 0;
const ok = (c, what) => { console.log(`${c ? '✓' : '✗'} ${what}`); if (!c) fails++; };

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = [];
pg.on('pageerror', e => errors.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/net::ERR_|404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
const answers = [];
pg.on('dialog', async (d) => { const a = answers.shift(); if (d.type() === 'prompt') await d.accept(a ?? ''); else await d.accept(); });
// данные 0.3 в браузере: жесты «💗 Нежности» — 0.4 должен переложить их в карточки романтики
await pg.addInitScript(() => {
    if (sessionStorage.getItem('bd-seeded')) return;
    sessionStorage.setItem('bd-seeded', '1');
    localStorage.setItem('buduar_backup_v1', JSON.stringify({ v: 3, profiles: { 'Bucky Barnes': { name: 'Bucky Barnes', key: 'Bucky Barnes', romance: { lang: { touch: 4 }, gestures: [{ id: 'g1', t: 'целует костяшки пальцев', power: 3, chance: 40, where: 'any', ex: [] }, { id: 'g2', t: 'пишет первым, когда далеко', where: 'apart', power: 2, chance: 50, ex: [] }] } } }, fantasies: [], tags: [], modes: [] }));
});
await pg.goto(url);
await pg.waitForFunction('window.__ready === true', null, { timeout: 15000 });
await pg.waitForFunction(() => import('/buduar/store.js').then(S => S.isReady()), null, { timeout: 5000 });
await pg.waitForTimeout(300);

const P = (expr) => pg.evaluate(`(async () => { const S = await import('/buduar/store.js'); const U = await import('/buduar/ui.js'); const C = await import('/buduar/core.js'); const R = await import('/buduar/rcore.js'); const d = S.get(); return (${expr}); })()`);
const shot = (n) => pg.screenshot({ path: `${SHOTS}/${n}.png` });
const change = (sel, v) => pg.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
const tap = async (sel) => { await pg.click(sel); await pg.waitForTimeout(160); };
const prompt = () => pg.evaluate(() => { const m = window.__mods.find(x => x.id === 'buduar'); return { life: m.prompt('normal'), end: window.__prompts.zzz_life_zz_buduar || '' }; });
const body = () => pg.innerText('#bd-app .bd-body');

// ── 0.3 → 0.4: жесты — карточками
const mig = await P("({ v: d.v, cards: d.profiles['Bucky Barnes'].romance.cards.map(c => [c.id, c.name, c.cat, c.when.join(',')]), has: 'gestures' in d.profiles['Bucky Barnes'].romance })");
ok(mig.v === 4 && !mig.has && mig.cards.length === 2 && mig.cards[0][0] === 'g1' && mig.cards[0][2] === 'touch' && mig.cards[1][3] === 'apart', `жесты 0.3 → карточки романтики: ${mig.cards.map(c => `${c[1]} (${c[2]}; ${c[3]})`).join(' · ')}`);

// сцена — дома, вне постели, на чувствах (нежность)
await pg.evaluate(() => { LifeBridge.api.chatMeta().heat = {}; window.__mood = { intimOn: false, intimLevel: 0, tone: '', toneManual: '', bondOn: true, btone: 'tender' }; });

// ── плитки в Пульте Life
await pg.evaluate(() => window.__cc.openCC());
await pg.waitForTimeout(250);
const tiles = await pg.$$eval('.cc-near .cc-tile', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
ok(tiles.some(t => /💌 Романтика/.test(t)) && tiles.some(t => /🌹 Будуар/.test(t)) && tiles.some(t => /💗 Пульт романтики/.test(t)), `«Близость и соседи»: ${tiles.join(' · ')}`);
await shot('40-cc-tiles');
await pg.click('.cc-near [data-v="buduar-rom"]');
await pg.waitForTimeout(700);
ok(await pg.evaluate(() => /Романтика/.test(document.querySelector('#bd-app .bd-top')?.innerText || '')), '💌 открывает Будуар сразу в крыле романтики');

// ── крыло: шапка, вкладки
const tabs = await pg.$$eval('.bd-tab', els => els.map(e => e.innerText.trim()));
ok(JSON.stringify(tabs) === JSON.stringify(['💗 Романтика', '⚖ Химия', '💌 Машина', '🎛 Пульт', '📚', '⚙']), `вкладки романтики: ${tabs.join(' · ')}`);
ok((await pg.$$('.bd-wing button')).length === 2 && await pg.evaluate(() => document.querySelector('#bd-app').classList.contains('rom')), 'переключатель 🔥/💗 и своё оформление');
await pg.evaluate(() => globalThis.Buduar.open('romance', 'Bucky Barnes'));
await pg.waitForTimeout(300);
let t = await body();
ok(/Основа романтики/.test(t) && /Как ухаживает по умолчанию/.test(t) && /Языки любви/.test(t) && /Карточки романтики/.test(t) && /Тайные мечты о двоих/.test(t), 'профиль романтики: основа, языки, карточки, мечты');
ok(/💗 на чувствах/.test(await pg.innerText('.bd-moments')), 'моменты по Life: «💗 на чувствах» (эмоц. близость идёт)');
await shot('41-rom-empty');

// ── основа: пресет, стиль, слова
await tap('[data-bd="r-preset"][data-v="nosyrup"]');
await tap('[data-bd="r-style"][data-v="grumpy"]');
await change('[data-bd-rin="note"]', 'с миром сдержан, с ней — нет; нежность прячет в ворчании');
await change('[data-bd-rin="words.call"]', '«куколка»');
await change('[data-bd-rin="words.never"]', '«детка», «малышка»');
await tap('[data-bd="r-warm"][data-v="4"]');
const base = await P("(() => { const b = d.profiles['Bucky Barnes'].romance.base; return { style: b.style, hard: b.hard.map(h => h.k), call: b.words.call, never: b.words.never, warm: b.warmth.lvl, note: b.note }; })()");
ok(base.style === 'grumpy' && base.hard.join() === 'syrup,babytalk' && base.call === '«куколка»' && base.warm === 4 && /ворчании/.test(base.note), `основа: ${base.style}, никогда — ${base.hard.join(', ')}, зовёт ${base.call}, нежность ${base.warm}`);
await tap('[data-bd="r-hard-add"]');
await pg.waitForSelector('.bd-sheet-host.in');
await tap('[data-bd="r-hard-pick"][data-v="voice"]');
ok(await pg.evaluate(() => document.querySelector('[data-bd="r-hard-pick"][data-v="voice"]').classList.contains('on')), 'лист «никогда»: «Кричать на неё» — отмечено, лист живой');
await shot('42-rom-limits');
await tap('.bd-sheet-host .bd-sheet-h [data-bd="sheet-close"]');

// ── карточки: каталог, своё, лист
await tap('[data-bd="r-cat-open"]');
await pg.waitForSelector('.bd-sheet-host.in');
ok(/Каталог романтики/.test(await pg.innerText('.bd-sheet')) && (await pg.$$('[data-bd="r-cat-add"]')).length >= 55, 'каталог: 55+ карточек по разделам');
await tap('[data-bd="r-cat-add"][data-v="warmhands"]');
await pg.waitForTimeout(200);
t = await pg.innerText('.bd-sheet');
ok(/Греет руки/.test(t) && /Когда — моменты/.test(t) && /Оттенки близости Life/.test(t) && /Ступени — с кем как/.test(t), 'лист карточки: моменты, оттенки, ступени');
const whenOn = await pg.$$eval('[data-bd="r-tog"][data-f="when"].on', els => els.map(e => e.dataset.v));
ok(whenOn.join() === 'day,date', `моменты каталога видны сразу: ${whenOn.join(', ')}`);
await change('[data-bd-r="chance"]', '100');
await tap('[data-bd="r-tog"][data-f="when"][data-v="bond"]');
await tap('[data-bd="r-describe"]');
await pg.waitForTimeout(400);
const wh = await P("d.profiles['Bucky Barnes'].romance.cards.find(c => c.k === 'warmhands')");
ok(wh.chance === 100 && wh.when.includes('bond') && /живую и металлическую/.test(wh.text) && wh.ex.length >= 2, '✨ «как у него» + примеры, шанс 100, «на чувствах»');
await shot('43-rom-card');
await tap('.bd-sheet-host .bd-sheet-h [data-bd="sheet-close"]');
await tap('[data-bd="r-cat-open"]');
await tap('[data-bd="r-cat-add"][data-v="dance"]');
await tap('[data-bd="r-set"][data-f="state"][data-v="fantasy"]');
await tap('.bd-sheet-host .bd-sheet-h [data-bd="sheet-close"]');

// ── ✨ собрать по карточке
await tap('[data-bd="r-collect"]');
await pg.waitForTimeout(600);
const col = await P("(() => { const r = d.profiles['Bucky Barnes'].romance; return { n: r.cards.length, mend: r.base.mend, hard: r.base.hard.map(h => h.k), lang: r.lang.service, wish: r.wishes.length, dance: r.cards.filter(c => c.k === 'dance').length }; })()");
ok(col.mend === 'первым ставит чайник' && col.hard.includes('devalue') && col.lang === 5 && col.wish === 1 && col.dance === 1 && col.n >= 5, `собрано: карточек ${col.n}, мирится — «${col.mend}», никогда + devalue, мечта, без дублей`);
await shot('44-rom-filled');

// ── модель: что уходит (у «Греет руки» сила 5 — при переборе лимита сильные первыми)
await P("(() => { d.profiles['Bucky Barnes'].romance.cards.find(c => c.k === 'warmhands').power = 5; S.save(true); return true; })()");
let pr = await prompt();
ok(/\[Романтика — Bucky с Hedy: ухаживает по умолчанию — ворчит из любви/.test(pr.life) && /зовёт Hedy: «куколка»/.test(pr.life) && /никогда не скажет: «детка», «малышка»/.test(pr.life) && /мирится так|нежность сейчас — /.test(pr.life), 'модели: основа романтики целиком (сцена на чувствах)');
ok(/к месту в этом ответе \(выпало на кубике\): Bucky — Греет руки/.test(pr.life), 'кубик: «Греет руки» (шанс 100, на чувствах)');
ok(/Романтика — границы, нарушать нельзя: Bucky с Hedy НИКОГДА: никаких сахарных монологов/.test(pr.end) && /не повышает на неё голос/.test(pr.end), 'в самый конец промпта — «никогда» романтики');

// ── пульт сцены
await tap('[data-bd="tab"][data-v="rpult"]');
t = await body();
ok(/💗 на чувствах/.test(t) && /Греет руки/.test(t) && /впервые:/.test(t) && /Её мечты на потом/.test(t), 'пульт: моменты, карточки, «впервые», её мечты');
await pg.locator('[data-bd="r-cycle"]', { hasText: 'Целует костяшки' }).click();
await pg.waitForTimeout(150);
await pg.locator('[data-bd="r-first"]', { hasText: 'Зовёт танцевать' }).click();
await pg.waitForTimeout(150);
await change('[data-bd-new="rd-t"]', 'танец под снегом во дворе');
await change('[data-bd-new="rd-w"]', 'двор, снег');
await tap('[data-bd="r-d-add"]');
await pg.locator('[data-bd="r-cue"]', { hasText: 'танец под снегом' }).click();
await pg.waitForTimeout(150);
pr = await prompt();
ok(/целует костяшки/i.test(pr.life), '💗 в фокусе — уходит без броска');
ok(/впервые у Bucky и Hedy: Зовёт танцевать/.test(pr.life), '✨ впервые — «Зовёт танцевать»');
ok(/её заказ, сейчас к месту: пусть случится — танец под снегом во дворе/.test(pr.life), 'её мечта на потом — в этот ответ');
await shot('45-rom-pult');
const pr2 = await prompt();
ok(!/её заказ/.test(pr2.life), 'заказ ушёл одним ответом');

// ── химия
await P("(() => { const h = U.prof('Hedy Barlow'); h.romance.lang = { words: 5, time: 4, gifts: 1, service: 2, touch: 4 }; R.rAddFromCatalog(h, 'warmhands'); R.rAddFromCatalog(h, 'dance', { state: 'maybe' }); S.save(true); return true; })()");
await tap('[data-bd="tab"][data-v="rchem"]');
t = await body();
ok(/Языки любви/.test(t) && /Слова: Bucky 2 — Hedy 5/.test(t) && /Забота делом: Bucky 5 — Hedy 2/.test(t) && /Совпадают/.test(t) && /Греет руки/.test(t), 'химия: языки любви — где «мимо», карточки наложением');
await shot('46-rom-chem');

// ── машина романтики
await tap('[data-bd="tab"][data-v="rmachine"]');
await tap('[data-bd="r-m-roll"]');
await pg.waitForTimeout(500);
t = await body();
ok(/Письмо в кармане/.test(t) && /Танец под радио/.test(t) && /d20/.test(t), 'машина: карточки с кубиком d20');
await tap('[data-bd="r-m-take"][data-n="0"][data-v="yes"]');
ok(await P("d.profiles['Bucky Barnes'].romance.cards.some(c => c.name === 'Письмо в кармане' && c.src === 'gen')"), '«💗 его» — в профиль');
await shot('47-rom-machine');

// ── ⚙
await tap('[data-bd="tab"][data-v="cfg"]');
t = await body();
ok(/💗 Романтика/.test(t) && /Между делом/.test(t) && /Сторож «никогда» романтики/.test(t) && /Кто пишет романтику/.test(t), '⚙: свой раздел романтики');

// ── переключатель крыльев
await tap('[data-bd="wing"][data-v="passion"]');
ok(/Будуар/.test(await pg.innerText('.bd-top')) && (await pg.$$eval('.bd-tab', els => els.map(e => e.innerText.trim()))).includes('🔥 Страсть'), '🔥 — обратно в страсть');
await tap('[data-bd="wing"][data-v="romance"]');
ok((await pg.$$eval('.bd-tab', els => els.map(e => e.innerText.trim()))).includes('💗 Романтика'), '💗 — снова романтика (⚙ осталась ⚙)');

// ── ⭐ образец из поста — к романтике
await pg.evaluate(() => globalThis.Buduar.fromLine(1, 'Он взял её ладони в свои и долго грел, ворча себе под нос.', '', 'Bucky Barnes'));
await pg.waitForSelector('.bd-sheet-host.in');
t = await pg.innerText('.bd-sheet');
ok(t.indexOf('К романтике') >= 0 && t.indexOf('К романтике') < t.indexOf('К фетишу'), '⭐ в крыле романтики — «К романтике» первым');
await pg.locator('[data-bd="ln-g"]', { hasText: 'Греет руки' }).click();
await pg.waitForTimeout(200);
ok(await P("d.profiles['Bucky Barnes'].romance.cards.find(c => c.k === 'warmhands').ex[0].startsWith('Он взял её ладони')"), '⭐ абзац — образцом к «Греет руки»');

// ── сторож под постом
await pg.evaluate(() => globalThis.Buduar.open('romance', 'Bucky Barnes'));
await P('(U.close(), true)');
await pg.waitForTimeout(300);
await pg.evaluate(() => {
    const c = SillyTavern.getContext();
    c.chat[1].mes = '— Иди сюда, зайка, — сказал он, а потом рявкнул на неё за то, что полезла под пули.';
    document.querySelector('.mes[mesid="1"] .mes_text').textContent = c.chat[1].mes;
    window.__mood = { intimOn: false, bondOn: false };
    window.__mods.find(x => x.id === 'buduar').afterPost(1, { bd: {} }, c.chat[1]);
});
await pg.waitForTimeout(400);
const g = await pg.evaluate(() => { const el = document.querySelector('.mes[mesid="1"] .bd-guard'); return el ? { rom: el.classList.contains('rom'), t: el.innerText } : null; });
ok(g?.rom && /никогда:/.test(g.t) && /Сюсюканье/.test(g.t) && /Кричать на неё/.test(g.t), `под постом: ${g?.t?.replace(/\s+/g, ' ')}`);
await pg.click('.mes[mesid="1"] .bd-guard-chip');
await pg.waitForTimeout(200);
await pg.click('.mes[mesid="1"] [data-bd="gd-fix"]');
await pg.waitForTimeout(300);
const fx = await pg.evaluate(() => window.__fixed);
ok(fx && /так .*не поступает|нарушено «никогда» в том, как Bucky с ней обращается/.test(fx.task), '«Переписать без этого» — своим текстом для романтики');
await pg.screenshot({ path: `${SHOTS}/48-guard.png`, clip: { x: 0, y: 0, width: 390, height: 360 } });

// ── лист Life «💗 Пульт романтики» (Life 1.5): оттенок, сердца, кубик, чипы-команды и чипы Будуара
const sheet = await pg.evaluate(async () => {
    const meta = LifeBridge.api.chatMeta();
    const c = SillyTavern.getContext();
    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const api = {
        settings: () => ({ enabled: true }), saveSettings() {}, saveMeta() {}, updatePrompt() {}, render() {}, hasChat: () => true,
        chatMeta: () => meta, chatArr: () => c.chat, chronOf: () => null, chapters: () => [{ start: 0 }], lastAiIndex: () => 1,
        ctx: () => ({ name1: 'Hedy Barlow' }), canonName: (n) => String(n || '').trim(), sameName: (a, b2) => String(a || '').toLowerCase().split(' ')[0] === String(b2 || '').toLowerCase().split(' ')[0],
        shortName: (n) => String(n || '').split(' ')[0], plainText: (t) => String(t ?? ''), esc, icon: (n) => `<i class="lf-i">${n === 'zap' ? '⚡' : n === 'x' ? '✕' : n === 'heart' ? '❤' : '·'}</i>`,
        ava: (n) => `<span class="lf-ava xs">${esc(String(n)[0])}</span>`, sec: (tt, s) => `<div class="lf-sec"><b>${tt}</b>${s ? `<small>${s}</small>` : ''}</div>`, toast() {},
    };
    window.__mood = { bondOn: true, btone: 'tender' };
    const Q = await import('/life/cue.js');
    Q.initCue(api);
    const M = await import('/life/mood.js');
    M.initMood(api);
    meta.mood = { set: '', setAt: -1, intim: 'auto', bond: 'on', btone: 'tender', btoneAt: 0, tone: '', toneAt: -1 };
    api.moodNow = () => M.moodNow();
    Object.assign(api, { cueChip: Q.cueChip, cueOwnHtml: Q.cueOwnHtml, cueStripHtml: Q.cueStripHtml, cueClear: Q.cueClear });
    const R = await import('/life/romance.js');
    R.initRomance(api);
    R.romanceAfterPost(1, { heart: { date: false, beat: 'тихо, у окна', unsaid: 'он хочет сказать «останься»', dist: 'плечом к плечу', who: [{ name: 'Bucky Barnes', open: 48, shows: 'держит её пальцы и не отпускает', inside: 'боится, что это последний спокойный вечер', wants: 'сказать «останься»' }, { name: 'Hedy Barlow', open: 62, shows: 'улыбается краем губ' }] } });
    R.romanceClick('rmc-roll', { dataset: {} });
    Q.cueSet({ key: 'lead', text: 'кто делает шаг — шаг делает он — сам, не дожидаясь', src: 'Романтика' });
    const html = `${M.bondOnlyHtml()}${R.heartsSceneHtml()}${R.romDiceSceneHtml()}${R.romancePultHtml()}`;
    // как Life открывает лист трекера (index.js openSheet + panel.js openTracker): #lf-dialog.on → #lf-app → .lf-sheet-host
    const dlg = document.createElement('div');
    dlg.id = 'lf-dialog';
    dlg.className = 'on';
    dlg.setAttribute('open', '');
    dlg.style.cssText = 'position:fixed;inset:0;z-index:99999';
    dlg.innerHTML = `<div id="lf-app"><div class="lf-sheet-host on in"><div class="lf-sheet-back"></div><div class="lf-sheet" role="dialog"><div class="lf-sheet-grab"></div><div class="lf-sheet-head"><div class="lf-sheet-title">💗 Романтика</div></div><div class="lf-sheet-body"><div class="lf-hint">Сцена на чувствах, а не на сексе…</div><div class="lf-trk-body" data-trk="bond">${html}</div></div></div></div></div>`;
    document.body.append(dlg);
    return { html, prompt: R.romancePrompt('normal'), cue: Q.cuePrompt('normal') };
});
ok(/Близость: Включена/.test(sheet.html) && /Сердца в сцене/.test(sheet.html) && /Кубик романтики/.test(sheet.html) && /Пульт романтики/.test(sheet.html), 'лист Life: оттенок, «Сердца в сцене», кубик, пульт');
ok(/Будуар — их романтика на эту сцену/.test(sheet.html) && /bd-pult rom compact/.test(sheet.html) && /целует костяшки/i.test(sheet.html), 'в листе — чипы Будуара (его карточки)');
ok(/Сердца в сцене: на ноте — тихо, у окна/.test(sheet.prompt) && /Bucky — раскрылся на 48\/100/.test(sheet.prompt), 'модели — «Сердца в сцене»');
ok(/держать, пока не сниму: Романтика — кто делает шаг — шаг делает он/.test(sheet.cue), 'чип «кто делает шаг» — в промпт');
await pg.waitForTimeout(300);
await shot('49-life-sheet');
await pg.evaluate(() => { const el = document.querySelector('#lf-app .lf-sheet-body'); if (el) el.scrollTop = el.scrollHeight * 0.55; });
await pg.waitForTimeout(150);
await shot('50-life-sheet-pult');
await pg.evaluate(() => { const el = document.querySelector('#lf-app .lf-sheet-body'); if (el) el.scrollTop = el.scrollHeight; });
await pg.waitForTimeout(150);
await shot('51-life-sheet-buduar');

ok(!errors.length, `консоль чистая${errors.length ? `: ${errors.slice(0, 4).join(' | ')}` : ''}`);
await b.close();
srv.close();
console.log(fails ? `\n✗ упало: ${fails}` : '\n✓ всё');
process.exit(fails ? 1 : 0);
