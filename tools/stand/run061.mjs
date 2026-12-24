// Стенд 0.6.1 (её «Кстати, еще косяк будуара, там у Хеди Сэм», 24.12.2026): чат как у неё — первым в группе Сэм, дальше Тони (отец),
// Баки, Пеппер, Рассказчик и Питер, которому 15. Кто с кем, плашка «собрано не под того» и переписать одним тапом, выбор руками,
// химия, романтика, другая эпоха без данных, младшие 18 — нигде; что уходит модели.
// node tools/stand/run061.mjs [папка снимков]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const TOOLS = process.env.NODE_TOOLS || '/opt/npm-tools/node_modules';
const { chromium } = require(`${TOOLS}/playwright`);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const SHOTS = process.argv[2] || '/tmp/stand-bd061';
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
const cx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
const pg = await cx.newPage();
const errors = [];
pg.on('pageerror', e => errors.push(String(e)));
pg.on('console', m => { if (m.type() === 'error' && !/net::ERR_|404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
let answer = '';
pg.on('dialog', async (d) => { if (d.type() === 'prompt') await d.accept(answer); else await d.accept(); });
await pg.goto(url);
await pg.waitForFunction('window.__ready === true', null, { timeout: 15000 });
await pg.waitForFunction(() => import('/buduar/store.js').then(S => S.isReady()), null, { timeout: 5000 });

const shot = (n) => pg.screenshot({ path: `${SHOTS}/${n}.png` });
const tap = async (sel) => { await pg.click(sel); await pg.waitForTimeout(280); };
const open = async (tab, who) => { await pg.evaluate(([t, w]) => globalThis.Buduar.open(t, w), [tab, who]); await pg.waitForTimeout(450); };
const labels = () => pg.$$eval('#bd-app .bd-f span', l => l.map(x => x.textContent));
const strip = () => pg.$$eval('#bd-app .bd-people .bd-person > span:last-child', l => l.map(x => x.textContent));
const chip = () => pg.$eval('#bd-app .bd-mate', e => e.textContent.trim());
const val = (sel) => pg.$eval(sel, e => e.value);
const fix = () => pg.evaluate(() => document.querySelector('#bd-app .bd-matefix')?.innerText.replace(/\s+/g, ' ') || '');
const flat = () => pg.evaluate(() => { const x = document.querySelector('#bd-app .bd-body'); return x.scrollWidth <= x.clientWidth + 1; });

// ── чат как у неё; профиль Хеди собран прошлой версией — под Сэма
await pg.evaluate(async () => {
    const C = await import('/buduar/core.js');
    const S = await import('/buduar/store.js');
    const a = LifeBridge.api;
    const N = ['Sam Wilson', 'Yelena Belova', 'Тони Старк', 'Bucky Barnes', 'Герман Вальден', 'Пеппер Поттс', 'Рассказчик 2014', 'Peter Parker'];
    window.__era = '';
    window.__here = ['Hedy Barlow', 'Bucky Barnes'];
    window.__ties = { 'Hedy Barlow': [['Bucky Barnes', 100, 100], ['Тони Старк', 30, 100], ['Yelena Belova', 30, 100]], 'Bucky Barnes': [['Hedy Barlow', 100, 100]], 'Тони Старк': [['Hedy Barlow', 30, 100], ['Пеппер Поттс', 30, 100]] };
    a.groupMembers = () => N;
    a.canonName = (n) => ({ hedy: 'Hedy Barlow', 'хеди': 'Hedy Barlow', 'баки': 'Bucky Barnes', 'сэм': 'Sam Wilson' }[String(n || '').toLowerCase().trim()] || String(n || '').trim());
    a.sameName = (x, y) => !!x && !!y && a.canonName(x).toLowerCase() === a.canonName(y).toLowerCase();
    a.worldState = () => ({ scene: { location: 'Квартира', characters_present: window.__here }, timestamp: { story_date: '2024-12-20' } });
    a.parseDate = (d) => new Date(d);
    a.senses.ties = (w) => (window.__ties[w] || []).map(([to, desire, love]) => ({ to, desire, love, closeness: 50, trust: 50 }));
    a.lore.key = (w) => `${a.canonName(w)}${window.__era}`;
    a.lore.card = (w) => (w === 'Peter Parker' ? '[Персонаж: Питер Паркер]\nВозраст: 15 (род. 2001)' : w === 'Hedy Barlow' ? 'Current Age: 34' : `${w}: карточка.`);
    a.chatMeta().kin = { links: [{ a: 'Тони Старк', b: 'Hedy Barlow', rel: 'parent' }, { a: 'Тони Старк', b: 'Пеппер Поттс', rel: 'spouse' }] };
    a.settings().people = { list: [{ name: 'Морган', role: 'дочь Тони и Пеппер, 6 лет', aliases: [] }] };
    a.chatMeta().lust = { traits: {} };
    a.chatMeta().heat = {};
    window.__mood = {};
    const h = C.newProfile('Hedy Barlow', 'Hedy Barlow');
    h.base.words = { call: 'по имени, коротко; ласковых имён Сэму не даёт', never: 'унижение, приказ сдаться', lang: 'тихий русский, мало слов' };
    h.base.after = 'Рядом, в тепле, чай вместо виски';
    h.kinks.push(C.fixKink({ name: 'Похвала', text: 'Верит Сэму на слово, когда он хвалит', src: 'card', with: { 'sam wilson': 'once' }, seenWith: { 'sam wilson': 1 } }));
    h.wishes.push({ id: 'w1', t: 'танец без музыки', hidden: true, voiced: false, mes: null });
    const kid = C.newProfile('Peter Parker', 'Peter Parker');
    kid.base.note = 'НЕ ДОЛЖНО УЙТИ';
    for (const p of [h, kid]) for (const f of ['mate', 'mateSeen', 'forWho', 'pre', 'minor']) delete p[f];   // файл прошлой версии: этих полей ещё не было
    S._set({ profiles: { 'Hedy Barlow': h, 'Peter Parker': kid } });
    window.__route = (m) => (/Профиль собрали с ошибкой/.test(m[0].content) ? { lines: [{ n: 1, t: '«Баки»; «Джеймс» — когда всерьёз' }, { n: 5, t: 'Верит Баки на слово, когда он хвалит' }] } : null);
});

// ── у Хеди — Баки
await open('passion', 'Hedy Barlow');
const L = await labels();
ok(L.includes('зовёт Bucky') && !L.some(x => /Sam/.test(x)) && (await chip()) === '💞 с кем: Bucky', `у Хеди: ${L.find(x => /зовёт/.test(x))}, ${await chip()}`);
const S1 = await strip();
ok(S1.length === 7 && !S1.some(x => /Рассказчик|Peter/.test(x)), `в полоске ни рассказчика, ни Питера: ${S1.join(', ')}`);
ok(/стояло имя «Sam»/.test(await fix()) && /Переписать под Bucky/.test(await fix()), `плашка: ${await fix()}`);
ok(await flat(), 'карточка не вылезает за экран');
await shot('01-hedy-bucky');

// ── переписать одним тапом, вернуть, переписать ещё раз
await tap('[data-bd="mate-redo"]');
await pg.waitForTimeout(300);
ok((await val('[data-bd-in="words.call"]')) === '«Баки»; «Джеймс» — когда всерьёз' && (await val('[data-bd-in="words.never"]')) === 'унижение, приказ сдаться', 'как зовёт — под Баки, остальное не тронуто');
const req = await pg.evaluate(() => { const m = window.__asked.at(-1); return m[0].content + '\n###\n' + m[1].content; });
ok(/не того человека — Sam Wilson/.test(req) && /1\. \[как зовёт пару, в постели\] по имени/.test(req) && /5\. \[фетиш «Похвала»\] Верит Сэму/.test(req), 'модель получила строки профиля с номерами');
ok(/Переписала под Bucky: 2 строки/.test(await fix()), await fix());
await shot('02-rewritten');
ok(await pg.evaluate(async () => { const k = (await import('/buduar/store.js')).get().profiles['Hedy Barlow'].kinks[0]; return k.with['bucky barnes'] === 'once' && !k.with['sam wilson']; }), 'ступень «было однажды» — теперь с Баки');
await tap('[data-bd="mate-undo"]');
ok(/ласковых имён Сэму/.test(await val('[data-bd-in="words.call"]')) && /Переписать под Bucky/.test(await fix()), 'вернула как было — и плашка снова тут');
await tap('[data-bd="mate-redo"]');
await pg.waitForTimeout(300);
await tap('[data-bd="mate-ok"]');
ok((await fix()) === '' && /Баки/.test(await val('[data-bd-in="words.call"]')), 'хорошо — плашки больше нет');

// ── выбор руками
await tap('[data-bd="mate-open"]');
const opts = await pg.$$eval('.bd-sheet [data-bd="mate-set"]', l => l.map(x => x.textContent.trim().replace(/^[A-ZА-Я]\s/, '')));
ok(opts[0] === 'авто: Bucky' && opts.at(-1) === 'ни с кем' && !opts.some(x => /Тони|Пеппер|Peter|Рассказчик/.test(x)) && opts.some(x => /Sam/.test(x)), `в списке нет отца, мачехи, Питера и рассказчика: ${opts.join(' | ')}`);
ok(/влечение 100/.test(await pg.$eval('.bd-sheet', e => e.innerText)), 'сказано, откуда взялась пара');
await shot('03-who-sheet');
await tap('.bd-sheet [data-bd="mate-set"][data-v="Sam Wilson"]');
await tap('.bd-sheet .bd-btn.primary');
ok((await labels()).includes('зовёт Sam') && /стояло имя «Bucky»/.test(await fix()), 'выбрала Сэма — подпись и плашка за ним');
await tap('.bd-person:has-text("Sam")');
ok((await chip()) === '💞 с кем: Hedy', 'и у Сэма пара — Хеди');
await tap('.bd-person:has-text("Hedy")');
await tap('[data-bd="mate-open"]');
await tap('.bd-sheet [data-bd="mate-set"][data-v=""]');
await tap('.bd-sheet .bd-btn.primary');
ok((await labels()).includes('зовёт Bucky') && (await fix()) === '', '«авто» — снова Баки');

// ── остальные
const who = async (n) => { await tap(`.bd-person:has-text("${n}")`); return chip(); };
ok((await who('Тони')) === '💞 с кем: Пеппер' && (await who('Пеппер')) === '💞 с кем: Тони' && (await who('Bucky')) === '💞 с кем: Hedy' && (await who('Yelena')) === '💞 с кем?', 'Тони — Пеппер, Баки — Хеди, Елена — ни с кем');
await tap('.bd-person:has-text("Тони")');
await tap('[data-bd="tab"][data-v="chem"]');
ok(!(await pg.$$eval('[data-bd="chem-b"]', l => l.map(x => x.textContent))).some(x => /Hedy/.test(x)), 'химии Тони × Хеди нет');
await tap('.bd-person:has-text("Hedy")');
ok((await pg.$eval('[data-bd="chem-b"].on', e => e.textContent)) === 'Hedy × Bucky', 'химия Хеди открывается на Баки');

// ── романтика
await open('romance', 'Hedy Barlow');
ok((await labels()).includes('зовёт Bucky') && (await chip()) === '💞 с кем: Bucky', 'в романтике — тоже Баки');
await shot('04-romance');
await pg.evaluate(() => globalThis.Buduar.open('passion', 'Hedy Barlow'));

// ── собрать по карточке: модель слышит, что пара — Баки
await pg.waitForTimeout(400);
await tap('[data-bd="collect"]');
await pg.waitForTimeout(300);
ok(/Партнёр: Bucky Barnes/.test(await pg.evaluate(() => window.__asked.at(-1)[1].content)), '«Собрать по карточке» — под Баки');

// ── модели
const ask = () => pg.evaluate(async () => { (await import('/buduar/ui.js')).onChatChanged(); const x = globalThis.SillyTavern.getContext().extensionSettings.buduar; x.wishChance = 100; x.outsideChance = 100; const m = window.__mods.find(y => y.id === 'buduar'); const life = m.prompt('normal'); return `${life}\n${window.__prompts.zzz_life_zz_buduar || ''}`; });
const scene = (here, o = {}) => pg.evaluate(([h, o]) => { window.__here = h; window.__mood = o.hot ? { intimOn: true, intimLevel: 2 } : {}; const m = LifeBridge.api.chatMeta(); m.heat = o.hot ? { cur: { phase: 'act' } } : {}; m.lust = { traits: {}, cur: o.bed ? { who: o.bed.map(name => ({ name })) } : null }; }, [here, o]);
await scene(['Hedy Barlow', 'Bucky Barnes']);
ok(/тайное желание Hedy \(Bucky не знает\)/.test(await ask()), 'тайное желание — от Баки');
await scene(['Hedy Barlow', 'Sam Wilson']);
ok(!/тайное желание/.test(await ask()), 'в сцене с Сэмом её тайна молчит');
await scene(['Hedy Barlow', 'Sam Wilson', 'Bucky Barnes'], { hot: true });
let q = await ask();
ok(/зовёт Bucky/.test(q) && !/Sam/.test(q), 'первый горячий ответ: в постели — Баки, а не первый по списку');
await scene(['Hedy Barlow', 'Sam Wilson', 'Bucky Barnes'], { hot: true, bed: ['Hedy Barlow', 'Sam Wilson'] });
ok(/зовёт Sam/.test(await ask()), 'а если Летописец видит там Сэма — значит, Сэм');
await scene(['Hedy Barlow', 'Bucky Barnes', 'Peter Parker']);
q = await ask();
ok(!/НЕ ДОЛЖНО УЙТИ|Peter/.test(q) && !/тайное желание|намёком/.test(q), 'Питер в комнате: про него ни слова, и намёков нет');

await scene(['Hedy Barlow', 'Bucky Barnes'], { hot: true, bed: ['Bucky Barnes', 'Peter Parker'] });
ok((await ask()).trim() === '', 'Летописец записал в постель того, кому нет 18, — Будуар молчит целиком');
await scene(['Hedy Barlow', 'Bucky Barnes'], { hot: true });
await pg.evaluate(() => { const l = LifeBridge.api.lore; l.__card = l.card; l.card = (w) => (w === 'Hedy Barlow' ? 'Current Age: 16' : l.__card(w)); });
ok((await ask()).trim() === '', 'персоне младше 18 — тоже');
await open('passion');
ok(/младше 18 — Будуар тут молчит/.test(await pg.$eval('#bd-app .bd-body', e => e.innerText)), 'и в панели это сказано');
await pg.evaluate(() => { LifeBridge.api.lore.card = LifeBridge.api.lore.__card; window.__emit('CHAT_CHANGED'); });

// ── младше 18 — нигде
await scene(['Hedy Barlow', 'Bucky Barnes']);
await open('lib');
ok(!/Peter/.test(await pg.$eval('.bd-lib', e => e.innerText)), 'в «Всех профилях» Питера нет');
await pg.evaluate(() => { window.__toasts.length = 0; });
await open('passion', 'Peter Parker');
ok((await pg.evaluate(() => window.__toasts.map(x => x[1]).join())).includes('младше 18') && !/Peter/.test(await pg.$eval('.bd-prof', e => e.innerText)), 'открыть его профиль снаружи — отказ');
await open('lib');
answer = 'Морган';
await tap('[data-bd="lib-new"]');
ok(!(await pg.evaluate(async () => Object.keys((await import('/buduar/store.js')).get().profiles).some(k => /Морган/.test(k)))), 'и профиль Морган по имени не завести');
ok((await pg.evaluate(() => globalThis.Buduar.importShkaf('Peter Parker', [{ t: 'x', kind: 'kink', name: 'x' }]))) === 0, 'из Шкафа ему тоже ничего не приходит');

// ── другая эпоха: ни чувств, ни «Семьи» в чате ещё нет
await pg.evaluate(async () => { window.__era = '@2014'; window.__ties = {}; const a = LifeBridge.api; a.chatMeta().kin = { links: [] }; const c = SillyTavern.getContext(); c.getCurrentChatId = () => 'c2014'; window.__emit('CHAT_CHANGED'); });
await pg.waitForTimeout(400);
await open('passion', 'Hedy Barlow');
ok((await chip()) === '💞 с кем?' && (await labels()).includes('как зовёт'), 'пара неизвестна — так и сказано, а не Рассказчик и не Тони');
await tap('[data-bd="mate-open"]');
ok(!(await pg.$$eval('.bd-sheet [data-bd="mate-set"]', l => l.map(x => x.textContent))).some(x => /Тони/.test(x)), 'и отец помнится из основного чата');
await tap('.bd-sheet .bd-btn.primary');
ok((await who('Bucky')) === '💞 с кем: Hedy', 'у Баки 2014 — она');
await pg.evaluate(async () => { const S = await import('/buduar/store.js'); const C = await import('/buduar/core.js'); C.addFromCatalog(S.get().profiles['Bucky Barnes@2014'], 'praise'); });
await open('passion', 'Hedy Barlow');
ok((await chip()) === '💞 с кем: Bucky', 'заполнила Баки — и у Хеди он');
// тот же облик, новый чат без чувств — пара эпохи помнится
await pg.evaluate(async () => { window.__era = ''; const c = SillyTavern.getContext(); c.getCurrentChatId = () => 'c3'; window.__emit('CHAT_CHANGED'); });
await pg.waitForTimeout(400);
await open('passion', 'Hedy Barlow');
ok((await chip()) === '💞 с кем: Bucky', 'новый чат той же эпохи — Баки помнится');

ok(!errors.length, `ошибок страницы нет ${errors.slice(0, 3).join(' | ')}`);
await b.close();
srv.close();
console.log(fails ? `\nНЕ ПРОШЛО: ${fails}` : '\nвсё ок');
process.exit(fails ? 1 : 0);
