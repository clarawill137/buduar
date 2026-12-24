// Стенд 0.6 (её просьба 24.12 «в будуаре кроме границ нужен еще список обязательных „правил в сексе“… Могу прямо списком
// хуйнуть»): вставить список как есть, править списком и по одному, пауза, чьё и когда; что уходит модели и в каком месте
// промпта; первый шаг (её пост ведёт к сексу), свайпы, «раскрыть»; сторож под постом → «Поправить»; черновик после падения Safari.
// node tools/stand/run06.mjs [папка снимков]   (клоны рядом: /home/claude/{buduar,shkaf,life}, Chrome, playwright)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const TOOLS = process.env.NODE_TOOLS || '/opt/npm-tools/node_modules';
const { chromium } = require(`${TOOLS}/playwright`);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const SHOTS = process.argv[2] || '/tmp/stand-bd06';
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
let say = true;
const asked = [];
pg.on('dialog', async (d) => { asked.push(d.message()); if (say) await d.accept(); else await d.dismiss(); });
const start = async () => {
    await pg.goto(url);
    await pg.waitForFunction('window.__ready === true', null, { timeout: 15000 });
    await pg.waitForFunction(() => import('/buduar/store.js').then(S => S.isReady()), null, { timeout: 5000 });
    await pg.waitForTimeout(250);
};
await start();
const shot = (n) => pg.screenshot({ path: `${SHOTS}/${n}.png` });
const tap = async (sel) => { await pg.click(sel); await pg.waitForTimeout(260); };
const rules = () => pg.evaluate(async () => (await import('/buduar/store.js')).get().rules.map(r => [r.on ? '' : '⏸', r.sec, r.who.join('+'), r.when.join('+'), r.t].filter(Boolean).join(' | ')));
const ask = (type = 'normal') => pg.evaluate((t) => { const m = window.__mods.find(x => x.id === 'buduar'); const life = m.prompt(t); return { life, end: window.__prompts.zzz_life_zz_buduar || '' }; }, type);
const mood = (m) => pg.evaluate((m) => { window.__mood = m; LifeBridge.api.chatMeta().heat = m.intimOn ? { cur: { phase: 'act' } } : {}; }, m);

// ── её список — в поле «＋», как есть
await mood({});
await pg.evaluate(() => globalThis.Buduar.open('passion', 'Bucky Barnes'));
await pg.waitForTimeout(500);
await tap('[data-bd="preset"][data-v="gentle"]');
const LIST = '1. Активное согласие на каждом этапе\n2. Стоп — значит стоп, без «почему»\n3. Bucky всегда спрашивает, прежде чем коснуться шеи\n\nДо:\n- договориться, чего хотят сегодня\n\nПосле:\n- вода, плед, обнять\n- спросить, как она\n\nBucky:\n- своё «подожди» тоже говорит вслух';
await pg.fill('[data-bd-new="rule"]', LIST);
await tap('[data-bd="rl-add"]');
const got = await rules();
ok(got.length === 7 && got[2] === 'Bucky всегда спрашивает, прежде чем коснуться шеи' && got[3] === 'fore | договориться, чего хотят сегодня' && got[5] === 'after | спросить, как она' && got[6] === 'Bucky Barnes | своё «подожди» тоже говорит вслух', `список целиком — ${got.length} правил: ${got.join(' ¦ ')}`);
ok(await pg.$eval('[data-bd-new="rule"]', e => e.value === '') && !(await pg.evaluate(() => localStorage.getItem('buduar_rule_draft'))), 'поле пустое, черновика нет');
await pg.$eval('.bd-rules', e => e.scrollIntoView({ block: 'center' }));
await pg.waitForTimeout(200);
await shot('01-rules-in-base');
ok(await pg.evaluate(() => { const box = document.querySelector('#bd-app .bd-body'); return box.scrollWidth <= box.clientWidth + 1; }), 'карточка не вылезает за экран');
await pg.fill('[data-bd-new="rule"]', 'Активное согласие на каждом этапе');
await tap('[data-bd="rl-add"]');
ok((await rules()).length === 7, 'повтор не задваивается');

// ── у другого человека — тот же список
await tap('.bd-person:has-text("Hedy")');
ok((await pg.$$('.bd-rl')).length === 7, 'у Хеди — тот же список: он один на всех');
await tap('.bd-person:has-text("Bucky")');

// ── одно правило: чьё, когда, пауза, текст; закрыть тапом мимо — сохранилось
await tap('.bd-rl >> nth=1');
await shot('02-rule-sheet');
await tap('.bd-sheet [data-bd="rl-who"][data-v="Bucky Barnes"]');
await tap('.bd-sheet [data-bd="rl-when"][data-v="act"]');
await pg.fill('[data-bd-rl="t"]', 'Стоп — значит стоп, без вопросов');
await pg.evaluate(() => document.querySelector('.bd-sheet-back').click());
await pg.waitForTimeout(350);
ok((await rules())[1] === 'Bucky Barnes | act | Стоп — значит стоп, без вопросов', `правило поправлено: ${(await rules())[1]}`);
await tap('.bd-rl >> nth=1');
await tap('.bd-sheet [data-bd="rl-who"][data-v=""]');
await tap('.bd-sheet [data-bd="rl-when"][data-v=""]');
await pg.uncheck('[data-bd-rl="on"]');
await tap('.bd-sheet .bd-btn.primary');
ok((await rules())[1] === '⏸ | Стоп — значит стоп, без вопросов', 'снова на всех и на паузе');

// ── весь список текстом
await tap('[data-bd="rl-list"]');
const text = await pg.$eval('[data-bd-new="rules"]', e => e.value);
ok(text === 'Активное согласие на каждом этапе\n⏸ Стоп — значит стоп, без вопросов\nBucky всегда спрашивает, прежде чем коснуться шеи\n\nДо:\nдоговориться, чего хотят сегодня\n\nПосле:\nвода, плед, обнять\nспросить, как она\n\nBucky:\nсвоё «подожди» тоже говорит вслух', 'список текстом — ровно то, что записано');
await pg.waitForTimeout(150);
await shot('03-rules-as-list');
await pg.evaluate(() => document.querySelector('.bd-sheet-back').click());
await pg.waitForTimeout(350);
ok((await rules()).length === 7 && (await rules())[1].startsWith('⏸'), 'закрыла, ничего не тронув, — ничего не поменялось');
await tap('[data-bd="rl-list"]');
await pg.fill('[data-bd-new="rules"]', text.replace('⏸ ', '').replace('спросить, как она\n', 'спросить, как она\nне вскакивать мыть посуду\n'));
await tap('.bd-sheet .bd-btn.primary');
const edited = await rules();
ok(edited.length === 8 && edited[1] === 'Стоп — значит стоп, без вопросов' && edited.includes('after | не вскакивать мыть посуду'), `правка списком: ${edited.length} правил, пауза снята`);
say = false;
await tap('[data-bd="rl-list"]');
await pg.fill('[data-bd-new="rules"]', '');
await tap('.bd-sheet .bd-btn.primary');
ok((await rules()).length === 8 && /Убрать все правила \(8\)/.test(asked.at(-1) || ''), 'стёрла весь текст — переспросила; «нет» — всё на месте');
say = true;

// ── Safari закрыл вкладку посреди списка
await tap('[data-bd="rl-list"]');
await pg.fill('[data-bd-new="rules"]', `${await pg.$eval('[data-bd-new="rules"]', e => e.value)}\n\nВсегда:\nнедописанное правило`);
await pg.waitForTimeout(900);
const files = await pg.evaluate(() => window.__files);
await start();
await pg.evaluate((f) => { Object.assign(window.__files, f); }, files);
await mood({});
await pg.evaluate(() => globalThis.Buduar.open('rules'));
await pg.waitForTimeout(600);
ok(await pg.evaluate(() => /недописанное правило/.test(document.querySelector('[data-bd-new="rules"]')?.value || '') && /Вернула набранное/.test(document.querySelector('.bd-sheet')?.innerText || '')), '/buduar rules сразу открывает список; набранное до падения вкладки — на месте');
await tap('.bd-sheet .bd-btn.primary');
ok((await rules()).length === 9 && (await rules()).includes('недописанное правило'), 'и сохраняется');
await pg.evaluate(async () => { const S = await import('/buduar/store.js'); S.get().rules = S.get().rules.filter(r => r.t !== 'недописанное правило'); S.save(true); });

// ── модели
await mood({});
let q = await ask();
ok(!q.end && !/Правила в сексе/.test(q.life), 'вне постели — ни границ, ни правил');
await mood({ intimOn: true });
q = await ask();
ok(/\[Границы \(Будуар\)/.test(q.end) && /\[Правила в сексе \(Будуар\) — обязательны/.test(q.end) && q.end.indexOf('[Правила в сексе') > q.end.indexOf('[Границы') && q.end.trim().endsWith('«да» за неё не пиши.]'), 'в сексе — после границ, самым концом промпта');
ok(/1\. Активное согласие на каждом этапе\n2\. Стоп — значит стоп, без вопросов\n3\. Bucky всегда/.test(q.end) && /После:\n5\. вода, плед, обнять/.test(q.end) && /Bucky:\n8\. своё/.test(q.end), 'номера подряд, «До / После / Bucky» — разделами');
fs.writeFileSync(`${SHOTS}/end.txt`, q.end);

// ── первый шаг: Life ещё не знает, что сцена началась, но её пост к ней ведёт
await mood({});
const join = (answer) => pg.evaluate((a) => { const x = LifeBridge.joins.map(f => f(0)).find(Boolean); x?.take(a); return x?.system || ''; }, answer);
const sys = await join({ items: [], bd_go: true });
ok(/bd_go/.test(sys) && /bd_lift/.test(sys), '«Не пропусти» заодно спрашивает: ведёт ли пост к сексу');
for (const [t, name] of [['normal', 'ответ'], ['swipe', 'первый свайп'], ['swipe', 'второй свайп']]) { q = await ask(t); ok(/Если в этом ответе дойдёт до секса/.test(q.end) && /\[Границы/.test(q.end), `${name}: границы и правила уже с первого шага`); }
await pg.evaluate(() => { const c = SillyTavern.getContext(); c.chat.push({ is_user: true, name: 'Hedy Barlow', mes: 'Утром она варит кофе.' }); });
q = await ask();
ok(!q.end, 'её следующий пост — уже без них');
await pg.evaluate(() => { SillyTavern.getContext().chat.pop(); });
await join({ items: [], bd_go: false });
q = await ask();
ok(!q.end, 'пост ни к чему такому не ведёт — тихо');
// «только если» по её просьбе держится и на свайпах
const lifted = await pg.evaluate(async () => { const S = await import('/buduar/store.js'); const p = Object.values(S.get().profiles).find(x => /Bucky/.test(x.name)); return p.base.soft[0].id; });
await mood({ intimOn: true });
await join({ items: [], bd_lift: [lifted], bd_go: true });
ok(/попросили прямо — сейчас можно/.test((await ask()).life) && /попросили прямо — сейчас можно/.test((await ask('swipe')).life), 'её прямая просьба в силе и на свайпах, а не только в первом ответе');
await join({ items: [], bd_lift: [], bd_go: false });

// ── «🌒 раскрыть»: до постели дошёл сам прошлый ответ
await mood({});
q = await ask();
ok(!q.end, 'ответ ушёл без правил: сцена ещё не началась');
await mood({ intimOn: true });
q = await ask('continue');
ok(/\[Правила в сексе/.test(q.end), 'дописать или раскрыть его — уже с правилами');

// ── сторож
const POST = 'Баки целует её. Его ладонь легла на её горло, и она выдохнула. Он шепчет её имя.';
const guard = await pg.evaluate(async (post) => {
    const S = await import('/buduar/store.js');
    const m = window.__mods.find(x => x.id === 'buduar');
    const c = m.chron(1);
    const r = S.get().rules[0];
    m.afterPost(1, { scene: { intim: 2 }, bd: { broke: [{ who: 'Bucky', lim: r.id, q: 'Баки целует её.' }], seen: [], rseen: [], voiced: [] } }, SillyTavern.getContext().chat[1]);
    return { rule: c?.rule || '', input: c?.input || '', post };
}, POST);
ok(/Правила в сексе \(обязаны быть\)/.test(guard.input) && /правило обязано быть/.test(guard.rule), 'Летописец сверяет пост и с правилами');
await pg.waitForTimeout(250);
await pg.evaluate(() => globalThis.Buduar && document.getElementById('bd-dialog')?.open && document.querySelector('[data-bd="close"]')?.click());
await pg.waitForTimeout(350);
const chipText = await pg.innerText('.mes[mesid="1"] .bd-guard');
ok(/пропущено правило: Активное согласие на каждом этапе — Bucky/.test(chipText) && /граница: Удушье/.test(chipText), `чип под постом: ${chipText.replace(/\s+/g, ' ')}`);
await tap('.bd-guard-chip');
{
    const html = await pg.$eval('.mes[mesid="1"] .mes_block', e => e.outerHTML);
    const g = await b.newPage({ viewport: { width: 390, height: 470 }, deviceScaleFactor: 2 });
    await g.setContent(`<html><head><link rel="stylesheet" href="http://127.0.0.1:${srv.address().port}/buduar/style.css"><style>body{margin:0;padding:14px;background:#17121a;color:#ede4df;font:15px -apple-system,sans-serif}</style></head><body><div class="mes" mesid="1">${html}</div></body></html>`);
    await g.waitForTimeout(150);
    await g.screenshot({ path: `${SHOTS}/04-guard.png` });
    await g.close();
}
await pg.evaluate(() => [...document.querySelectorAll('.bd-guard-i')].find(x => /правило/.test(x.innerText)).querySelector('[data-bd="gd-fix"]').click());
await pg.waitForTimeout(300);
ok(await pg.evaluate(() => /пропущено обязательное правило их секса: «Активное согласие на каждом этапе»/.test(window.__fixed?.task || '') && /За Hedy слов и решений не придумывай/.test(window.__fixed?.task || '')), '«Поправить» — переписывает только этот абзац, за Хеди не пишет');

// ── пульт: чип, и в Life тоже
await mood({ intimOn: true });
await pg.evaluate(() => globalThis.Buduar.open('pult'));
await pg.waitForTimeout(500);
ok(/📜 правила · 8/.test(await pg.innerText('.bd-pult-h')), 'в пульте — «📜 правила · 8»');
await shot('05-pult');
await tap('.bd-pult [data-bd="rl-go"]');
await pg.waitForTimeout(300);
ok(await pg.evaluate(() => !!document.querySelector('.bd-sheet [data-bd-new="rules"]')), 'тап по чипу — сразу список');
ok(await pg.evaluate(() => /rl-go/.test(globalThis.Buduar.pultHtml())), 'тот же чип — в Пульте близости Life');
await tap('.bd-sheet .bd-btn.primary');
// ── ⚙
await tap('[data-bd="tab"][data-v="cfg"]');
await pg.uncheck('[data-bd-cfg="rulesOn"]');
q = await ask();
ok(/\[Границы/.test(q.end) && !/Правила в сексе/.test(q.end), '⚙ выключены — молчат, границы на месте');
await pg.check('[data-bd-cfg="rulesOn"]');

ok(!errors.length, `консоль чистая${errors.length ? `: ${errors.slice(0, 4).join(' | ')}` : ''}`);
await b.close();
srv.close();
console.log(fails ? `упало: ${fails}` : 'всё ок', '· снимки:', SHOTS);
process.exit(fails ? 1 : 0);
