// Стенд 0.2: режимы (флирт, искра, свои), общее, лимит, все профили, теги, файлы, перенос из Character Chemistry,
// журнал поста (свайп и удаление откатывают), «что ушло» под постом и в «Что записал пост», плавающая 🌹.
// node tools/stand/run02.mjs [папка снимков]   (клоны рядом: /home/claude/{buduar,shkaf,life}, Chrome, playwright)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const TOOLS = process.env.NODE_TOOLS || '/opt/npm-tools/node_modules';
const { chromium } = require(`${TOOLS}/playwright`);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const SHOTS = process.argv[2] || '/tmp/stand-bd02';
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
// картинка для аватара — «фото» 300×400
const ph = await b.newPage({ viewport: { width: 300, height: 400 } });
await ph.setContent('<body style="margin:0;background:linear-gradient(#3a2a33,#120c10)"><div style="width:140px;height:140px;margin:60px auto;border-radius:50%;background:#c9a089"></div></body>');
const AVA = path.join(SHOTS, 'zemo.png');
await ph.screenshot({ path: AVA });
await ph.close();
// экспорт Character Chemistry — как его отдаёт сама расширка (библиотека)
const CCM = path.join(SHOTS, 'character-chemistry-2026-12-10.json');
fs.writeFileSync(CCM, JSON.stringify({
    format: 'character-chemistry-manager', version: 1, exportedAt: '2026-12-10T20:00:00.000Z', settings: {
        version: 4, enabled: true, autoEnabled: true,
        modeDefinitions: { flirt: { id: 'flirt', name: 'Flirt', icon: 'fa-star', condition: 'Playful or romantic attraction.', auto: true }, mode_x1: { id: 'mode_x1', name: 'Скучает', icon: 'fa-moon', condition: 'скучает по ней в разлуке', auto: true } },
        tags: [{ id: 'tag_1', name: 'Modern AU', color: '#a98dbd' }],
        characters: [{ id: 'c1', name: 'Bucky', alias: 'bucky', maxInjectsPerTurn: 2, tagIds: ['tag_1'], avatar: '', localModes: {}, modes: {
            flirt: [{ id: 'p1', label: 'Бруклинский флирт', text: '{{char}} подкалывает {{user}} и улыбается краем рта', enabled: true, strength: 8, chance: 80 }],
            spicy: [{ id: 'p2', label: 'Взгляд через комнату', text: 'смотрит так, что ей жарко', enabled: true, strength: 6, chance: 60 }],
            sex: [{ id: 'p3', label: 'Тише', text: 'зажимает ей рот ладонью — тише', enabled: false, strength: 4, chance: 50 }],
            aftercare: [{ id: 'p4', label: 'Вода и плед', text: 'приносит воду и плед', enabled: true, strength: 5, chance: 100 }],
            mode_x1: [{ id: 'p5', label: 'Письма', text: 'пишет ей короткие письма от руки', enabled: true, strength: 6, chance: 70 }],
        } }],
        constructor: { enabled: true, maxInjectsPerTurn: 2, prompts: [{ id: 'g1', label: 'Деталь запаха', text: 'одна деталь запаха к месту', enabled: true, strength: 4, chance: 60 }] },
    },
}, null, 2));

const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
const errors = [];
pg.on('pageerror', e => errors.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/net::ERR_|404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
const answers = [];
pg.on('dialog', async (d) => { const a = answers.shift(); if (d.type() === 'prompt') await d.accept(a ?? ''); else await d.accept(); });
await pg.goto(url);
await pg.waitForFunction('window.__ready === true', null, { timeout: 15000 });

const mod = () => pg.evaluate(() => !!window.__mods.find(x => x.id === 'buduar'));
ok(await mod(), 'Будуар подключился к мосту Life');
const P = (expr) => pg.evaluate(`(async () => { const S = await import('/buduar/store.js'); const U = await import('/buduar/ui.js'); const C = await import('/buduar/core.js'); const d = S.get(); return (${expr}); })()`);
const shot = (n) => pg.screenshot({ path: `${SHOTS}/${n}.png` });
const change = (sel, v) => pg.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
const tap = async (sel) => { await pg.click(sel); await pg.waitForTimeout(160); };
const prompt = () => pg.evaluate(() => { const m = window.__mods.find(x => x.id === 'buduar'); return { life: m.prompt('normal'), end: window.__prompts.zzz_life_zz_buduar || '' }; });

// сцена — вне постели (флирт и искра — до неё)
await pg.evaluate(() => { LifeBridge.api.chatMeta().heat = {}; window.__mood = { intimOn: false, intimLevel: 0, tone: '', toneManual: '', bondOn: false }; });
await pg.evaluate(() => globalThis.Buduar.open('passion', 'Bucky Barnes'));
await pg.waitForTimeout(700);
await P("(() => { U.prof('Hedy Barlow'); const p = U.prof('Bucky Barnes'); C.applyPreset(p, 'gentle'); C.addFromCatalog(p, 'tease', { chance: 100 }); C.addFromCatalog(p, 'praise', { chance: 100 }); C.addFromCatalog(p, 'whisper', { chance: 30 }); S.save(true); U.render(); return true; })()");
await pg.waitForTimeout(200);
const tabs = await pg.$$eval('.bd-tab', els => els.map(e => e.innerText.trim()));
ok(tabs.length === 8 && tabs.some(t => /Общее/.test(t)) && tabs.includes('📚'), `вкладки: ${tabs.join(' · ')}`);

// ── профиль: лимит, тег
await tap('[data-bd="prof-tog"]');
await tap('[data-bd="p-max"][data-v="1"]');
answers.push('40-е');
await tap('[data-bd="tag-new"][data-for="p"]');
const pr = await P("({ max: d.profiles['Bucky Barnes'].max, tags: d.profiles['Bucky Barnes'].tags.map(id => d.tags.find(t => t.id === id)?.name) })");
ok(pr.max === 1 && pr.tags.includes('40-е'), `профиль: за ответ ${pr.max}, теги ${pr.tags.join(',')}`);
await shot('20-prof');

// ── 🎭 режимы: «как у него», фетиш к режиму, свой режим
const mc = await pg.innerText('.bd-body');
ok(/🎭 Режимы/.test(mc) && /Флирт/.test(mc) && /Искра/.test(mc), 'карточка «🎭 Режимы» в Страсти');
await tap('[data-bd="mode-open"][data-v="flirt"]');
await pg.waitForSelector('.bd-sheet-host.in');
await change('[data-bd-mnote="note"]', 'подкалывает её по-бруклински, улыбается краем рта, зовёт «куколка»');
await pg.locator('[data-bd="mode-kink"]', { hasText: 'Дразнить долго' }).click();
await pg.waitForTimeout(200);
const fl = await P("({ note: d.profiles['Bucky Barnes'].modeNotes.flirt?.note, bound: d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'tease').modes })");
ok(/по-бруклински/.test(fl.note || '') && fl.bound.includes('flirt'), 'флирт: «как у него» записано, «Дразнить долго» привязан');
await shot('21-mode-sheet');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');
await tap('[data-bd="mode-new"]');
await pg.waitForSelector('.bd-sheet-host.in');
await change('[data-bd-mode="name"]', 'Ревнует');
await change('[data-bd-mode="cond"]', 'ревнует к чужому вниманию: напрягается, держится ближе, кладёт ладонь ей на поясницу');
await tap('[data-bd="mode-ico"][data-v="😤"]');
await tap('[data-bd="mode-create"]');
const jm = await P("d.modes.find(m => m.name === 'Ревнует')");
ok(!!jm && jm.ico === '😤' && jm.auto && /У Bucky/.test(await pg.innerText('.bd-sheet')), 'свой режим «😤 Ревнует» заведён, лист — уже про Bucky');
await shot('22-mode-new');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');

// ── пульт: режим руками 🔒, заметка модели
await tap('[data-bd="tab"][data-v="pult"]');
await tap('.bd-modes [data-bd="m-set"][data-v="flirt"]');
const st1 = await P("U.chat().mode['Bucky Barnes']");
ok(st1?.id === 'flirt' && st1.auto === false, 'пульт: 😏 Флирт руками — держится');
ok(/🔒/.test(await pg.innerText('.bd-modes')), 'на чипе — 🔒');
await shot('23-pult-modes');
let out = await prompt();
ok(/Bucky сейчас — флирт/.test(out.life) && /задано игроком/.test(out.life) && /Дразнить долго/.test(out.life) && /по-бруклински/.test(out.life), 'заметка: «сейчас — флирт», «как у него», фетиш к режиму');
ok(/НИКОГДА/.test(out.end) === false, 'вне постели границы в конец не нужны');

// ── Авто: Летописец видит режимы, ставит «искру»; под постом и в «Что записал пост»
await tap('.bd-modes [data-bd="m-set"][data-v="auto"]');
const ch = await pg.evaluate(() => window.__mods.find(x => x.id === 'buduar').chron(1));
ok(/"mode"/.test(ch?.key || '') && /Режимы \(для поля bd\.mode\)/.test(ch?.input || '') && /Bucky Barnes: сейчас flirt/.test(ch?.input || '') && /Ревнует/.test(ch?.input || ''), 'Летописцу: режимы и «сейчас» — тем же запросом');
await prompt();
await pg.evaluate(() => window.__emit('MESSAGE_RECEIVED', 1, 'normal'));
const ind = await P("U.chat().ind[1]?.[0]");
ok(!!ind && ind.picks.some(x => x.name === 'Дразнить долго') && ind.modes['Bucky Barnes'] === 'flirt', 'что ушло модели — записано к посту и свайпу');
await pg.evaluate(() => window.__mods.find(x => x.id === 'buduar').afterPost(1, { bd: { broke: [], seen: [], voiced: [], mode: { Bucky: 'spark' } } }, SillyTavern.getContext().chat[1]));
await pg.waitForTimeout(250);
ok((await P("U.chat().mode['Bucky Barnes']"))?.id === 'spark', 'Летописец: флирт → искра');
ok(/Bucky · Искра/.test(await pg.evaluate(() => document.querySelector('.mes[mesid="1"] .bd-ind')?.textContent || '')), 'под постом — строка смены режима');
const recs = await pg.evaluate(() => window.__recs.flatMap(f => f(1)).map(r => r.t));
ok(recs.some(t => /режим «Флирт» → «Искра»/.test(t)) && recs.some(t => /ушло модели: Bucky — Дразнить долго/.test(t)), `«Что записал пост»: ${recs.length} строк Будуара`);
{
    const html = await pg.$eval('.mes[mesid="1"] .mes_block', e => e.outerHTML);
    const g = await b.newPage({ viewport: { width: 390, height: 300 }, deviceScaleFactor: 2 });
    await g.setContent(`<html><head><link rel="stylesheet" href="http://127.0.0.1:${PORT}/buduar/style.css"><style>body{margin:0;padding:14px;background:#17121a;color:#ede4df;font:15px -apple-system,sans-serif;line-height:1.5}</style></head><body>${html}</body></html>`);
    await g.waitForTimeout(150);
    await g.screenshot({ path: `${SHOTS}/24-under-post.png` });
    await g.close();
}

// ── свайп и удаление откатывают
await pg.evaluate(() => { const m = SillyTavern.getContext().chat[1]; m.swipes = [m.mes, 'Он отводит взгляд и молчит.']; m.swipe_id = 1; m.mes = m.swipes[1]; window.__emit('MESSAGE_SWIPED', 1); });
await pg.waitForTimeout(150);
ok((await P("U.chat().mode['Bucky Barnes']"))?.id === 'flirt', 'свайп на другой вариант — режим как до поста');
await pg.evaluate(() => { const m = SillyTavern.getContext().chat[1]; m.swipe_id = 0; m.mes = m.swipes[0]; window.__emit('MESSAGE_SWIPED', 1); });
await pg.waitForTimeout(150);
ok((await P("U.chat().mode['Bucky Barnes']"))?.id === 'spark', 'свайп обратно — режим поста вернулся');
await pg.evaluate(() => { window.__saved = SillyTavern.getContext().chat.pop(); window.__emit('MESSAGE_DELETED', 1); });
await pg.waitForTimeout(250);
const afterDel = await P("({ m: U.chat().mode['Bucky Barnes'], log: Object.keys(U.chat().log).length, ind: Object.keys(U.chat().ind).length })");
ok(afterDel.m?.id === 'flirt' && afterDel.log === 0 && afterDel.ind === 0, 'удалили пост — откат и записи ушли');
await pg.evaluate(() => { SillyTavern.getContext().chat.push(window.__saved); });

// ── 🔕 молчит в этом чате
await tap('[data-bd="tab"][data-v="pult"]');
await tap('.bd-pult-p [data-bd="p-mute"]');
out = await prompt();
ok((await P("U.chat().mute")).includes('Bucky Barnes') && !/Bucky сейчас/.test(out.life), '🔕 — ему ничего, кроме границ');
await tap('.bd-pult-p [data-bd="p-mute"]');

// ── 🌐 Общее
await tap('[data-bd="tab"][data-v="common"]');
await tap('[data-bd="c-add"]');
await pg.waitForSelector('.bd-sheet-host.in');
await change('[data-bd-cm="name"]', 'Деталь звука');
await change('[data-bd-cm="text"]', 'в каждом ответе — один звук дома к месту: батарея, снег по стеклу, чайник');
await tap('[data-bd="c-set"][data-v="2"]');
await change('[data-bd-cm="chance"]', '100');
await shot('25-common-sheet');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');
await pg.waitForTimeout(150);
ok((await pg.$$('.bd-c')).length === 1, 'общая заметка — в списке');
await shot('26-common');
out = await prompt();
ok(/для всей сцены \(кубик\): Деталь звука/.test(out.life), 'общее уходит модели');
await pg.click('[data-bd-con]');
await pg.waitForTimeout(200);
out = await prompt();
ok(!/Деталь звука/.test(out.life) && (await P('d.common[0].on')) === false, 'выключила — не уходит');
await tap('[data-bd="c-add"]');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');
ok((await P('d.common.length')) === 1, 'пустая новая заметка не остаётся');

// ── 📚 Все профили: поиск, новый по имени, в этот чат
await tap('[data-bd="tab"][data-v="lib"]');
ok((await pg.$$('.bd-libc')).length >= 2, 'все профили — списком');
await pg.fill('[data-bd-q="lib"]', 'buck');
await pg.waitForTimeout(120);
const vis = await pg.$$eval('.bd-libc', els => els.filter(e => !e.hidden).map(e => e.querySelector('.bd-libc-t b')?.textContent || ''));
ok(vis.length === 1 && /Bucky/.test(vis[0]), `поиск на месте: ${vis.join(', ')}`);
await pg.fill('[data-bd-q="lib"]', '');
await pg.evaluate(() => document.querySelector('[data-bd-q="lib"]').dispatchEvent(new Event('input', { bubbles: true })));
await shot('27-lib');
answers.push('Helmut Zemo');
await tap('[data-bd="lib-new"]');
ok(/📚 Helmut/.test(await pg.innerText('.bd-people')) && (await P("!!d.profiles['Helmut Zemo']")), 'новый профиль по имени — открыт (NPC без карточки)');
// аватар своему NPC
if (!(await pg.$('[data-bd="ava-open"]'))) await tap('[data-bd="prof-tog"]');
await tap('[data-bd="ava-open"]');
{
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-bd="ava-file"]')]);
    await fc.setFiles(AVA);
}
await pg.waitForFunction(() => import('/buduar/store.js').then(S => /^data:image\/(webp|jpeg)/.test(S.get().profiles['Helmut Zemo']?.ava || '')), null, { timeout: 5000 });
ok(true, 'свой аватар — квадрат 128 из фото');
await shot('28-ava');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');
await tap('[data-bd="tab"][data-v="lib"]');
await tap('.bd-libc:has-text("Helmut") [data-bd="lib-more"]');
await tap('[data-bd="lib-attach"]');
ok((await P("U.cast()")).includes('Helmut Zemo'), '📎 в этот чат — он в людях чата');
await shot('29-lib-sheet');
await tap('[data-bd="lib-detach"]');
ok(!(await P("U.cast()")).includes('Helmut Zemo'), 'и обратно');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');

// ── файлы: скачать всё, слить обратно без дублей
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('.bd-card [data-bd="all-export"]')]);
const ALL = path.join(SHOTS, 'buduar-all.json');
await dl.saveAs(ALL);
const exp = JSON.parse(fs.readFileSync(ALL, 'utf8'));
ok(exp.format === 'buduar' && exp.data.profiles['Bucky Barnes'] && exp.data.modes.some(m => m.name === 'Ревнует'), `⬇ всё файлом: ${dl.suggestedFilename()}`);
const before = await P("Object.values(d.profiles).reduce((a, p) => a + p.kinks.length, 0)");
{
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.bd-card [data-bd="all-import"]')]);
    await fc.setFiles(ALL);
}
await pg.waitForTimeout(500);
ok((await P("Object.values(d.profiles).reduce((a, p) => a + p.kinks.length, 0)")) === before, '⬆ слить свой же файл — без дублей');

// ── ⚗ из Character Chemistry
await tap('[data-bd="tab"][data-v="lib"]');
{
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.bd-card [data-bd="all-import"]')]);
    await fc.setFiles(CCM);
}
await pg.waitForSelector('.bd-sheet-host.in');
await pg.waitForTimeout(200);
const sel = await pg.$eval('[data-bd-new="ccm-0"]', e => e.value);
ok(sel === 'Bucky Barnes', `файл Character Chemistry узнан по «⬆», Bucky → ${sel}`);
await shot('30-ccm');
await tap('[data-bd="ccm-take"][data-n="0"]');
await tap('[data-bd="ccm-common"]');
const cc = await P("({ k: d.profiles['Bucky Barnes'].kinks.filter(k => k.src === 'ccm').map(k => [k.name, k.modes.map(id => d.modes.find(m => m.id === id)?.name).join('+'), k.phases.join('+'), k.power, k.on]), mode: d.modes.find(m => m.name === 'Скучает'), common: d.common.map(c => c.name) })");
ok(cc.k.length === 5, `перенесено фетишей: ${cc.k.map(x => x[0]).join(', ')}`);
ok(cc.k.some(x => x[0] === 'Бруклинский флирт' && x[1] === 'Флирт' && x[3] === 4) && cc.k.some(x => x[0] === 'Тише' && x[4] === false) && cc.k.some(x => x[0] === 'Вода и плед' && x[2] === 'after'), 'Flirt → флирт (8→4), выключенный — на паузе, Aftercare → после');
ok(cc.mode?.ico === '🌙' && cc.k.some(x => x[0] === 'Письма' && x[1] === 'Скучает'), 'свой режим «🌙 Скучает» заведён, промпт к нему привязан');
ok(cc.common.includes('Деталь запаха'), 'общие промпты → 🌐 Общее');

// ── поиск по фетишам, пауза
await pg.evaluate(() => globalThis.Buduar.open('passion', 'Bucky Barnes'));
await pg.waitForTimeout(250);
await pg.fill('[data-bd-q="kinks"]', 'шёпот');
await pg.waitForTimeout(120);
const kv = await pg.$$eval('.bd-k', els => els.filter(e => !e.hidden).map(e => e.querySelector('b').textContent));
ok(kv.length >= 1 && kv.every(n => /Шёпот/i.test(n)), `поиск по фетишам: ${kv.join(', ')}`);
await shot('31-kinks-search');
await pg.fill('[data-bd-q="kinks"]', '');
await pg.evaluate(() => document.querySelector('[data-bd-q="kinks"]').dispatchEvent(new Event('input', { bubbles: true })));
await pg.locator('.bd-k', { hasText: 'Похвала' }).first().click();
await pg.waitForSelector('.bd-sheet-host.in');
await pg.click('[data-bd-k="on"]');
await pg.waitForTimeout(150);
ok((await P("d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'praise').on")) === false, '⏸ пауза у фетиша');
await shot('32-kink-pause');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');

// ── ❓ подсказка
await pg.locator('.bd-help').first().click();
await pg.waitForTimeout(200);
ok(/❓/.test(await pg.innerText('.bd-sheet-h')), '❓ открывает подсказку');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');

// ── ⚙ и плавающая 🌹
await tap('[data-bd="tab"][data-v="cfg"]');
const cfgText = await pg.innerText('.bd-body');
ok(['Режимы включены', 'Меняет Летописец', 'Общие заметки', 'Смена режима', 'Что выпало на кубике', 'Кнопка на экране', 'честно поровну'].every(t => cfgText.includes(t)), 'в ⚙ — все новые выключатели');
await shot('33-cfg');
await pg.click('[data-bd-cfg="fab"]');
await pg.waitForTimeout(150);
await tap('[data-bd="close"]');
await pg.waitForTimeout(300);
ok(!!(await pg.$('#bd-fab')), 'плавающая 🌹 на экране');
const bb = await pg.$eval('#bd-fab', e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await pg.mouse.move(bb.x, bb.y);
await pg.mouse.down();
await pg.mouse.move(bb.x - 120, bb.y - 200, { steps: 8 });
await pg.mouse.up();
await pg.waitForTimeout(200);
const pos = await pg.evaluate(() => SillyTavern.getContext().extensionSettings.buduar.fabPos);
ok(pos?.mobile && pos.mobile.x < 1 && pos.mobile.y < 0.62, `перетащила — место запомнено: ${JSON.stringify(pos.mobile)}`);
await shot('34-fab');
await pg.waitForTimeout(500);   // сразу после перетаскивания тап глушится (чтобы бросок не открывал панель)
await pg.click('#bd-fab');
await pg.waitForTimeout(700);
ok(await pg.evaluate(() => document.getElementById('bd-dialog')?.open === true && /Пульт/.test(document.querySelector('.bd-tab.on')?.textContent || '')), 'тап по 🌹 — Будуар на пульте');

ok(!errors.length, `консоль чистая${errors.length ? `: ${errors.slice(0, 4).join(' | ')}` : ''}`);
await b.close();
srv.close();
console.log(fails ? `упало: ${fails}` : 'всё ок', '· снимки:', SHOTS);
process.exit(fails ? 1 : 0);
