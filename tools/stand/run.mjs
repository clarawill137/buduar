// Стенд: Будуар + Шкаф + основной Пульт Life 1.2 в Chrome на экране айфона (390×844). Модели и таверна подменены.
// node tools/stand/run.mjs [папка снимков]   (нужны клоны рядом: /home/claude/{buduar,shkaf,life}, Chrome, playwright)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const TOOLS = process.env.NODE_TOOLS || '/opt/npm-tools/node_modules';
const { chromium } = require(`${TOOLS}/playwright`);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const SHOTS = process.argv[2] || '/tmp/stand-bd';
fs.mkdirSync(SHOTS, { recursive: true });

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
}).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/buduar/tools/stand/stand.html`;

let fails = 0;
const ok = (c, what) => { console.log(`${c ? '✓' : '✗'} ${what}`); if (!c) fails++; };

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
// «скрин хэдов» для Шкафа — рисуем как пост в Тамблере
const mk = await b.newPage({ viewport: { width: 420, height: 640 } });
const TUMBLR = `<body style="margin:0;background:#fff;font:17px -apple-system,sans-serif;color:#222"><div style="padding:18px"><b>bucky-barnes-headcanons</b> <span style="color:#999">· Follow</span><h3>Bucky in winter 🥶</h3><p>• he always warms your hands with his flesh hand when it snows</p><p>• flinches at ice clinking in a glass</p><p>• hates coffee</p><p>• in bed he loves when you take the lead 👀</p><p style="color:#999">#bucky barnes #bucky x reader #headcanons · 2,341 notes</p></div></body>`;
await mk.setContent(TUMBLR);
const SCR = path.join(SHOTS, 'tumblr.png');
await mk.screenshot({ path: SCR });
await mk.close();
// тот же пост — настоящим скрином айфона: 1179×2556, PNG
const big = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 });
await big.setContent(TUMBLR);
const BIG = path.join(SHOTS, 'tumblr-iphone.png');
await big.screenshot({ path: BIG });
await big.close();

const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = [];
pg.on('pageerror', e => errors.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/net::ERR_|404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
await pg.goto(url);
await pg.waitForFunction('window.__ready === true', null, { timeout: 15000 });
ok(await pg.evaluate(() => ['buduar', 'shkaf'].every(id => window.__mods.some(m => m.id === id))), 'оба подключились к мосту Life');
ok(await pg.evaluate(() => window.__trackers.some(t => t.id === 'buduar')), 'трекер «🌹 Будуар» в Сцене');

// ── Пульт Life: «Близость и соседи»
await pg.evaluate(() => window.__cc.openCC());
await pg.waitForTimeout(400);
const tiles = await pg.$$eval('.cc-near .cc-tile', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
// 0.4 / Life 1.5: «💗 Эмоциональная» стала «Пульт романтики», у Будуара вторая плитка — «💌 Романтика»
ok(tiles.length === 5 && /Пульт близости/.test(tiles[0]) && /Пульт романтики/.test(tiles[1]) && /Будуар/.test(tiles[2]) && /Романтика/.test(tiles[3]) && /Шкаф/.test(tiles[4]), `плитки: ${tiles.join(' | ')}`);
await pg.screenshot({ path: `${SHOTS}/01-pult-life.png` });
await pg.click('.cc-near [data-v="heat"]');
await pg.waitForTimeout(450);
ok(await pg.evaluate(() => window.__ccOpened === 'heat'), '🔥 открывает лист «Близость»');
await pg.evaluate(() => window.__cc.openCC());
await pg.waitForTimeout(350);
await pg.click('.cc-near [data-v="buduar"]');
await pg.waitForTimeout(900);
ok(await pg.evaluate(() => document.getElementById('bd-dialog')?.open === true), '🌹 открывает Будуар');

// ── Будуар: Страсть — пресет, собрать по карточке
await pg.click('[data-bd="preset"][data-v="gentle"]');
await pg.waitForTimeout(150);
await pg.click('[data-bd="collect"]');
await pg.waitForFunction(() => document.querySelectorAll('.bd-k').length >= 3, null, { timeout: 5000 });
const passion = await pg.innerText('.bd-body');
ok(/Удушье, рука на горле/.test(passion) && /Связывать руки/.test(passion) && /Похвала/.test(passion), 'основа «Бережно» + собранное по карточке');
ok(/16-я неделя/.test(passion) === false, 'тело сегодня — у Баки без срока');
ok(/не задевать: Фиксация рук/.test(passion), 'триггеры → границы видны');
await pg.screenshot({ path: `${SHOTS}/02-bd-passion.png` });
await pg.setViewportSize({ width: 390, height: 2600 });
await pg.screenshot({ path: `${SHOTS}/02b-bd-passion-tall.png` });
await pg.setViewportSize({ width: 390, height: 844 });
// фетиш → лист, ✨ как у него
await pg.click('.bd-k >> nth=0');
await pg.waitForSelector('.bd-sheet-host.in');
await pg.click('[data-bd="k-describe"]');
await pg.waitForFunction(() => /Умница/.test(document.querySelector('.bd-sheet-b')?.innerText || '') && /куколка/.test(document.querySelector('.bd-sheet-b [data-bd-k="text"]')?.value || ''), null, { timeout: 5000 });
ok(true, '✨ «как у него» — текст и примеры от Грока');
await pg.screenshot({ path: `${SHOTS}/03-bd-kink-sheet.png` });
await pg.click('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');
await pg.waitForTimeout(300);
// машина
await pg.click('[data-bd="tab"][data-v="machine"]');
await pg.click('[data-bd="m-roll"]');
await pg.waitForTimeout(200);
ok(await pg.evaluate(() => window.__toasts.some(t => /крутится на Гроке/.test(t[1]))), 'без профиля Грока машина честно говорит, где выбрать');
await pg.evaluate(() => { SillyTavern.getContext().extensionSettings.buduar.model18 = 'Grok'; });
await pg.click('[data-bd="tab"][data-v="machine"]');
await pg.click('[data-bd="m-roll"]');
await pg.waitForFunction(() => document.querySelectorAll('.bd-mc').length === 3, null, { timeout: 5000 });
const d20 = await pg.$$eval('.bd-d20', e => e.length);
ok(d20 === 3, `машина: 3 карточки с d20 (${d20})`);
await pg.click('.bd-mc >> nth=0 >> [data-bd="m-take"][data-v="yes"]');
await pg.waitForTimeout(150);
await pg.screenshot({ path: `${SHOTS}/04-bd-machine.png` });
// романтика (0.4 — своё крыло 💗 вместо вкладки «Нежность»), химия
await pg.click('[data-bd="wing"][data-v="romance"]');   // со вкладки «Машина» — в «💌 Машину» (та же вкладка другого крыла)
ok(await pg.evaluate(() => document.querySelector('.bd-tab.on')?.dataset.v === 'rmachine'), 'переключатель крыла держит вкладку: 🎰 → 💌');
await pg.click('[data-bd="tab"][data-v="romance"]');
await pg.click('[data-bd="r-collect"]');
await pg.waitForFunction(() => /Чинит её очки/.test(document.querySelector('.bd-body')?.innerText || ''), null, { timeout: 5000 });
await pg.screenshot({ path: `${SHOTS}/05-bd-tender.png` });
await pg.click('[data-bd="wing"][data-v="passion"]');
await pg.click('[data-bd="tab"][data-v="chem"]');
await pg.waitForTimeout(150);
await pg.screenshot({ path: `${SHOTS}/06-bd-chem.png` });
// пульт: фокус на «Похвала»
await pg.click('[data-bd="tab"][data-v="pult"]');
await pg.waitForTimeout(150);
const praise = pg.locator('.bd-pc button[data-bd="p-cycle"]', { hasText: 'Похвала' }).first();
await praise.click();
await pg.waitForTimeout(150);
ok(await pg.evaluate(() => !!document.querySelector('.bd-pc.focus')), 'пульт: 🔥 в фокус');
await pg.screenshot({ path: `${SHOTS}/07-bd-pult.png` });
// ⚙ — Грок
await pg.click('[data-bd="tab"][data-v="cfg"]');
await pg.selectOption('[data-bd-cfg="model18"]', 'Grok');
await pg.screenshot({ path: `${SHOTS}/08-bd-cfg.png` });

// ── заметка модели и границы в конец промпта
const out = await pg.evaluate(() => { const m = window.__mods.find(x => x.id === 'buduar'); const life = m.prompt('normal'); return { life, end: window.__prompts.zzz_life_zz_buduar || '' }; });
ok(/Будуар — Bucky: в постели по умолчанию — медленно и бережно/.test(out.life), 'заметка: основа');
ok(/Похвала/.test(out.life) && /выпало на кубике/.test(out.life), 'заметка: фокус пульта — без броска');
ok(/НИКОГДА: никакого удушья/.test(out.end) && /не задевать триггер — Фиксация рук/.test(out.end), 'границы — отдельным ключом в конец');
const cap = await pg.evaluate(() => globalThis.Buduar.capTone('rough', { manual: false }));
ok(cap === 'tender', `колпак: жёстко → ${cap}`);

// ── сторож под постом
await pg.click('[data-bd="close"]');
await pg.waitForTimeout(300);
await pg.evaluate(() => { const m = window.__mods.find(x => x.id === 'buduar'); const p = Object.values(JSON.parse(localStorage.getItem('buduar_backup_v1') || '{"profiles":{}}').profiles || {}); m.afterPost(1, { bd: { broke: [], seen: [], voiced: [] } }, SillyTavern.getContext().chat[1]); });
await pg.waitForTimeout(300);
ok(await pg.evaluate(() => !!document.querySelector('.mes[mesid="1"] .bd-guard')), 'сторож: регекс поймал руку на горле — чип под постом');
await pg.click('.bd-guard-chip');
await pg.waitForTimeout(150);
{
    // пост со сторожем — отдельной страницей (у стенда нет вёрстки чата таверны)
    const html = await pg.$eval('.mes[mesid="1"] .mes_block', e => e.outerHTML);
    const g = await b.newPage({ viewport: { width: 390, height: 420 }, deviceScaleFactor: 2 });
    await g.setContent(`<html><head><link rel="stylesheet" href="http://127.0.0.1:${srv.address().port}/buduar/style.css"><style>body{margin:0;padding:14px;background:#17121a;color:#ede4df;font:15px -apple-system,sans-serif;line-height:1.5}</style></head><body><b>Bucky Barnes</b>${html}</body></html>`);
    await g.waitForTimeout(150);
    await g.screenshot({ path: `${SHOTS}/09-guard.png` });
    await g.close();
}
await pg.click('[data-bd="gd-fix"]');
await pg.waitForTimeout(300);
ok(await pg.evaluate(() => /граница «Удушье/.test(window.__fixed?.task || '')), 'переписать без этого — через Life fix.quote');
ok(await pg.evaluate(() => !document.querySelector('.mes[mesid="1"] .bd-guard')), 'переписано — чип ушёл');

// ── ⭐ образец из поста: «✎ править» Life → тап по абзацу → «🌹 В Будуар»
const ln = await pg.evaluate(() => { const m = window.__mods.find(x => x.id === 'buduar'); return { label: m.line?.label, run: typeof m.line?.run }; });
ok(ln.label === 'В Будуар' && ln.run === 'function', 'мост: кнопка «🌹 В Будуар» у абзаца в «✎ править» Life');
const PARA = 'Он выдыхает ей в висок, хрипло и тихо: «Вот так, куколка. Умница». Ладонь лежит у неё на спине, не держит — греет.';
await pg.evaluate((t) => window.__mods.find(x => x.id === 'buduar').line.run(1, t, 'Ладонь лежит у неё на спине, не держит — греет.', 'Bucky Barnes'), PARA);
await pg.waitForSelector('.bd-sheet-host.in');
await pg.waitForTimeout(250);
const lnText = await pg.innerText('.bd-sheet');
const nearName = await pg.evaluate(() => document.querySelector('.bd-ln.near span')?.textContent || '');
ok(/Образец из поста/.test(lnText) && /К романтике/.test(lnText) && /Похвала/.test(nearName), `лист образца: похожий — ⭐ сверху (${nearName}); жесты — «К романтике» (0.4)`);
ok(await pg.evaluate((t) => document.querySelector('[data-bd-new="line-t"]')?.value === t, PARA), 'в поле — весь абзац, можно подрезать');
await pg.screenshot({ path: `${SHOTS}/09b-bd-line.png` });
await pg.click('[data-bd="ln-only"]');
await pg.waitForTimeout(150);
ok(await pg.evaluate(() => document.querySelector('[data-bd-new="line-t"]')?.value === 'Ладонь лежит у неё на спине, не держит — греет.'), '«только фраза под пальцем»');
await pg.click('[data-bd="ln-only"]');
await pg.waitForTimeout(150);
await pg.click('.bd-ln.near >> nth=0');
await pg.waitForTimeout(1100);
const exs = await pg.evaluate(() => Object.values(JSON.parse(localStorage.getItem('buduar_backup_v1') || '{}').profiles || {}).flatMap(p => p.kinks.filter(k => k.ex.some(e => /Ладонь лежит у неё на спине/.test(e))).map(k => `${k.name}:${k.ex.length}`)));
ok(exs.length === 1 && /^Похвала/.test(exs[0]), `образец лёг к фетишу: ${exs.join(', ')}`);
ok(await pg.evaluate(() => document.getElementById('bd-dialog')?.open !== true), 'открыли из поста — после выбора снова чат');
const lifeEx = await pg.evaluate(() => { const life = window.__mods.find(x => x.id === 'buduar').prompt('normal'); const ex = Object.values(JSON.parse(localStorage.getItem('buduar_backup_v1') || '{}').profiles || {}).flatMap(p => p.kinks.filter(k => k.name === 'Похвала').flatMap(k => k.ex)); return { life, ex }; });
const said = lifeEx.ex.find(e => lifeEx.life.includes(`Как звучит: «${e.replace(/^[«"“„']+|[»"”']+$/g, '').slice(0, 30)}`));
ok(lifeEx.ex.length === 3 && !!said, `образцы фетиша — в заметке модели по кубику (сейчас: «${(said || '').slice(0, 40)}…»)`);
// новый фетиш прямо из абзаца
await pg.evaluate(() => window.__mods.find(x => x.id === 'buduar').line.run(1, 'Он прижимается губами к её виску и шепчет что-то по-бруклински, совсем тихо.', '', 'Bucky Barnes'));
await pg.waitForSelector('.bd-sheet-host.in');
await pg.fill('[data-bd-new="line-name"]', 'Шёпот у виска');
await pg.click('[data-bd="ln-new"]');
await pg.waitForTimeout(300);
const ks = await pg.innerText('.bd-sheet');
ok(/Шёпот у виска/.test(ks) && /по-бруклински/.test(ks), 'новый фетиш из абзаца — сразу в редактор, образец на месте');
await pg.click('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');
await pg.waitForTimeout(250);
await pg.click('[data-bd="close"]');
await pg.waitForTimeout(300);

// ── Шкаф: принести скрин
await pg.evaluate(() => globalThis.Shkaf.open());
await pg.waitForTimeout(500);
await pg.screenshot({ path: `${SHOTS}/10-sk-empty.png` });
await pg.click('[data-sk="import"]');
await pg.waitForSelector('.sk-sheet-host.in');
await pg.setInputFiles('[data-sk-file]', [SCR, BIG]);
await pg.waitForFunction(() => /готово/.test(document.querySelector('.sk-prev-n')?.textContent || ''), null, { timeout: 8000 });
const prevs = await pg.$$eval('.sk-prev-imgs img', els => els.map(e => [e.naturalWidth, e.naturalHeight, e.src.slice(0, 5)]));
ok(prevs.length === 2 && prevs.every(([w, h, u]) => w <= 360 && h <= 480 && u === 'blob:'), `превью маленькие, не сами скрины: ${JSON.stringify(prevs)}`);
await pg.waitForTimeout(200);
await pg.screenshot({ path: `${SHOTS}/11-sk-import.png` });
await pg.evaluate(() => { window.__fileLog = []; });
await pg.click('[data-sk="imp-go"]');
await pg.waitForFunction(() => (window.__fileLog || []).some(f => f.name === 'shkaf.json' && (JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.body), c => c.charCodeAt(0)))).sets || []).filter(x => x.pending && x.src.type === 'img').length === 2), null, { timeout: 8000 });
ok(true, 'обе подборки легли на сервер сразу, ещё до разбора (упадёт вкладка — не пропадут)');
await pg.waitForFunction(() => document.querySelectorAll('.sk-card:not(.pend)').length >= 1 && !document.querySelector('.sk-card.pend'), null, { timeout: 15000 });
await pg.waitForTimeout(1100);
const sk = await pg.evaluate(() => JSON.parse(localStorage.getItem('shkaf_backup_v1') || '{}'));
const items = sk.items || [];
ok(sk.sets?.length === 2, `два скрина — две подборки (${sk.sets?.length})`);
ok(items.length === 4, `хэды не задублировались между подборками: ${items.length}`);
ok(items.some(i => i.conflict) && !items.find(i => i.conflict).worn, 'спор с каноном — не надет');
ok(items.filter(i => i.worn).length === 2, 'без споров — сразу надето (18+ ушло в Будуар)');
ok(items.some(i => /\{\{user\}\}/.test(i.t)), '«you» → {{user}}');
const pics = await pg.evaluate(async () => {
    const d = JSON.parse(localStorage.getItem('shkaf_backup_v1') || '{}');
    const dim = (u) => new Promise(r => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.onerror = () => r([0, 0]); i.src = u; });
    const out = [];
    for (const s of d.sets.filter(x => x.src.type === 'img')) out.push({ full: await dim(s.img), thumb: await dim(s.thumb), mime: s.img.slice(5, 15) });
    return out;
});
ok(pics.length === 2 && pics.every(p => p.full[0] && p.full[0] <= 1400 && p.full[1] <= 4800 && p.thumb[0] <= 360 && p.thumb[1] <= 480 && p.mime === 'image/jpeg'), `в шкаф — JPEG ≤1400, превью ≤360: ${JSON.stringify(pics)}`);
ok(pics.some(p => p.full[0] === 1179 && p.full[1] === 2556), 'скрин айфона не ужат — текст читается как есть');
const covers = await pg.$$eval('.sk-grid .sk-cover img', els => els.map(e => e.naturalWidth));
ok(covers.length >= 2 && covers.every(w => w && w <= 360) && !(await pg.$('.sk-cover i')), `обложки в сетке — превью, без размытого слоя: ${covers.join(', ')}`);
await pg.screenshot({ path: `${SHOTS}/12-sk-sets.png` });
await pg.click('.sk-card:not(.pend) .sk-card-img >> nth=0');
await pg.waitForSelector('.sk-sheet-host.in');
await pg.waitForTimeout(250);
await pg.screenshot({ path: `${SHOTS}/13-sk-set-sheet.png` });
await pg.click('.sk-sheet-host [data-sk="sheet-close"] >> nth=1');
await pg.waitForTimeout(250);
await pg.click('[data-sk="view"][data-v="conf"]');
await pg.waitForTimeout(150);
await pg.click('.sk-item-b >> nth=0');
await pg.waitForSelector('.sk-sheet-host.in');
await pg.waitForTimeout(200);
await pg.screenshot({ path: `${SHOTS}/14-sk-conflict.png` });
await pg.click('[data-sk="conf-fix"]');
await pg.waitForTimeout(1100);
const fixed = await pg.evaluate(() => JSON.parse(localStorage.getItem('shkaf_backup_v1') || '{}').items.find(i => /варит его/.test(i.t)));
ok(!!fixed && fixed.worn && !fixed.conflict, 'взять подогнанное — надето');
await pg.click('.sk-sheet-host [data-sk="sheet-close"] >> nth=1');
await pg.click('[data-sk="view"][data-v="all"]');
await pg.waitForTimeout(200);
await pg.screenshot({ path: `${SHOTS}/15-sk-all.png` });
const bdKinks = await pg.evaluate(() => Object.values(JSON.parse(localStorage.getItem('buduar_backup_v1') || '{}').profiles || {}).flatMap(p => p.kinks.filter(k => k.src === 'shkaf').map(k => k.name)));
ok(bdKinks.includes('ведёт она'), `18+ хэд — в Будуаре: ${bdKinks.join(', ')}`);
// правила в заметку
const rules = await pg.evaluate(() => window.__mods.find(x => x.id === 'shkaf').prompt('normal'));
ok(/ЖЁСТКИЕ ПРАВИЛА ПЕРСОНАЖА — Bucky/.test(rules) && /греет руки Hedy/.test(rules) && /лицом к двери/.test(rules) && !/ведёт/.test(rules), 'правила: надетое целиком, {{user}} → Hedy, холодильник тоже, 18+ — у Будуара');
ok(await pg.evaluate(() => /греет руки/.test(globalThis.Shkaf.rulesFor('Bucky Barnes'))), 'OOC-радару — надетое');
await pg.click('[data-sk="view"][data-v="fridge"]').catch(() => {});
// скрин, на котором вкладка уже трижды падала, больше не разбирается сам — ждёт «Повторить»
const loop = await pg.evaluate(async () => {
    const S = await import('/shkaf/store.js'); const C = await import('/shkaf/core.js'); const U = await import('/shkaf/ui.js');
    const calls = window.__asked?.length || 0;
    const s = C.fixSet({ pending: true, tries: 3, src: { type: 'img', img: '/nope.jpg' } });
    S.get().sets.push(s);
    await U.runQueue();
    const t = S.get().sets.find(x => x.id === s.id);
    S.get().sets = S.get().sets.filter(x => x.id !== s.id); S.save(true);
    return { err: t.err, pending: t.pending, asked: (window.__asked?.length || 0) - calls };
});
ok(!loop.pending && /перезагружалась/.test(loop.err) && loop.asked === 0, `скрин, ронявший вкладку, не крутится по кругу: ${loop.err}`);

ok(!errors.length, `консоль чистая${errors.length ? `: ${errors.slice(0, 4).join(' | ')}` : ''}`);
await b.close();
srv.close();
console.log(fails ? `упало: ${fails}` : 'всё ок', '· снимки:', SHOTS);
process.exit(fails ? 1 : 0);
