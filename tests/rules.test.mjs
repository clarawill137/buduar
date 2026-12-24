// node --test tests/ — 0.6: правила в сексе (её «кроме границ нужен еще список обязательных „правил в сексе“», 24.12.2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';
import * as RL from '../rules.js';

const mk = (name, f) => { const p = C.newProfile(name, name); f?.(p); return p; };
const whoOf = (t) => ({ 'баки': 'Bucky Barnes', bucky: 'Bucky Barnes', 'хеди': 'Hedy Barlow', hedy: 'Hedy Barlow' }[t.toLowerCase()] || '');
const parse = (t) => RL.parseRules(t, { whoOf });
const texts = (t) => parse(t).map(r => r.t);
const full = (l) => l.map(r => [r.sec, r.who.join('+'), r.when.join('+'), r.on ? '' : '⏸', r.t].filter(Boolean).join(' | '));

test('список как есть: строками, номерами, тире, одной строкой — каждая строка правило', () => {
    const want = ['Активное согласие на каждом этапе', 'Стоп — значит стоп', 'После — вода и плед'];
    assert.deepEqual(texts(want.join('\n')), want);
    assert.deepEqual(texts(want.join('\n\n')), want);
    assert.deepEqual(texts(want.map((t, i) => `${i + 1}. ${t}`).join('\n')), want);
    assert.deepEqual(texts(want.map((t, i) => `${i + 1}) ${t}`).join('\n')), want);
    assert.deepEqual(texts(want.map((t, i) => `${i + 1} ${t}`).join('\n')), want, 'номера без точки');
    assert.deepEqual(texts(want.map((t, i) => `${i + 1}️⃣ ${t}`).join('\n')), want);
    for (const b of ['- ', '— ', '• ', '* ', '✅ ', '-', '- [ ] ']) assert.deepEqual(texts(want.map(t => b + t).join('\n')), want, `маркер «${b}»`);
    assert.deepEqual(texts('1. согласие 2. стоп-слово 3. вода после'), ['согласие', 'стоп-слово', 'вода после'], 'слиплось в строку');
    assert.deepEqual(texts('**Согласие** — на каждом этапе'), ['Согласие — на каждом этапе']);
    assert.deepEqual(texts('\n \n—\n'), []);
});

test('ни одно правило не теряется: числа, имена и слово «правила» внутри — не разметка', () => {
    const list = ['Правила можно обсуждать в любой момент', '2 сжатия — стоп', '18+, оба взрослые', '1.5 часа никуда не торопиться', 'Хеди и Баки оба говорят «да»', 'Баки спрашивает, прежде чем коснуться шеи', '🔥 дразнить можно, давить нельзя'];
    assert.deepEqual(texts(list.join('\n')), list);
    assert.deepEqual(texts(list.map((t, i) => `${i + 1}. ${t}`).join('\n')), list);
});

test('заголовки: когда, чьё, свой раздел; «всегда» — снова на всех', () => {
    assert.deepEqual(full(parse('Правила в сексе:\n— согласие\n\nДо:\n— спросить, чего хочет\n\nПосле секса\n— вода\n\nБаки, после:\n— не вскакивать\n\nХеди и Баки:\n— говорить «да» вслух\n\nБезопасность:\n— презерватив\n\nВсегда:\n— стоп-слово')),
        ['согласие', 'fore | спросить, чего хочет', 'after | вода', 'Bucky Barnes | after | не вскакивать', 'Hedy Barlow+Bucky Barnes | говорить «да» вслух', 'Безопасность | презерватив', 'стоп-слово']);
    assert.deepEqual(full(parse('Список правил Хеди и Баки\n1. Согласие\n2. Стоп')), ['Согласие', 'Стоп'], 'название списка — не раздел и не «чьё»');
});

test('подпункты и строки-продолжения — к своему пункту', () => {
    assert.deepEqual(texts('1. Согласие на каждом этапе\n   - спросить словами\n   - дождаться ответа\n2. Вода'), ['Согласие на каждом этапе: спросить словами; дождаться ответа', 'Вода']);
    assert.deepEqual(texts('Согласие\n- спросить\n- дождаться\nБезопасность\n- презерватив'), ['Согласие: спросить; дождаться', 'Безопасность: презерватив']);
    assert.deepEqual(texts('1. Согласие.\nБаки всегда спрашивает,\nпрежде чем идти дальше.\n2. Вода'), ['Согласие. Баки всегда спрашивает, прежде чем идти дальше.', 'Вода']);
});

test('правка списком: текст → правила → текст не меняет ничего; id и пауза остаются', () => {
    const src = parse('Согласие на каждом этапе\n⏸ Стоп-слово «Гувер»\n\nПосле:\nВода, плед\n\nБаки:\nСвоё «подожди» говорит вслух');
    assert.deepEqual(full(src), ['Согласие на каждом этапе', '⏸ | Стоп-слово «Гувер»', 'after | Вода, плед', 'Bucky Barnes | Своё «подожди» говорит вслух']);
    const text = RL.rulesToText(src);
    const same = RL.applyRulesList(src, parse(text));
    assert.deepEqual(same.map(r => [r.id, r.t, r.on, r.who, r.when]), src.map(r => [r.id, r.t, r.on, r.who, r.when]));
    const edited = RL.applyRulesList(src, parse(text.replace('Согласие на каждом этапе', 'Активное согласие на каждом этапе').replace('⏸ ', '')));
    assert.equal(edited[0].id, src[0].id, 'чуть переписала — то же правило');
    assert.equal(edited[1].on, true, 'сняла ⏸ — снова в силе');
    const data = C.emptyData();
    assert.equal(RL.addRules(data, src), 4);
    assert.equal(RL.addRules(data, parse('Согласие на каждом этапе\nНовое')), 1, 'повтор мимо');
});

const bucky = () => mk('Bucky Barnes', p => { C.addLimit(p, 'choke'); p.kinks.push(C.fixKink({ name: 'Похвала', chance: 100, phases: ['act'] })); });
const pair = (b, h) => [{ key: b.key, name: b.name, p: b, partner: { name: h.name, p: h } }, { key: h.key, name: h.name, user: true, p: h, partner: { name: b.name, p: b } }];
const act = { mood: { intimOn: true }, heat: { live: true, phase: 'act' } };

test('модели: в сексе — все, что в силе; вне — ничего; ведёт к сексу её пост — уже в этот ответ, вместе с границами', () => {
    const rules = parse('Согласие на каждом этапе — {{char}} спрашивает {{user}}\n⏸ На паузе\nПосле:\nВода\nНаташа:\nне про неё');
    rules.push(RL.fixRule({ t: 'правило Сэма', who: ['Sam Wilson'] }));
    const I = { people: pair(bucky(), mk('Hedy Barlow')), rules, userName: 'Hedy Barlow', settings: { outsideChance: 0 }, rng: () => 0.5 };
    const hot = C.buildPrompt({ ...I, ...act, scene: {} });
    assert.equal(hot.rules.n, 3);
    assert.match(hot.rules.text, /обязательны всю сцену/);
    assert.match(hot.rules.text, /1\. Согласие на каждом этапе — Bucky спрашивает Hedy\n/);
    assert.match(hot.rules.text, /После:\n2\. Вода/);
    assert.doesNotMatch(hot.rules.text, /На паузе|Сэма|\{\{/);
    assert.match(hot.rules.text, /главнее пресета/);
    assert.match(hot.rules.text, /«да» за неё не пиши/);
    assert.match(hot.end, /НИКОГДА: никакого удушья/);
    const calm = C.buildPrompt({ ...I, mood: {}, heat: null, scene: {} });
    assert.deepEqual([calm.rules.n, calm.rules.text, calm.end], [0, '', '']);
    const soon = C.buildPrompt({ ...I, mood: {}, heat: null, scene: { go: true } });
    assert.equal(soon.rules.n, 3);
    assert.match(soon.rules.text, /Если в этом ответе дойдёт до секса/);
    assert.match(soon.end, /НИКОГДА/);
    assert.equal(soon.phase, 'out', 'фетиши и кубик ждут самой сцены');
    assert.doesNotMatch(soon.life, /Похвала/);
    assert.equal(C.buildPrompt({ ...I, ...act, scene: {}, settings: { rulesOn: false } }).rules.n, 0);
    const his = parse('Баки:\nсвоё «подожди» говорит вслух');
    assert.equal(RL.rulesFor(his, ['Bucky Barnes 2014', 'Hedy Barlow']).length, 1, 'карточка другой эпохи — тот же Баки');
    assert.equal(RL.rulesFor(his, ['Winter Soldier', 'Hedy Barlow']).length, 0);
    const muted = C.buildPrompt({ ...I, ...act, people: I.people.map(P => ({ ...P, mute: true })), scene: {} });
    assert.equal(muted.rules.n, 3, 'приглушила Будуар в чате — правила остаются');
});

test('про вопросы — только если правила о них: списку без согласия лишнего не дописываю', () => {
    const plain = RL.rulesNote(parse('Презерватив, пока не договорились иначе'), { names: ['Bucky Barnes'], userName: 'Hedy Barlow' });
    assert.equal(plain.n, 1);
    assert.doesNotMatch(plain.text, /Спросить — часть|check-ins/);
    assert.match(plain.text, /не лекцией/);
});

test('сторож: Летописец видит правила с id; пропущенное ловится по цитате, а придирки — мимо', () => {
    const b = bucky();
    const people = pair(b, mk('Hedy Barlow'));
    const rules = parse('Активное согласие на каждом этапе\nПосле:\nВода, плед');
    const input = C.guardInput(people, [], rules);
    assert.match(input, new RegExp(`Правила в сексе \\(обязаны быть\\):\\n${rules[0].id} — Активное согласие на каждом этапе\\n${rules[1].id} — \\(после\\) Вода, плед`));
    assert.match(C.guardRule(true), /правило обязано быть/);
    assert.equal(C.guardRule(false), C.GUARD_RULE);
    const post = 'Он молча развернул её к стене и вошёл, не сказав ни слова. Она выдохнула.';
    const j = (o = {}) => ({ scene: { intim: 2 }, bd: { broke: [{ who: 'Bucky', lim: rules[0].id, q: 'вошёл, не сказав ни слова' }, { who: 'оба', lim: rules[1].id, q: 'этого в посте нет' }] }, ...o });
    const run = (jj, settings = {}) => C.guardApply({ post, j: jj, people, rules, settings }).broke;
    assert.deepEqual(run(j()).map(x => [x.kind, x.who, x.lim, x.hid, x.t]), [['rule', 'Bucky Barnes', 'Активное согласие на каждом этапе', rules[0].id, 'Активное согласие на каждом этапе']]);
    assert.equal(run({ ...j(), bd: { broke: [{ who: 'оба', lim: rules[0].id, q: 'вошёл, не сказав ни слова' }] } })[0].who, '', 'пропустили оба — без имени');
    assert.equal(run(j({ scene: { intim: 0 } })).length, 0, 'секса в посте нет — не считается');
    assert.equal(run(j(), { rulesGuard: false }).length, 0);
    assert.equal(run(j(), { guard: false }).length, 0);
    // граница по-прежнему требует имени
    assert.equal(run({ bd: { broke: [{ who: 'оба', lim: b.base.hard[0].id, q: 'вошёл, не сказав ни слова' }] } }).length, 0);
});

test('данные: старый файл без правил, мусор, слияние файлов; машина знает правила', () => {
    assert.deepEqual(C.fixData({ profiles: {} }).rules, []);
    const d = C.fixData({ profiles: {}, rules: ['Согласие', { t: '' }, null, 5, { t: 'Согласие' }, { t: 'Вода', when: ['after', 'мусор'], who: 'не список' }] });
    assert.deepEqual(d.rules.map(r => [r.t, r.when, r.who]), [['Согласие', [], []], ['Вода', ['after'], []]]);
    const other = C.emptyData();
    RL.addRules(other, parse('Согласие\nСтоп-слово'));
    const r = C.importOwn(d, C.exportAll(other));
    assert.equal(r.n, 1);
    assert.deepEqual(d.rules.map(x => x.t), ['Согласие', 'Вода', 'Стоп-слово']);
    const m = C.machineMessages({ who: 'Bucky Barnes', rules: d.rules });
    assert.match(m[1].content, /Правила в сексе, обязательные для всех.*Согласие; Вода; Стоп-слово/);
});

test('имя для чипа под постом — коротко', () => {
    assert.equal(RL.ruleName({ t: 'Активное согласие — на каждом этапе, словами или жестом' }), 'Активное согласие');
    assert.equal(RL.ruleName({ t: 'Стоп — значит стоп' }), 'Стоп — значит стоп');
    assert.ok(RL.ruleName({ t: 'очень длинное правило без единого знака препинания про то как они договариваются обо всём заранее' }).length <= 46);
});
