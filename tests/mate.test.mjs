// node --test tests/ — 0.6.1: кто с кем (её «у Хеди Сэм», 24.12.2026), родня и возраст.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';
import * as R from '../rcore.js';
import * as M from '../mate.js';

const age = (t) => M.ageOf(`[шапка]\n${t}\nдальше 5 лет`);

test('возраст: строки её карточек читаются верно', () => {
    const T = [
        ['Возраст: 15 (род. 2001)', 15],
        ['Возраст: восемнадцать прожитых лет (род. 2001; пять лет Скачка его не было)', 18],
        ['Current Age: 34', 34], ['Current Age: about 31 (her personal time: she left mid-2020)', 31],
        ['Current Age: Physically mid-30s, chronologically over 100', 30],
        ['Возраст: девяносто семь по календарю (род. 10.03.1917), около тридцати пяти телом', 35],
        ['Возраст: сто лет по документам (род. 04.07.1918), около тридцати четырёх на вид', 34],
        ['Возраст: 26 (род. 1989; старше сестры на двенадцать минут и напоминает об этом)', 26],
        ['Возраст: около полутора тысяч лет; на вид — за тридцать', 30], ['Возраст: больше тысячи лет; выглядит лет на тридцать пять', 35],
        ['Age: ninety-six by the calendar, mid-thirties by the body — decades of cryo between deployments.', 30],
        ['Age: 29 (born 1984 — five years older than Barlova, b. 1989)', 29], ['Age: 95 chronologically; 29 biologically', 29],
        ['Age: late 60s', 60], ['Age: 43 (born 29 May 1970).', 43], ['Возраст: за пятьдесят', 50], ['Возраст: около сорока пяти', 45],
        ['Age note: Chronologically the same age as Hedy Barlow. But Yelena was dusted and lost five years', null],
        ['Родился: 14 марта 1952 года, Москва. В 2024 году ему 72', null],
    ];
    for (const [t, w] of T) assert.equal(age(t), w, t);
});

test('возраст: младше 18 — в любой записи; взрослый с детьми, ростом и «старше на» — взрослый', () => {
    for (const t of ['Возраст: 17', 'age: sixteen', 'Age("15")', '[Age = 12; Height: 5\'2]', '**Возраст:** 14', 'Возраст: шестнадцать', 'Возраст: 17–18', 'Возраст: 8 месяцев', 'Возраст: подросток', 'Age: in her late teens',
        'Age: 16, younger than the others', 'Возраст: 15, младше всех в классе', 'Возраст: 120 лет (выглядит на 14)', 'Age: 21 (but looks 16)', 'Age: 1,500, looks like a teenager']) assert.ok(age(t) !== null && age(t) < 18, `${t} → ${age(t)}`);
    for (const t of ['Возраст: 34, дочери 6 лет', 'Age: 25, looks after her 6-year-old brother', "Age: 32, Height: 5'4\", Appearance: 2 scars", "Age: 32, physically 5'4\"", 'Возраст: 28; внешность: 3 шрама', 'Возраст: 40, внешне моложе на 10 лет', 'Возраст: 19, на три года моложе брата',
        'Возраст: двадцать один', 'Возраст: пять тысяч лет', 'Age: 1 500', 'Возраст: 18+']) assert.ok(age(t) >= 18, `${t} → ${age(t)}`);
    for (const t of ['Возраст: неизвестен', 'Возраст: старше Хеди на пять лет', 'Дочь Морган, 6 лет']) assert.equal(age(t), null, t);
    assert.equal(M.ageOf(''), null);
});

test('возраст: дата рождения на день истории и человек без карточки', () => {
    assert.equal(M.ageAt('10.08.2001', new Date(2016, 4, 1)), 14);
    assert.equal(M.ageAt('2001-08-10', new Date(2024, 11, 24)), 23);
    assert.equal(M.ageAt('14.03', new Date(2024, 11, 24)), null);
    assert.equal(M.ageAt('10.08.2001', null), null);
    assert.equal(M.ageOfNpc({ role: 'дочь Тони и Пеппер, 6 лет' }), 6);
    assert.equal(M.ageOfNpc({ role: 'школьница из Квинса' }), 10);
    assert.equal(M.ageOfNpc({ age: 'около 50', role: 'консьерж' }), 50);
    assert.equal(M.ageOfNpc({ role: 'агент, 5 лет в разведке' }), null);
    assert.equal(M.ageOfNpc(undefined), null);
});

// «Семья» её основного чата и чувства, как их отдаёт Life
const KIN = [['Julia Barlow', 'parent', 'Hedy Barlow'], ['Тони Старк', 'parent', 'Hedy Barlow'], ['Тони Старк', 'spouse', 'Пеппер Поттс'], ['Тони Старк', 'parent', 'Морган'], ['Пеппер Поттс', 'parent', 'Морган'], ['Hedy Barlow', 'sibling', 'Морган'], ['Мэй', 'parent', 'Peter Parker']].map(([a, rel, b]) => ({ a, rel, b }));
const TIES = {
    'Hedy Barlow': [['Bucky Barnes', 100, 100], ['Тони Старк', 30, 100], ['Yelena Belova', 30, 100], ['Peter Parker', 30, 0]],
    'Bucky Barnes': [['Hedy Barlow', 100, 100], ['Тони Старк', 30, 0]], 'Yelena Belova': [['Hedy Barlow', 30, 100]],
    'Тони Старк': [['Hedy Barlow', 30, 100], ['Пеппер Поттс', 30, 100]], 'Герман Вальден': [['Hedy Barlow', 30, 100]], 'Peter Parker': [['Hedy Barlow', 30, 100]],
};
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const world = (o = {}) => ({
    user: 'Hedy Barlow', same,
    people: ['Hedy Barlow', 'Sam Wilson', 'Yelena Belova', 'Тони Старк', 'Bucky Barnes', 'Герман Вальден', 'Гельмут Земо', 'Пеппер Поттс', 'Peter Parker'],
    can: (a, b) => !same(a, b) && !M.isNarrator(a) && !M.isNarrator(b) && M.kinOf(KIN, a, b, same) !== 'kin',
    own: () => '', seen: () => '', spouses: (n) => KIN.filter(l => l.rel === 'spouse' && (same(l.a, n) || same(l.b, n))).map(l => (same(l.a, n) ? l.b : l.a)),
    ties: (n) => (TIES[n] || []).map(([to, desire, love]) => ({ to, desire, love })), romance: () => false, filled: () => false, ...o,
});

test('родня: родитель, брат, мачеха, дядя — не пара; супруги — пара', () => {
    const k = (a, b) => M.kinOf(KIN, a, b, same);
    assert.equal(k('Hedy Barlow', 'Тони Старк'), 'kin');
    assert.equal(k('Hedy Barlow', 'Морган'), 'kin');
    assert.equal(k('Hedy Barlow', 'Пеппер Поттс'), 'kin', 'мачеха');
    assert.equal(k('Тони Старк', 'Пеппер Поттс'), 'spouse');
    assert.equal(k('Hedy Barlow', 'Bucky Barnes'), '');
    const L = [...KIN, { a: 'Говард', rel: 'parent', b: 'Тони Старк' }, { a: 'Говард', rel: 'parent', b: 'Дядя' }];
    assert.equal(M.kinOf(L, 'Hedy Barlow', 'Говард', same), 'kin');
    assert.equal(M.kinOf(L, 'Hedy Barlow', 'Дядя', same), 'kin');
    assert.deepEqual(M.kinNames('[Персонаж: Тони Старк — Весна 2014-го: Железный человек, полгода как знает, что Хеди Барлоу — его дочь]'), ['Хеди Барлоу']);
    assert.deepEqual(M.kinNames('[Персонаж: Тони Старк, с лета 2018-го: вернулся из космоса, отец Хеди Барлоу]'), ['Хеди Барлоу']);
    assert.deepEqual(M.kinNames('[Персонаж: Баки Барнс — сержант; любит Хеди Барлоу, дочь Старка он уважает]'), ['Старка']);
});

test('пары её основного чата: Хеди — Баки, Тони — Пеппер, остальные сами по себе', () => {
    const I = world();
    const pair = Object.fromEntries(I.people.map(n => [n, M.pickMate(n, I).name]));
    assert.deepEqual(pair, { 'Hedy Barlow': 'Bucky Barnes', 'Sam Wilson': '', 'Yelena Belova': '', 'Тони Старк': 'Пеппер Поттс', 'Bucky Barnes': 'Hedy Barlow', 'Герман Вальден': '', 'Гельмут Земо': '', 'Пеппер Поттс': 'Тони Старк', 'Peter Parker': '' });
    assert.deepEqual(M.pickMate('Hedy Barlow', I), { name: 'Bucky Barnes', why: 'desire', n: 100 });
    assert.equal(M.pickMate('Sam Wilson', world({ romance: (n) => n === 'Sam Wilson' })).name, 'Hedy Barlow', 'романтику «с ней» она заполнила Сэму сама');
});

test('новый чат: чувств ещё нет — Рассказчик и отец в пару не лезут, пара эпохи помнится', () => {
    const fresh = { ties: () => [], spouses: () => [] };
    const y13 = world({ ...fresh, people: ['Hedy Barlow', 'Winter Soldier', 'Тони Старк', 'Steve Rogers'] });
    assert.equal(M.pickMate('Hedy Barlow', y13).name, '', 'не знаю — так и говорю');
    assert.equal(M.pickMate('Steve Rogers', y13).name, 'Hedy Barlow', 'её пара неизвестна — у остальных пока она');
    assert.equal(M.pickMate('Тони Старк', y13).name, '', 'кроме отца');
    assert.deepEqual(M.pickMate('Hedy Barlow', { ...y13, seen: () => 'Bucky Barnes' }), { name: 'Bucky Barnes', why: 'seen' });
    assert.deepEqual(M.pickMate('Hedy Barlow', { ...y13, filled: (n) => n === 'Steve Rogers' }), { name: 'Steve Rogers', why: 'filled' });
    assert.equal(M.pickMate('Hedy Barlow', world({ ...fresh, people: ['Hedy Barlow', 'Bucky Barnes'] })).why, 'only');
    assert.deepEqual(M.pickMate('Локи', world({ ...fresh, people: ['Hedy Barlow', 'Локи'], seen: (n) => (n === 'Hedy Barlow' ? 'Bucky Barnes' : '') })), { name: 'Hedy Barlow', why: 'only' }, 'вдвоём — он с ней, хоть её пара эпохи и другой');
    assert.equal(M.pickMate('Hedy Barlow', world({ ...fresh, people: ['Hedy Barlow', 'Тони Старк'] })).name, '', 'вдвоём с отцом — не пара');
    assert.ok(M.isNarrator('Рассказчик 2014') && M.isNarrator('Мнемозина') && !M.isNarrator('Bucky Barnes') && !M.isNarrator('Мастерс'));
});

test('её выбор главнее Life — и второму он пара', () => {
    const own = (o) => world({ own: (n) => o[n] || '' });
    assert.deepEqual(M.pickMate('Hedy Barlow', own({ 'Hedy Barlow': 'Sam Wilson' })), { name: 'Sam Wilson', why: 'own' });
    assert.deepEqual(M.pickMate('Sam Wilson', own({ 'Hedy Barlow': 'Sam Wilson' })), { name: 'Hedy Barlow', why: 'back' });
    assert.deepEqual(M.pickMate('Hedy Barlow', own({ 'Hedy Barlow': '-' })), { name: '', why: 'none' });
});

const hedy = () => {
    const p = C.newProfile('Hedy Barlow', 'Hedy Barlow');
    p.base.words.call = 'по имени, коротко; ласковых имён Сэму не даёт';
    p.base.after = 'Рядом, в тепле, чай вместо виски';
    p.kinks.push(C.fixKink({ name: 'Похвала', text: 'Верит Сэму на слово, когда он хвалит', ex: ['«Сэм», — выдохнула она.'], src: 'card' }));
    p.romance.base.words.call = 'Уилсон';
    p.romance.melts.push({ id: 'm1', t: 'тишина' });
    return p;
};

test('переписать под настоящую пару: только то, что вернула модель; вернуть — тоже только это', () => {
    const p = hedy();
    const slots = M.textSlots(p);
    assert.deepEqual(slots.map(s => s.t), ['по имени, коротко; ласковых имён Сэму не даёт', 'Рядом, в тепле, чай вместо виски', 'Верит Сэму на слово, когда он хвалит', '«Сэм», — выдохнула она.', 'Уилсон', 'тишина']);
    const [sys, usr] = M.retargetMessages({ who: 'Hedy Barlow', from: 'Sam Wilson', to: 'Bucky Barnes', slots, about: 'Карточка' }).map(m => m.content);
    assert.ok(/не того человека — Sam Wilson\. На самом деле пара — Bucky Barnes/.test(sys) && /совершеннолетние/.test(sys) && /\n1\. \[как зовёт пару, в постели\] по имени/.test(usr) && /\n6\. \[что растапливает\] тишина/.test(usr));
    const list = M.applyRetarget(slots, { lines: [{ n: 1, t: '[как зовёт пару, в постели] «Баки»; «Джеймс» — всерьёз' }, { n: 3, t: '3. Верит Баки на слово' }, { n: 2, t: 'Рядом, в тепле, чай вместо виски' }, { n: 5, t: '' }, { n: 77, t: 'мимо' }, { n: 1, t: 'дважды' }, 'мусор'] });
    assert.equal(list.length, 2);
    assert.equal(p.base.words.call, '«Баки»; «Джеймс» — всерьёз');
    assert.equal(p.kinks[0].text, 'Верит Баки на слово');
    assert.equal(p.romance.base.words.call, 'Уилсон');
    p.kinks[0].text = 'своими словами';
    assert.equal(M.undoRetarget(list), 1, 'что правила сама — не трогаю');
    assert.equal(p.base.words.call, 'по имени, коротко; ласковых имён Сэму не даёт');
    assert.equal(p.kinks[0].text, 'своими словами');
    assert.ok(M.madeByModel(p) && !M.madeByModel(C.newProfile('x', 'x')));
    assert.deepEqual(M.applyRetarget(slots, null), []);
});

test('ступени «с Сэмом» отходят настоящей паре, её собственные — не трогаются', () => {
    const p = hedy();
    p.kinks[0].with = { 'sam wilson': 'once' };
    p.kinks[0].seenWith = { 'sam wilson': 2 };
    p.kinks.push(C.fixKink({ name: 'Танец', with: { 'sam wilson': 'once', 'bucky barnes': 'usual' }, seenWith: { 'sam wilson': 1, 'bucky barnes': 4 } }));
    M.moveSteps(p, 'Sam Wilson', 'Bucky Barnes');
    assert.deepEqual([p.kinks[0].with, p.kinks[0].seenWith], [{ 'bucky barnes': 'once' }, { 'bucky barnes': 2 }]);
    assert.deepEqual([p.kinks[1].with, p.kinks[1].seenWith], [{ 'bucky barnes': 'usual' }, { 'bucky barnes': 4 }]);
    assert.equal(C.withStatus(p.kinks[0], 'Bucky Barnes'), 'once');
});

test('собран до 0.6.1 — видно по файлу; новый профиль и правка руками «под того» не считаются', () => {
    const old = { base: { words: { call: 'по имени' } }, kinks: [] };
    assert.equal(C.fixProfile(old, 'k', 'K').pre, true);
    assert.equal(C.fixProfile({ kinks: [{ name: 'Похвала', src: 'card' }] }, 'k', 'K').pre, true);
    assert.equal(C.fixProfile({ kinks: [{ name: 'Похвала' }] }, 'k', 'K').pre, false, 'заполняла сама');
    const p = C.newProfile('k', 'K');
    assert.equal(p.pre, false);
    p.base.words.call = '«Баки»';
    assert.equal(C.fixProfile(JSON.parse(JSON.stringify(p)), 'k', 'K').pre, false, 'вписала сама уже в новой');
    assert.equal(C.fixProfile(JSON.parse(JSON.stringify(C.fixProfile(old, 'k', 'K'))), 'k', 'K').pre, true, 'и после записи в файл помнится');
});

test('пара и «под кого собрано» — в профиле; копия в другую эпоху пару не несёт', () => {
    const p = C.fixProfile({ mate: 'Bucky Barnes', mateSeen: 'Bucky Barnes', forWho: 'Sam Wilson', minor: true }, 'k', 'K');
    assert.deepEqual([p.mate, p.mateSeen, p.forWho, p.minor], ['Bucky Barnes', 'Bucky Barnes', 'Sam Wilson', true]);
    const c = C.copyProfile(p, 'k@x', 'K');
    assert.deepEqual([c.mate, c.mateSeen, c.forWho, c.minor], ['', '', 'Sam Wilson', false]);
    assert.deepEqual(C.fixData({ profiles: {}, kin: [] }).kin, {});
});

test('пары в сцене нет: её тайное желание и «что любит получать» молчат, границы — нет', () => {
    const h = hedy();
    h.wishes.push({ id: 'w1', t: 'танец без музыки', hidden: true, voiced: false, mes: null });
    const say = (together) => C.buildPrompt({ people: [{ key: h.key, name: h.name, user: true, p: h, partner: { name: 'Bucky Barnes', p: null }, together }], mood: {}, settings: { wishChance: 100, outside: false }, rng: () => 0, userName: 'Hedy Barlow' }).life;
    assert.ok(/танец без музыки/.test(say(true)) && !/танец без музыки/.test(say(false)));
    R.rAddLimit(h, 'voice');
    R.rAddFromCatalog(h, R.RCARDS?.[0]?.id || 'letters', { chance: 100 });
    h.romance.cards.push(R.fixRCard({ name: 'Танцы на кухне', when: ['day'], chance: 100, role: 'gets' }));
    const rom = (together) => R.buildRomance({ people: [{ key: h.key, name: h.name, user: true, p: h, partner: { name: 'Bucky Barnes', p: null }, together }], mood: {}, settings: { romOn: true, romMax: 2, romDay: 100 }, rng: () => 0, userName: 'Hedy Barlow' });
    assert.ok(/НИКОГДА/.test(rom(true).end) && /НИКОГДА/.test(rom(false).end));
    assert.ok(/Танцы на кухне/.test(rom(true).life), rom(true).life);
    assert.equal(rom(false).life, '');
    const cards = (together) => R.rGuardInput([{ name: h.name, p: h, partner: { name: 'Bucky Barnes' }, together }]).cards.join();
    assert.ok(/Танцы на кухне/.test(cards(true)) && !/Танцы на кухне/.test(cards(false)));
});
