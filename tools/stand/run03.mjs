// Стенд 0.3 (её вопрос 11.12 «Не забудь что у нас пульты есть. Там Нико никого не дублирует?»): вайбы горят по Life
// («Внутри» и «Поведение на сцену»), своих режимов, вопроса Летописцу, строки под постом и плавающей 🌹 нет; «🌐 Общее»
// переезжает в Life → Правила сцены; «в постели» из Life «Внутри» — в основу. Плюс всё из 0.2: лимит, все профили, теги,
// файлы, Character Chemistry, журнал поста (свайп и удаление откатывают), «Что записал пост».
// node tools/stand/run03.mjs [папка снимков]   (клоны рядом: /home/claude/{buduar,shkaf,life}, Chrome, playwright)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const TOOLS = process.env.NODE_TOOLS || '/opt/npm-tools/node_modules';
const { chromium } = require(`${TOOLS}/playwright`);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const SHOTS = process.argv[2] || '/tmp/stand-bd03';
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
// данные 0.2 в браузере: своё «🌐 Общее» и свой режим с условием — 0.3 должен перенести и переложить на Life
await pg.addInitScript(() => {
    if (sessionStorage.getItem('bd-seeded')) return;
    sessionStorage.setItem('bd-seeded', '1');
    localStorage.setItem('buduar_backup_v1', JSON.stringify({ v: 2, profiles: {}, fantasies: [], tags: [],
        modes: [{ id: 'flirt', name: 'Флирт', ico: '😏', cond: 'x', auto: true }, { id: 'spark', name: 'Искра', ico: '🔥', cond: 'y', auto: true }, { id: 'mold00001', name: 'Скучает', ico: '🌙', cond: 'тоскует по ней в разлуке', auto: true }],
        common: [{ id: 'c1', name: 'Деталь звука', text: 'в каждом ответе — один звук дома к месту', chance: 60, power: 2, phases: [], modes: [], on: true }, { id: 'c2', name: 'Тягуче', text: 'медленно, никуда не торопиться', chance: 100, power: 4, phases: ['fore', 'act'], modes: [], on: true }] }));
});
await pg.goto(url);
await pg.waitForFunction('window.__ready === true', null, { timeout: 15000 });

const mod = () => pg.evaluate(() => !!window.__mods.find(x => x.id === 'buduar'));
ok(await mod(), 'Будуар подключился к мосту Life');
const P = (expr) => pg.evaluate(`(async () => { const S = await import('/buduar/store.js'); const U = await import('/buduar/ui.js'); const C = await import('/buduar/core.js'); const d = S.get(); return (${expr}); })()`);
const shot = (n) => pg.screenshot({ path: `${SHOTS}/${n}.png` });
const change = (sel, v) => pg.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
const tap = async (sel) => { await pg.click(sel); await pg.waitForTimeout(160); };
const prompt = () => pg.evaluate(() => { const m = window.__mods.find(x => x.id === 'buduar'); return { life: m.prompt('normal'), end: window.__prompts.zzz_life_zz_buduar || '' }; });
const life = (who, st, beh) => pg.evaluate(([w, s0, b0]) => { window.__lifeState[w] = s0 ? { id: s0 } : null; window.__lifeBeh[w] = b0 || {}; }, [who, st, beh]);

// ── загрузка: 0.2 → 0.3
await pg.waitForFunction(() => import('/buduar/store.js').then(S => S.isReady()), null, { timeout: 5000 });
await pg.waitForTimeout(300);
const mig = await P("({ common: d.common.length, modes: d.modes.map(m => [m.id, m.life.join(','), 'cond' in m]), rules: window.__rules })");
ok(mig.common === 0 && mig.rules.length === 2, `🌐 Общее 0.2 переехало в Life → Правила сцены: ${mig.rules.map(r => r.name).join(', ')}`);
const r1 = mig.rules.find(r => r.name === 'Деталь звука');
const r2 = mig.rules.find(r => r.name === 'Тягуче');
ok(r1?.always === true && r1.chance === 60 && r1.prio === 1 && r1.src === 'buduar' && r2?.always === false && r2.when === 'в сцене близости: прелюдия или секс' && r2.chance === 100 && r2.prio === 3, 'правила: «всегда» с шансом 60 и «когда: прелюдия или секс» — шанс и сила при них');
ok(await pg.evaluate(() => window.__toasts.some(([, h]) => /Общее переехало в Life → Правила сцены: 2/.test(h))), 'тост о переезде');
ok(JSON.stringify(mig.modes) === JSON.stringify([['flirt', 'st:playful,beh:flirt,beh:tease', false], ['spark', 'st:aroused,beh:desire', false], ['mold00001', 'st:sad,beh:needy', false]]), `вайбы: заводские — на Life, свой «Скучает» — по словам на «тоскует, тянется» (${JSON.stringify(mig.modes)})`);

// сцена — вне постели
await pg.evaluate(() => { LifeBridge.api.chatMeta().heat = {}; window.__mood = { intimOn: false, intimLevel: 0, tone: '', toneManual: '', bondOn: false }; });
await pg.evaluate(() => globalThis.Buduar.open('passion', 'Bucky Barnes'));
await pg.waitForTimeout(700);
await P("(() => { U.prof('Hedy Barlow'); const p = U.prof('Bucky Barnes'); C.applyPreset(p, 'gentle'); C.addFromCatalog(p, 'tease', { chance: 100 }); C.addFromCatalog(p, 'praise', { chance: 100 }); C.addFromCatalog(p, 'whisper', { chance: 30, state: 'fantasy' }); S.save(true); U.render(); return true; })()");
await pg.waitForTimeout(200);
const tabs = await pg.$$eval('.bd-tab', els => els.map(e => e.innerText.trim()));
// 0.4: «💗 Нежность» выросла в своё крыло (переключатель 🔥/💗) — у страсти шесть вкладок
ok(tabs.length === 6 && !tabs.some(t => /Общее|Нежность/.test(t)) && tabs.includes('📚'), `вкладки: ${tabs.join(' · ')} — «🌐 Общее» ушло в Life, 💗 — своим крылом`);

// ── профиль: лимит, тег, 🔕
await tap('[data-bd="prof-tog"]');
await tap('[data-bd="p-max"][data-v="1"]');
answers.push('40-е');
await tap('[data-bd="tag-new"][data-for="p"]');
const pr = await P("({ max: d.profiles['Bucky Barnes'].max, tags: d.profiles['Bucky Barnes'].tags.map(id => d.tags.find(t => t.id === id)?.name) })");
ok(pr.max === 1 && pr.tags.includes('40-е'), `профиль: за ответ ${pr.max}, теги ${pr.tags.join(',')}`);
ok(/🔕 Без Будуара в этом чате/.test(await pg.innerText('.bd-prof')) && !/Молчать/.test(await pg.innerText('.bd-prof')), '🔕 — «Без Будуара в этом чате», не «молчать» (молчит — это у группы Life)');
await shot('20-prof');

// ── 🎭 вайбы: горят по Life
let mc = await pg.innerText('.bd-body');
ok(/🎭 Вайбы/.test(mc) && /Флирт/.test(mc) && /Искра/.test(mc) && /Сейчас по Life: ничего/.test(mc) && !/Режимы/.test(mc), 'карточка «🎭 Вайбы»: сейчас по Life — ничего');
await life('Bucky Barnes', 'playful', {});
await P('(U.render(), true)');
mc = await pg.innerText('.bd-body');
ok(/Сейчас по Life: игрив → 😏 Флирт/.test(mc) && (await pg.$$('.bd-mode-row.lit')).length === 1, 'Life «Внутри»: игрив → горит 😏 Флирт');
await tap('[data-bd="mode-open"][data-v="flirt"]');
await pg.waitForSelector('.bd-sheet-host.in');
const sheetT = await pg.innerText('.bd-sheet');
ok(/Горит, когда в Life/.test(sheetT) && /Внутри — состояние/.test(sheetT) && /Поведение — искра/.test(sheetT) && !/Летописец включает сам|Когда включается/.test(sheetT), 'лист вайба: чипы Life (состояния и поведение), без своего условия и «Летописец включает»');
const lit = await pg.$$eval('[data-bd="mode-life"].on', els => els.map(e => e.dataset.v));
ok(JSON.stringify(lit.sort()) === JSON.stringify(['beh:flirt', 'beh:tease', 'st:playful']), `флирт горит на: ${lit.join(', ')}`);
await change('[data-bd-mnote="note"]', 'подкалывает её по-бруклински, улыбается краем рта, зовёт «куколка»');
await pg.locator('[data-bd="mode-kink"]', { hasText: 'Дразнить долго' }).click();
await pg.waitForTimeout(200);
const fl = await P("({ note: d.profiles['Bucky Barnes'].modeNotes.flirt?.note, bound: d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'tease').modes })");
ok(/по-бруклински/.test(fl.note || '') && fl.bound.includes('flirt'), 'флирт: «как у него» записано, «Дразнить долго» привязан');
await shot('21-vibe-sheet');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');
await tap('[data-bd="mode-new"]');
await pg.waitForSelector('.bd-sheet-host.in');
await change('[data-bd-mode="name"]', 'Ревнует');
await tap('[data-bd="mode-ico"][data-v="😤"]');
await tap('[data-bd="mode-create"]');
ok(await pg.evaluate(() => window.__toasts.some(([, h]) => /Отметь, на что в Life он загорается/.test(h))), 'без сигнала Life свой вайб не заводится — подсказка');
await tap('[data-bd="mode-life"][data-v="beh:jealous"]');
await tap('[data-bd="mode-create"]');
const jm = await P("d.modes.find(m => m.name === 'Ревнует')");
ok(!!jm && jm.ico === '😤' && JSON.stringify(jm.life) === '["beh:jealous"]' && /У Bucky/.test(await pg.innerText('.bd-sheet')), 'свой вайб «😤 Ревнует» на «ревнует» из Поведения на сцену; лист — уже про Bucky');
await change('[data-bd-mnote="note"]', 'держится ближе, ладонь ей на поясницу, на соперника — ровный холодный взгляд');
await shot('22-vibe-new');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');

// ── пульт: вайб только видно, ставит Life
await tap('[data-bd="tab"][data-v="pult"]');
ok(!(await pg.$('[data-bd="m-set"]')), 'в пульте нет своих «🤖 Авто / 🔒» — это делает Life');
let vr = await pg.innerText('.bd-vibe');
ok(/😏 Флирт/.test(vr) && /Life: игрив/.test(vr), `пульт: ${vr.replace(/\s+/g, ' ')}`);
let out = await prompt();
ok(/Будуар — Bucky сейчас: флирт\. как это у него: флирт — подкалывает её по-бруклински/.test(out.life) && /Дразнить долго/.test(out.life), 'заметка: только его — «как у него» и фетиш к вайбу');
ok(!/контекст, а не цель|задано игроком|игривое или/.test(out.life), 'состояние модели говорит Life — Будуар его не пересказывает');
await life('Bucky Barnes', null, { jealous: 2 });
await P('(U.render(), true)');
vr = await pg.innerText('.bd-vibe');
ok(/😤 Ревнует/.test(vr) && /Life: ревнует/.test(vr), 'Пульт мастера → «Поведение на сцену: ревнует» — горит 😤 Ревнует');
out = await prompt();
ok(/Bucky сейчас: ревнует\. как это у него: ревнует — держится ближе/.test(out.life) && !/флирт/.test(out.life), 'заметка — «ревнует», флирта нет');
await life('Bucky Barnes', null, {});
await P('(U.render(), true)');
ok(/◦ без вайба/.test(await pg.innerText('.bd-vibe')), 'Life молчит — вайба нет');
out = await prompt();
ok(!/сейчас:/.test(out.life), 'и в заметке — ни слова');
await shot('23-pult-vibes');
await life('Bucky Barnes', 'playful', {});

// ── Летописец: своего вопроса больше нет; «что ушло» — в «Что записал пост»
const ch = await pg.evaluate(() => window.__mods.find(x => x.id === 'buduar').chron(1));
ok(!ch || (!/"mode"/.test(ch.key || '') && !/Режимы/.test(ch.input || '')), 'Летописцу — только сторож, без вопроса про режимы');
await prompt();
await pg.evaluate(() => window.__emit('MESSAGE_RECEIVED', 1, 'normal'));
const ind = await P("U.chat().ind[1]?.[0]");
ok(!!ind && ind.picks.some(x => x.name === 'Дразнить долго' && x.mode === 'flirt') && JSON.stringify(ind.modes['Bucky Barnes']) === '["flirt"]', 'что ушло модели — записано к посту и свайпу');
const wid = await P("d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'whisper').id");
await pg.evaluate((k) => window.__mods.find(x => x.id === 'buduar').afterPost(1, { bd: { broke: [], seen: [{ who: 'Bucky Barnes', k }], voiced: [], mode: { Bucky: 'spark' } } }, SillyTavern.getContext().chat[1]), wid);
await pg.waitForTimeout(250);
ok((await P("U.chat().mode")) === undefined, 'поле mode из ответа Летописца ничего не заводит');
ok((await P("C.withStatus(d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'whisper'), 'Hedy Barlow')")) === 'once', 'ступень: шёпот — впервые');
ok(!(await pg.$('.mes .bd-ind')), 'под постом своей строки нет (у Life — свои чипы)');
const recs = await pg.evaluate(() => window.__recs.flatMap(f => f(1)).map(r => r.t));
ok(recs.some(t => /ушло модели: Bucky — Дразнить долго/.test(t)) && recs.some(t => /Bucky: Флирт \(по Life\) — модель знала/.test(t)) && recs.some(t => /впервые: Шёпот/.test(t)), `«Что записал пост»: ${recs.length} строк Будуара`);

// ── свайп и удаление откатывают ступени
await pg.evaluate(() => { const m = SillyTavern.getContext().chat[1]; m.swipes = [m.mes, 'Он отводит взгляд и молчит.']; m.swipe_id = 1; m.mes = m.swipes[1]; window.__emit('MESSAGE_SWIPED', 1); });
await pg.waitForTimeout(150);
ok((await P("C.withStatus(d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'whisper'), 'Hedy Barlow')")) === 'never', 'свайп на другой вариант — ступень как до поста');
await pg.evaluate(() => { const m = SillyTavern.getContext().chat[1]; m.swipe_id = 0; m.mes = m.swipes[0]; window.__emit('MESSAGE_SWIPED', 1); });
await pg.waitForTimeout(150);
ok((await P("C.withStatus(d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'whisper'), 'Hedy Barlow')")) === 'once', 'свайп обратно — ступень поста вернулась');
await pg.evaluate(() => { window.__saved = SillyTavern.getContext().chat.pop(); window.__emit('MESSAGE_DELETED', 1); });
await pg.waitForTimeout(250);
const afterDel = await P("({ s: C.withStatus(d.profiles['Bucky Barnes'].kinks.find(k => k.k === 'whisper'), 'Hedy Barlow'), log: Object.keys(U.chat().log).length, ind: Object.keys(U.chat().ind).length })");
ok(afterDel.s === 'never' && afterDel.log === 0 && afterDel.ind === 0, 'удалили пост — откат и записи ушли');
await pg.evaluate(() => { SillyTavern.getContext().chat.push(window.__saved); });

// ── 🔕 в пульте
await tap('[data-bd="tab"][data-v="pult"]');
await tap('.bd-pult-p [data-bd="p-mute"]');
out = await prompt();
ok((await P("U.chat().mute")).includes('Bucky Barnes') && !/Bucky сейчас/.test(out.life) && /🔕 без Будуара/.test(await pg.innerText('.bd-pult')), '🔕 без Будуара — ему ничего, кроме границ');
await tap('.bd-pult-p [data-bd="p-mute"]');

// ── «в постели» из Life «Внутри» → основа
await pg.evaluate(() => globalThis.Buduar.open('passion', 'Bucky Barnes'));
await pg.waitForTimeout(250);
ok(await pg.evaluate(() => globalThis.Buduar.owns('bed', 'Bucky Barnes')) === true && await pg.evaluate(() => globalThis.Buduar.owns('bed', 'Natasha Romanoff')) === false, 'owns(bed): у Баки основа есть — Life «Внутри» свою строку не шлёт; у Наташи профиля нет — шлёт');
await tap('[data-bd="move-open"]');
await pg.waitForSelector('.bd-sheet-host.in');
ok(/грубо прижимает к стене/.test(await pg.innerText('.bd-sheet')), '«Перенести»: строки «в постели» из Life «Внутри»');
await shot('24-move-life-bed');
await tap('[data-bd="life-bed"][data-v="Bucky Barnes"]');
const note = await P("d.profiles['Bucky Barnes'].base.note");
ok(/грубо прижимает к стене; любит, когда она командует/.test(note), `в основу: ${note}`);
await tap('[data-bd="life-bed"][data-v="Bucky Barnes"]');
ok((await P("d.profiles['Bucky Barnes'].base.note")) === note, 'второй раз — без дублей');
await tap('.bd-sheet-host [data-bd="sheet-close"] >> nth=1');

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
const cc = await P("({ k: d.profiles['Bucky Barnes'].kinks.filter(k => k.src === 'ccm').map(k => [k.name, k.modes.map(id => d.modes.find(m => m.id === id)?.name).join('+'), k.phases.join('+'), k.power, k.on]), mode: d.modes.find(m => m.name === 'Скучает'), common: d.common.length, rules: window.__rules.map(r => [r.name, r.always, r.chance, r.src]) })");
ok(cc.k.length === 5, `перенесено фетишей: ${cc.k.map(x => x[0]).join(', ')}`);
ok(cc.k.some(x => x[0] === 'Бруклинский флирт' && x[1] === 'Флирт' && x[3] === 4) && cc.k.some(x => x[0] === 'Тише' && x[4] === false) && cc.k.some(x => x[0] === 'Вода и плед' && x[2] === 'after'), 'Flirt → флирт (8→4), выключенный — на паузе, Aftercare → после');
ok(cc.mode?.ico === '🌙' && cc.mode.id === 'mold00001' && cc.k.some(x => x[0] === 'Письма' && x[1] === 'Скучает'), 'свой режим «Скучает» — тот же вайб (по имени), промпт к нему привязан');
ok(cc.common === 0 && cc.rules.some(r => r[0] === 'Деталь запаха' && r[1] === true && r[2] === 60 && r[3] === 'ccm'), 'общие промпты → Life → Правила сцены («всегда», шанс 60)');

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

// ── ⚙: новых выключателей 0.2 нет, плавающей 🌹 нет
await tap('[data-bd="tab"][data-v="cfg"]');
const cfgText = await pg.innerText('.bd-body');
ok(['Вайбы включены', 'честно поровну', 'Правила сцены'].every(t => cfgText.includes(t)) && !['Меняет Летописец', 'Общие заметки уходят', 'Смена режима', 'Что выпало на кубике', 'Кнопка на экране'].some(t => cfgText.includes(t)), 'в ⚙: вайбы и куда ушло общее; выключателей 0.2 (Летописец, общее, строка под постом, 🌹) нет');
ok(!('fab' in (await pg.evaluate(() => SillyTavern.getContext().extensionSettings.buduar))), 'настройки 0.2 убраны');
await shot('33-cfg');
await tap('[data-bd="close"]');
await pg.waitForTimeout(300);
ok(!(await pg.$('#bd-fab')), 'плавающей 🌹 нет — у Life своя кнопка и плитка');
ok(await pg.evaluate(() => typeof globalThis.Buduar.setMode === 'undefined' && typeof globalThis.Buduar.vibesOf === 'function'), 'наружу: vibesOf вместо setMode');

ok(!errors.length, `консоль чистая${errors.length ? `: ${errors.slice(0, 4).join(' | ')}` : ''}`);
await b.close();
srv.close();
console.log(fails ? `упало: ${fails}` : 'всё ок', '· снимки:', SHOTS);
process.exit(fails ? 1 : 0);
