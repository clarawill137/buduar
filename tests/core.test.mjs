// node --test tests/ — ядро Будуара без таверны.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';
import * as RC from '../rcore.js';
import { KINKS, LIMITS, FM_MAP, catKink } from '../catalog.js';

const seq = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)]; };
const mk = (name, f) => { const p = C.newProfile(name, name); f?.(p); return p; };

test('каталог: id уникальны, FM целиком сопоставлен, регексы собираются', () => {
    const ids = KINKS.map(k => k.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const v of Object.values(FM_MAP)) assert.ok(catKink(v), `нет ${v}`);
    for (const l of LIMITS) for (const r of l.re || []) assert.doesNotThrow(() => new RegExp(r, 'i'));
});

test('пресет «Бережно» = её пример', () => {
    const p = mk('Bucky Barnes', p => C.applyPreset(p, 'gentle'));
    assert.equal(p.base.style, 'tender');
    for (const k of ['choke', 'slap', 'rough', 'degrade', 'noncon']) assert.ok(p.base.hard.some(h => h.k === k), k);
    assert.equal(p.base.soft.length, 1);
    C.applyPreset(p, 'gentle');
    assert.equal(p.base.hard.length, 5, 'повтор не плодит дубли');
});

test('фаза: heat → mood', () => {
    assert.equal(C.phaseNow({}, { live: true, phase: 'peak' }), 'peak');
    assert.equal(C.phaseNow({}, { live: true, phase: 'glow' }), 'after');
    assert.equal(C.phaseNow({ intimOn: true }), 'act');
    assert.equal(C.phaseNow({ intimLevel: 1 }), 'fore');
    assert.equal(C.phaseNow({ after: true }), 'after');
    assert.equal(C.phaseNow({}), 'out');
});

test('годится ли фетиш: фаза, оттенок, «нет», граница партнёра, доверие, ступени', () => {
    const b = mk('Bucky Barnes');
    const h = mk('Hedy Barlow');
    const praise = C.addFromCatalog(b, 'praise', { tones: ['tender'] });
    const bond = C.addFromCatalog(b, 'bondage');
    const cx = (o = {}) => ({ phase: 'act', tone: 'tender', partner: { name: 'Hedy Barlow', p: h }, trust: 80, scene: {}, ...o });
    assert.equal(C.eligible(b, praise, cx()).ok, true);
    assert.equal(C.eligible(b, praise, cx({ phase: 'fore' })).ok, false, 'фазы praise — act/peak/after');
    assert.equal(C.eligible(b, praise, cx({ tone: 'rough' })).ok, false);
    assert.equal(C.eligible(b, praise, cx({ tone: 'rough', scene: { focus: [praise.id] } })).ok, true, 'фокус пульта сильнее');
    C.addLimit(h, 'restrain');
    assert.equal(C.eligible(b, bond, cx()).why.startsWith('граница'), true);
    praise.trust = 90;
    assert.equal(C.eligible(b, praise, cx()).ok, false, 'доверие 80 < 90');
    praise.trust = 0;
    const f = C.addFromCatalog(b, 'mirror', { state: 'fantasy' });
    assert.equal(C.eligible(b, f, cx()).why, 'ещё не пробовали');
    assert.equal(C.eligible(b, f, cx({ scene: { first: { key: b.key, kid: f.id } } })).ok, true);
    const hk = C.addFromCatalog(h, 'praise', { state: 'no' });
    assert.ok(hk);
    assert.equal(C.eligible(b, praise, cx()).ok, false, 'у неё «нет»');
});

test('броски: фокус без броска, не больше focusMax, шанс решает код', () => {
    const b = mk('Bucky Barnes');
    const a = C.addFromCatalog(b, 'praise', { chance: 50 });
    const c = C.addFromCatalog(b, 'neck', { chance: 50 });
    const d = C.addFromCatalog(b, 'hands', { chance: 50 });
    const cx = { phase: 'act', partner: null, scene: { focus: [d.id] } };
    const r = C.rollFor(b, cx, seq(0.99, 0.0, 0.0), { focusMax: 2 });
    assert.equal(r.pick.length, 2);
    assert.equal(r.pick[0].k.id, d.id, 'фокус первым');
    const none = C.rollFor(b, { phase: 'act', scene: {} }, () => 0.99, { focusMax: 2 });
    assert.equal(none.pick.length, 0, 'выпало 100 > 50 — ничего');
    assert.ok(a && c);
});

test('заметка: основа, фетиши, впервые, границы в конец; вне постели — намёк и мелочь', () => {
    const b = mk('Bucky Barnes', p => { C.applyPreset(p, 'gentle'); p.base.words.call = '«куколка»'; p.base.bodyNote = 'железная рука слева'; });
    const h = mk('Hedy Barlow');
    const pr = C.addFromCatalog(b, 'praise', { chance: 100, role: 'gives', text: 'хвалит хрипло, коротко', ex: ['«Вот так, куколка»'] });
    const people = [{ key: b.key, name: b.name, p: b, partner: { name: h.name, p: h } }, { key: h.key, name: h.name, user: true, p: h, partner: { name: b.name, p: b } }];
    const out = C.buildPrompt({ people, mood: { intimOn: true }, heat: { live: true, phase: 'act' }, scene: {}, rng: () => 0, settings: {}, userName: 'Hedy Barlow' });
    assert.match(out.life, /только если Hedy сама прямо попросит/);
    assert.doesNotMatch(out.life, /««/);
    assert.match(out.life, /в постели по умолчанию — медленно и бережно/);
    assert.match(out.life, /зовёт Hedy: «куколка»/);
    assert.match(out.life, /Похвала \(Bucky → Hedy/);
    assert.match(out.life, /Вот так, куколка/);
    assert.match(out.end, /Bucky \(ни он сам, ни с ним\) — НИКОГДА: никакого удушья/);
    assert.ok(out.rolls[b.key].pick.some(x => x.k.id === pr.id));
    const f = C.addFromCatalog(b, 'blindfold', { state: 'fantasy' });
    const first = C.buildPrompt({ people, mood: { intimOn: true }, heat: { live: true, phase: 'fore' }, scene: { first: { key: b.key, kid: f.id } }, rng: () => 0.99, settings: {} });
    assert.match(first.life, /впервые у Bucky и Hedy: Повязка на глаза/);
    // 0.4: как он любит вне постели (жесты, языки, растапливает) — это романтика (rcore.buildRomance), страсть о ней молчит
    b.romance.cards.push(RC.fixRCard({ name: 'греет её руки своими', chance: 100 }));
    const calm = C.buildPrompt({ people, mood: {}, heat: null, scene: {}, rng: () => 0, settings: { outsideChance: 0 } });
    assert.doesNotMatch(calm.life, /греет её руки|мелочь нежности/);
    assert.equal(calm.end, '', 'вне постели границы не шлём');
    const bond = C.buildPrompt({ people, mood: { bondOn: true }, heat: null, scene: {}, rng: () => 0, settings: {} });
    assert.doesNotMatch(bond.life, /как любит Bucky|вне постели, намёком/);
});

test('колпак: авто «жёстко» при «Бережно» → нежно; ручной — как есть; мягкая граница снята её просьбой', () => {
    const b = mk('Bucky Barnes', p => C.applyPreset(p, 'gentle'));
    const people = [{ p: b }];
    assert.equal(C.capTone('rough', { people }), 'tender');
    assert.equal(C.capTone('angry', { people }), 'tender');
    assert.equal(C.capTone('passion', { people }), 'passion');
    assert.equal(C.capTone('rough', { people, manual: true }), 'rough');
    assert.equal(C.capTone('rough', { people, scene: { lift: [b.base.soft[0].id] } }), 'rough');
    const free = mk('Zemo');
    assert.equal(C.capTone('rough', { people: [{ p: free }] }), 'rough');
});

test('сторож: регекс ловит удушье и пощёчину, не путает с душем и душой', () => {
    const b = mk('Bucky Barnes', p => { C.addLimit(p, 'choke'); C.addLimit(p, 'slap'); C.addLimit(p, 'restrain'); });
    const people = [{ name: 'Bucky Barnes', p: b }];
    const hit = (t) => C.regexHits(t, people).map(x => x.lim);
    assert.deepEqual(hit('Его ладонь сомкнулась на её горле, и она выдохнула.'), ['Удушье, рука на горле']);
    assert.deepEqual(hit('Он слегка придушил её, целуя.'), ['Удушье, рука на горле']);
    assert.deepEqual(hit('Схватил за горло и прижал к стене.'), ['Удушье, рука на горле']);
    assert.deepEqual(hit('Пощёчина обожгла щёку.'), ['Пощёчины']);
    assert.deepEqual(hit('Он связал ей руки галстуком.'), ['Связывать руки']);
    assert.deepEqual(hit('Они стояли в душе. Душа у него болела. Ладонь легла ей на шею, нежно.'), []);
    assert.deepEqual(hit('Он держал её запястья, но отпустил сразу.'), [], 'держать запястья — не связывать');
});

test('сторож: ответ Летописца проверяется по посту, ступени пары и желания', () => {
    const b = mk('Bucky Barnes', p => C.addLimit(p, 'choke'));
    const k = C.addFromCatalog(b, 'mirror', { state: 'yes' });
    b.wishes.push({ id: 'w1', t: 'хочет, чтобы она командовала', hidden: true, voiced: false });
    const data = C.emptyData();
    data.profiles[b.key] = b;
    const people = [{ name: 'Bucky Barnes', p: b }];
    const post = 'Она смотрела в зеркало. «Командуй», — сказал он. Его пальцы легли на её горло.';
    const hid = b.base.hard[0].id;
    const j = { bd: { broke: [{ who: 'Bucky', lim: hid, q: 'Его пальцы легли на её горло' }, { who: 'Bucky', lim: hid, q: 'этого нет в посте вовсе' }], seen: [{ who: 'Bucky Barnes', k: k.id }], voiced: ['w1'] } };
    const g = C.guardApply({ post, j, people, settings: {} });
    assert.equal(g.broke.length, 1, 'выдуманная цитата отброшена, регекс не дублирует');
    assert.equal(g.broke[0].src, 'chron');
    const ch = C.applySeen(data, g.seen, () => 'Hedy Barlow', 5);
    assert.equal(ch.length, 0, '«да» без статуса — их обычное');
    k.with[C.nk('Hedy Barlow')] = 'never';
    assert.equal(C.applySeen(data, g.seen, () => 'Hedy Barlow', 6)[0].to, 'once');
    C.applySeen(data, g.seen, () => 'Hedy Barlow', 7);
    assert.equal(C.applySeen(data, g.seen, () => 'Hedy Barlow', 8)[0]?.to, 'usual');
    assert.equal(C.applyVoiced(data, g.voiced, 9).length, 1);
    assert.equal(b.wishes[0].voiced, true);
});

test('химия: совпадают, договариваются, нельзя, мечты', () => {
    const a = mk('A'); const b = mk('B');
    C.addFromCatalog(a, 'praise'); C.addFromCatalog(b, 'praise');
    C.addFromCatalog(a, 'neck'); C.addFromCatalog(b, 'neck', { state: 'maybe' });
    C.addFromCatalog(a, 'bondage'); C.addLimit(b, 'restrain');
    C.addFromCatalog(a, 'mirror', { state: 'fantasy' });
    const ch = C.chemistry(a, b);
    assert.deepEqual(ch.match.map(r => r.name), ['Похвала']);
    assert.deepEqual(ch.talk.map(r => r.name), ['Шея и ключицы']);
    assert.deepEqual(ch.clash.map(r => r.name), ['Связывание']);
    assert.deepEqual(ch.dream.map(r => r.name), ['Зеркало']);
});

test('перенос: Fetish Manager и Life «В постели»', () => {
    const fm = { profiles: { 'char:bucky.png': { enabled: true, active: ['praise', 'custom_1'], intensity: 'high', chance: 40, custom: [{ id: 'custom_1', name: 'Рука', prompt: '[FETISH: Рука] {{char}} loves the arm' }] } }, overrides: { praise: '[FETISH: Praise] шепчет' } };
    const list = C.fmProfiles(fm);
    assert.equal(list.length, 1);
    assert.deepEqual(list[0].kinks.map(k => [k.name, k.power, k.chance]), [['Похвала', 4, 40], ['Рука', 4, 40]]);
    assert.equal(list[0].kinks[0].text, 'шепчет');
    assert.equal(list[0].kinks[1].text, '{{char}} loves the arm');
    const p = mk('Bucky Barnes');
    assert.equal(C.mergeKinks(p, list[0].kinks), 2);
    assert.equal(C.mergeKinks(p, list[0].kinks), 0);
    const n = C.fromLifeTraits(p, [{ kind: 'kink', t: 'когда она командует' }, { kind: 'nogo', t: 'фиксация рук' }, { kind: 'cold', t: 'холод' }, { kind: 'libido', t: 'хочет часто' }]);
    assert.equal(n, 4);
    assert.equal(p.base.hard[0].t, 'фиксация рук');
});

test('машина: d20 решает силу, карточки нормализуются', () => {
    const cards = C.parseMachine({ cards: [{ name: 'Шрамы на ощупь', cat: 'body', state: 'yes', role: 'both', power: 2, phases: ['fore'], text: 'текст', ex: 'строка', why: 'потому' }, { nope: 1 }] }, { dice: true, rng: () => 0.99 });
    assert.equal(cards.length, 1);
    assert.equal(cards[0].d20, 20);
    assert.equal(cards[0].k.power, 5);
    assert.deepEqual(cards[0].k.ex, ['строка']);
    const m = C.machineMessages({ who: 'Bucky Barnes', n: 3, vibes: ['soft', 'canon'] });
    assert.match(m[0].content, /Ровно 3 карточек/);
    assert.match(m[1].content, /нежное, из канона и истории/);
});

test('сбор по карточке сливается без дублей', () => {
    const p = mk('Bucky Barnes');
    const j = { base: { style: 'tender', hard: ['choke', 'своя граница'], soft: [{ t: 'жёстче', cond: 'если попросит' }], words: { call: 'куколка' }, libido: { lvl: 4 } }, kinks: [{ k: 'praise', state: 'yes', power: 3 }, { name: 'Похвала' }, { name: 'Его рука на её животе', state: 'yes' }], romance: { lang: { touch: 5 }, gestures: [{ t: 'греет руки' }], hurts: ['шутки про смерть'] }, wishes: [{ t: 'хочет, чтобы командовала' }] };
    const n = C.applyCollected(p, j);
    assert.ok(n >= 8);
    assert.equal(p.kinks.length, 2, 'дубль «Похвала» отброшен');
    assert.equal(p.base.libido.lvl, 4);
    assert.equal(p.romance.lang.touch, 5);
    assert.equal(C.applyCollected(p, j), 0, 'повтор — ничего нового');
});

test('фантазии к месту по ключам места', () => {
    const list = [{ id: 'f1', t: 'в Скитальце в невесомости', who: [], where: 'скиталец, корабль', done: false }, { id: 'f2', t: 'на озере у Тони', who: ['Bucky'], where: 'озеро', done: false }];
    const here = C.fantasiesHere(list, { place: 'Скиталец — мостик', names: ['Hedy Barlow'] });
    assert.equal(here.length, 1, 'f2 только с Баки');
    assert.equal(here[0].hit, true);
});

test('данные чинятся и переживают мусор', () => {
    const d = C.fixData({ profiles: { x: { kinks: [{ name: '' }, { k: 'praise', power: 99, chance: -5 }], base: { hard: ['choke', 5] } } }, fantasies: ['одна', null] });
    assert.equal(d.profiles.x.kinks.length, 1);
    assert.equal(d.profiles.x.kinks[0].power, 5);
    assert.equal(d.profiles.x.kinks[0].chance, 0);
    assert.equal(d.fantasies.length, 1);
});

test('⭐ образцы из постов: свежий первым, без повторов, в промпт — по концу фразы', () => {
    const ex = C.addEx(['«Вот так, куколка»', 'старый'], 'Он выдыхает ей в висок: «Хорошая».');
    assert.equal(ex[0], 'Он выдыхает ей в висок: «Хорошая».');
    assert.equal(C.addEx(ex, '  «вот так,  куколка» ').length, 3, 'тот же образец не дублируется');
    assert.equal(C.addEx(ex, '«Вот так, куколка»')[0], '«Вот так, куколка»', 'повтор поднимается наверх');
    const many = Array.from({ length: 12 }, (_, n) => `образец ${n}`).reduce((l, t) => C.addEx(l, t), []);
    assert.equal(many.length, 8);
    assert.equal(many[0], 'образец 11', 'старые уходят с хвоста');
    assert.deepEqual(C.addEx(['a'], '   '), ['a']);
    const long = 'Он ведёт ладонью по её спине, медленно, будто запоминает. «Вот так», — шепчет он хрипло. '.repeat(8);
    const cut = C.cutEx(long);
    assert.ok(cut.length <= 420 && /[.»]$/.test(cut), cut);
    assert.ok(!cut.includes('\n'));
    assert.equal(C.cutEx('коротко.'), 'коротко.');
    const b = mk('Bucky Barnes');
    const h = mk('Hedy Barlow');
    C.addFromCatalog(b, 'praise', { chance: 100, role: 'gives', ex: [long] });
    const out = C.buildPrompt({ people: [{ key: b.key, name: b.name, p: b, partner: { name: h.name, p: h } }, { key: h.key, name: h.name, user: true, p: h, partner: { name: b.name, p: b } }], mood: { intimOn: true }, heat: { live: true, phase: 'act' }, scene: {}, rng: () => 0, settings: {}, userName: 'Hedy Barlow' });
    const m = out.life.match(/Как звучит: «([^»]*(?:»[^»]*)*?)»/);
    assert.ok(m, out.life);
    assert.ok(out.life.length < 2200, `длинный образец не раздувает заметку: ${out.life.length}`);
});
