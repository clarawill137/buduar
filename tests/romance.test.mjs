// node --test tests/ — 0.4: романтика (её «такое же для романтики», 12.12.2026) без таверны.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';
import * as R from '../rcore.js';
import { RCARDS, RLIMITS, RCATS, RWHEN, RTONES, RSTYLES, RPRESETS, rcardById } from '../rcatalog.js';

const mk = (name, f) => { const p = C.newProfile(name, name); f?.(p); return p; };
const seq = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)]; };
const pair = (b, h, o = {}) => [
    { key: b.key, name: b.name, p: b, together: o.together !== false, partner: { name: h.name, p: h } },
    { key: h.key, name: h.name, user: true, p: h, together: o.together !== false, partner: { name: b.name, p: b } },
];

test('каталог романтики: id уникальны, категории, моменты, оттенки и границы — свои; регексы собираются', () => {
    const ids = RCARDS.map(k => k.id);
    assert.equal(new Set(ids).size, ids.length);
    const cats = new Set(RCATS.map(c => c[0]));
    const when = new Set(RWHEN.map(c => c[0]));
    const tones = new Set(RTONES.map(c => c[0]));
    const lims = new Set(RLIMITS.map(c => c.id));
    for (const k of RCARDS) {
        assert.ok(cats.has(k.cat), k.id);
        assert.ok(k.wh.length && k.wh.every(w => when.has(w)), k.id);
        assert.ok(k.tn.every(t => tones.has(t)), k.id);
        assert.ok(!k.lim || lims.has(k.lim), k.id);
        assert.ok(k.d.length > 20, k.id);
    }
    for (const l of RLIMITS) for (const re of l.re || []) assert.doesNotThrow(() => new RegExp(re, 'i'));
    for (const pr of RPRESETS) assert.ok(pr.hard.every(h => lims.has(h)));
    assert.ok(RSTYLES.some(s => s.id === 'free'));
    assert.ok(RCARDS.length >= 55);
});

test('данные 0.3 → 0.4: жесты «💗 Нежности» — карточками романтики (id те же), мечты на потом, v4', () => {
    const old = { v: 3, profiles: { 'Bucky Barnes': { name: 'Bucky Barnes', romance: { lang: { touch: 4 }, gestures: [{ id: 'g1', t: 'греет её руки своими', power: 4, chance: 60, where: 'any', ex: ['Он сжал её пальцы.'] }, { id: 'g2', t: 'пишет первым, когда далеко', where: 'apart' }], melts: ['когда она смеётся'], hurts: ['шутки про её смерть'] } } } };
    const d = C.fixData(old);
    assert.equal(d.v, 4);
    assert.deepEqual(d.dreams, []);
    const r = d.profiles['Bucky Barnes'].romance;
    assert.ok(!('gestures' in r), 'жестов больше нет — есть карточки');
    assert.equal(r.cards.length, 2);
    const g1 = r.cards.find(c => c.id === 'g1');
    assert.equal(g1.name, 'греет её руки своими');
    assert.equal(g1.cat, 'touch');
    assert.equal(g1.power, 4);
    assert.equal(g1.chance, 60);
    assert.deepEqual(g1.when, ['day', 'bond']);
    assert.deepEqual(g1.ex, ['Он сжал её пальцы.']);
    const g2 = r.cards.find(c => c.id === 'g2');
    assert.deepEqual(g2.when, ['apart']);
    assert.equal(g2.where, 'apart');
    assert.equal(r.lang.touch, 4);
    assert.equal(r.melts[0].t, 'когда она смеётся');
    assert.equal(r.base.style, 'free');
    assert.equal(r.base.warmth.lvl, 3);
    // второй проход — без дублей
    const again = C.fixData(JSON.parse(JSON.stringify(d)));
    assert.equal(again.profiles['Bucky Barnes'].romance.cards.length, 2);
    // старые настройки 0.3
    assert.ok(!('gestureChance' in C.cfgFix({ gestureChance: 22 })));
});

test('моменты: вместе — между делом; Life «эмоц. близость» — на чувствах; место — свидание; примирение, плохо, праздник, разлука', () => {
    assert.deepEqual(R.momentsNow({ partner: false }), []);
    assert.deepEqual(R.momentsNow({ partner: true, together: false }), ['apart']);
    assert.deepEqual(R.momentsNow({ partner: true, together: true, place: 'Манхэттен · Квартира · Кухня' }), ['day']);
    assert.deepEqual(R.momentsNow({ partner: true, together: true, mood: { bondOn: true, btone: 'tender' } }), ['day', 'bond']);
    assert.ok(R.momentsNow({ partner: true, together: true, place: 'Манхэттен · ресторан «Ле Бернарден»' }).includes('date'));
    assert.ok(!R.momentsNow({ partner: true, together: true, place: 'Бруклин · парковка у дома' }).includes('date'));
    assert.ok(R.momentsNow({ partner: true, together: true, date: true }).includes('date'));
    assert.ok(R.momentsNow({ partner: true, together: true, mood: { bondOn: true, btone: 'mend' } }).includes('mend'));
    assert.ok(R.momentsNow({ partner: true, together: true, partnerHurt: 3 }).includes('hard'));
    assert.ok(R.momentsNow({ partner: true, together: true, mood: { bondOn: true, btone: 'comfort' } }).includes('hard'));
    assert.ok(R.momentsNow({ partner: true, together: true, fest: true }).includes('fest'));
    const call = R.momentsNow({ partner: true, together: true, mood: { bondOn: true, btone: 'apart' } });
    assert.ok(call.includes('apart') && !call.includes('bond'));
    assert.ok(R.isFocused(['day', 'date']) && !R.isFocused(['day']));
});

test('кубик: между делом — редко и одна; на чувствах — до лимита; фокус без броска; «сегодня нет», место, оттенок, доверие, «нет» у неё', () => {
    const b = mk('Bucky Barnes');
    const h = mk('Hedy Barlow');
    const temple = R.rAddFromCatalog(b, 'temple', { chance: 100 });
    const hand = R.rAddFromCatalog(b, 'hand', { chance: 100 });
    const smallback = R.rAddFromCatalog(b, 'smallback', { chance: 100 });   // на людях
    const forehead = R.rAddFromCatalog(b, 'forehead', { chance: 100 });     // оттенки: утешение, нежность, примирение
    const cx = (o = {}) => ({ moments: ['day'], where: 'home', partner: { name: h.name, p: h }, scene: {}, warm: 3, ...o });
    // между делом: 100% × 30% = 30 — кубик 0.5 (51) мимо, 0.1 (11) — да; не больше одной
    let r = R.rRoll(b, cx(), () => 0.5, { romDay: 30 });
    assert.equal(r.pick.length, 0);
    assert.ok(r.all.every(x => x.ch === 30));
    r = R.rRoll(b, cx(), () => 0.1, { romDay: 30 });
    assert.equal(r.pick.length, 1);
    assert.ok(!r.all.some(x => x.k === smallback), 'ладонь на пояснице — на людях, дома не к месту');
    // на чувствах: полный шанс, лимит romMax
    r = R.rRoll(b, cx({ moments: ['day', 'bond'], btone: 'tender' }), () => 0.5, { romMax: 2 });
    assert.equal(r.pick.length, 2);
    assert.ok(r.all.some(x => x.k === forehead), 'нежность — оттенок «лоб ко лбу»');
    assert.ok(!R.rRoll(b, cx({ moments: ['day', 'bond'], btone: 'silly' }), () => 0.5, {}).all.some(x => x.k === forehead), 'дурачатся — не «лоб ко лбу»');
    // фокус из пульта — без броска и вне момента; «сегодня нет»
    r = R.rRoll(b, cx({ moments: ['day'], where: 'home', scene: { focus: [smallback.id], off: [temple.id] } }), () => 0.99, { romDay: 30 });
    assert.ok(r.pick.some(x => x.k === smallback && x.e.focus));
    assert.ok(!r.all.some(x => x.k === temple));
    // доверие: замок
    hand.trust = 80;
    assert.ok(!R.rRoll(b, cx({ trust: 40 }), () => 0, {}).all.some(x => x.k === hand));
    hand.trust = 0;
    // у неё «нет»
    R.rAddFromCatalog(h, 'temple', { state: 'no' });
    assert.equal(R.rEligible(b, temple, cx()).ok, false);
    // её профиль: что она делает сама — не трогаем; что любит получать — да
    const coffee = R.rAddFromCatalog(h, 'coffee', { role: 'gets', chance: 100 });
    const tease = R.rAddFromCatalog(h, 'tease', { role: 'gives', chance: 100 });
    const hr = R.rRoll(h, { ...cx({ moments: ['day', 'bond'] }), user: true, partner: { name: b.name, p: b } }, () => 0, {});
    assert.ok(hr.all.some(x => x.k === coffee) && !hr.all.some(x => x.k === tease));
});

test('мечта (ещё не было) — только «впервые»; ступени: увидел — однажды, три раза — их обычное; свайп откатывает', () => {
    const d = C.emptyData();
    const b = mk('Bucky Barnes');
    const h = mk('Hedy Barlow');
    d.profiles[b.key] = b;
    d.profiles[h.key] = h;
    const dance = R.rAddFromCatalog(b, 'dance', { state: 'fantasy', chance: 100 });
    const cx = { moments: ['day', 'date'], where: 'home', partner: { name: h.name, p: h }, scene: {} };
    assert.equal(R.rEligible(b, dance, cx).why, 'ещё не было');
    assert.ok(R.rEligible(b, dance, { ...cx, scene: { first: { key: b.key, kid: dance.id } } }).first);
    const log = [];
    const ch = R.applyRSeen(d, [{ who: b.name, key: b.key, cid: dance.id }], () => h.name, 12, log);
    assert.deepEqual(ch.map(x => [x.from, x.to]), [['never', 'once']]);
    assert.equal(R.rWithStatus(dance, h.name), 'once');
    C.undoJournal(d, {}, log);
    assert.equal(R.rWithStatus(dance, h.name), 'never', 'свайп откатил');
    C.redoJournal(d, {}, log);
    assert.equal(R.rWithStatus(dance, h.name), 'once', 'вернулась — вернулось');
    R.applyRSeen(d, [{ who: b.name, key: b.key, cid: dance.id }], () => h.name, 14);
    R.applyRSeen(d, [{ who: b.name, key: b.key, cid: dance.id }], () => h.name, 15);
    assert.equal(R.rWithStatus(dance, h.name), 'usual');
});

test('заметка романтики: основа по моменту, кубик, впервые, мечта, её заказ; границы — в конец всегда; в постели — только границы', () => {
    const b = mk('Bucky Barnes', p => {
        p.romance.base.style = 'grumpy';
        p.romance.base.note = 'с миром сдержан, с ней — нет';
        p.romance.base.words = { call: '«куколка»', never: '«детка», «малышка»', lang: 'коротко, по-бруклински' };
        p.romance.base.mend = 'первым ставит чайник';
        p.romance.lang.service = 5;
        p.romance.lang.touch = 4;
        R.rApplyPreset(p, 'nosyrup');
        p.romance.wishes.push(R.fixRWish({ t: 'свозить её на Кони-Айленд' }));
        p.romance.melts.push({ id: 'm1', t: 'когда она засыпает у него на плече' });
    });
    const h = mk('Hedy Barlow', p => { p.romance.lang.words = 5; p.romance.hurts.push({ id: 'h1', t: 'когда он решает за неё' }); });
    const warm = R.rAddFromCatalog(b, 'warmhands', { chance: 100, text: 'ворчит «опять без перчаток» и греет её пальцы в ладони', ex: ['«Ледышка», — буркнул он.'] });
    const people = pair(b, h);
    // между делом: коротко — стиль, языки, как зовёт; кубик 0.05 → одна мелочь
    const day = R.buildRomance({ people, mood: {}, place: 'Квартира · Кухня', scene: {}, rng: () => 0.05, settings: { romDay: 30, romWishChance: 0 }, userName: 'Hedy Barlow' });
    assert.match(day.life, /Романтика — Bucky с Hedy: ухаживает по умолчанию — ворчит из любви/);
    assert.match(day.life, /любит заботой делом и касаниями/);
    assert.match(day.life, /зовёт Hedy: «куколка»/);
    assert.doesNotMatch(day.life, /никогда не скажет/, 'слова-никогда — в своих моментах');
    assert.match(day.life, /к месту в этом ответе \(выпало на кубике\): Bucky — Греет руки \(Bucky → Hedy/);
    assert.match(day.life, /Ледышка/);
    assert.match(day.end, /Романтика — границы.*Bucky с Hedy НИКОГДА: никаких сахарных монологов/);
    assert.deepEqual(day.moments[b.key], ['day']);
    // на чувствах: полная основа, её профиль ему к сведению
    const bond = R.buildRomance({ people, mood: { bondOn: true, btone: 'mend' }, scene: {}, rng: () => 0.99, settings: { romWishChance: 0 }, userName: 'Hedy Barlow', facts: { 'Hedy Barlow': { hurt: 0 } } });
    assert.match(bond.life, /никогда не скажет: «детка», «малышка»/);
    assert.match(bond.life, /мирится так: первым ставит чайник/);
    assert.match(bond.life, /его растапливает: когда она засыпает/);
    assert.match(bond.life, /Романтика — Hedy: любовь лучше всего слышит словами\. ранит — не делать: когда он решает за неё/);
    // тайная мечта — кубиком
    const wish = R.buildRomance({ people, mood: {}, scene: {}, rng: seq(0.99, 0.01, 0), settings: { romWishChance: 6 }, userName: 'Hedy Barlow' });
    assert.match(wish.life, /тайная мечта Bucky о них двоих \(Hedy не знает\): свозить её на Кони-Айленд/);
    // впервые и её заказ
    const dance = R.rAddFromCatalog(b, 'dance', { state: 'fantasy' });
    const dreams = [{ id: 'f1', t: 'танец под снегом во дворе', who: [], where: 'двор', done: false }];
    const first = R.buildRomance({ people, mood: {}, scene: { first: { key: b.key, kid: dance.id }, cue: ['f1'] }, dreams, rng: () => 0.99, settings: { romWishChance: 0 }, userName: 'Hedy Barlow' });
    assert.match(first.life, /впервые у Bucky и Hedy: Зовёт танцевать/);
    assert.match(first.life, /её заказ, сейчас к месту: пусть случится — танец под снегом во дворе/);
    // идёт секс — романтика молчит, границы остаются
    const hot = R.buildRomance({ people, mood: {}, scene: {}, hot: true, rng: () => 0, settings: {} });
    assert.equal(hot.life, '');
    assert.match(hot.end, /НИКОГДА/);
    // выключено — тишина
    assert.equal(R.buildRomance({ people, mood: {}, scene: {}, rng: () => 0, settings: { romOn: false } }).end, '');
    // разлука: он без неё — «в разлуке», дома/на людях не к месту
    const call = R.rAddFromCatalog(b, 'call', { chance: 100 });
    const apart = R.buildRomance({ people: pair(b, h, { together: false }), mood: {}, scene: {}, rng: () => 0, settings: { romWishChance: 0 }, userName: 'Hedy Barlow' });
    assert.match(apart.life, /\(они сейчас не вместе\)/);
    assert.ok(apart.rolls[b.key].pick.some(x => x.k === call));
    assert.ok(!apart.rolls[b.key].all.some(x => x.k === warm));
});

test('сторож романтики: крик на неё, сюсюканье, слово-никогда; не путает «малыш» про ребёнка и «солнце»', () => {
    const b = mk('Bucky Barnes', p => { R.rAddLimit(p, 'voice'); R.rAddLimit(p, 'babytalk'); p.romance.base.words.never = 'никогда «детка» и ничего приторного'; });
    const h = mk('Hedy Barlow');
    const P = pair(b, h);
    const hits = (t) => R.rRegexHits(t, P).map(x => x.lim);
    assert.deepEqual(hits('Он рявкнул на неё, сам не ожидая.'), ['Кричать на неё']);
    assert.deepEqual(hits('— Иди сюда, зайка, — сказал он.'), ['Сюсюканье']);
    assert.deepEqual(hits('— Детка, ты чего? — спросил он.'), ['слово «детка»']);
    assert.deepEqual(hits('Он положил ладонь на живот: «Привет, малыш». Солнце садилось за Бруклином.'), []);
    assert.deepEqual(hits('Он крикнул Сэму, чтобы тот пригнулся.'), []);
    // сюсюканье и слова-никогда — только в репликах: в авторской речи «солнышко» — это солнце
    assert.deepEqual(hits('Солнышко выглянуло из-за туч, и детка-ёлка во дворе засверкала.'), []);
    assert.deepEqual(hits('Он шепнул: «Спи, солнышко».'), ['Сюсюканье']);
    // Летописец назвал границу романтики по id
    const lim = b.romance.base.hard.find(x => x.k === 'voice');
    const g = C.guardApply({ post: 'Он заорал: «Ты могла погибнуть!» — и сам испугался своего голоса.', j: { bd: { broke: [{ who: 'Bucky Barnes', lim: lim.id, q: 'Он заорал: «Ты могла погибнуть!»' }] } }, people: P, rpeople: P });
    assert.equal(g.broke.length, 1);
    assert.equal(g.broke[0].kind, 'rom');
    assert.equal(g.broke[0].lim, 'Кричать на неё');
    // выключен сторож романтики — молчит
    assert.equal(C.guardApply({ post: 'Он рявкнул на неё.', j: {}, people: P, rpeople: P, settings: { ...C.DEF, romGuard: false } }).broke.length, 0);
    // rseen и мечта высказана
    const hand = R.rAddFromCatalog(b, 'hand');
    const w = R.fixRWish({ t: 'дом с садом' });
    b.romance.wishes.push(w);
    const g2 = C.guardApply({ post: 'Он взял её за руку.', j: { bd: { rseen: [{ who: 'Bucky', k: hand.id }], voiced: [w.id] } }, people: P, rpeople: P });
    assert.deepEqual(g2.rseen.map(x => x.cid), [hand.id]);
    assert.deepEqual(g2.rvoiced.map(x => x.wid), [w.id]);
    // вход Летописцу: границы романтики, карточки, мечты
    const inp = C.guardInput([], P);
    assert.match(inp, /Bucky Barnes \(романтика\): .*не повышает на неё голос/);
    assert.match(inp, /Романтика:\nBucky Barnes: .* — Рука в руке/);
    assert.match(inp, /Тайные желания и мечты:\nBucky Barnes: .* — дом с садом/);
});

test('химия романтики: карточки наложением и языки любви — совпадают и «мимо»', () => {
    const b = mk('Bucky', p => { p.romance.lang = { words: 1, time: 3, gifts: 0, service: 5, touch: 4 }; R.rAddFromCatalog(p, 'dance'); R.rAddFromCatalog(p, 'hand'); R.rAddFromCatalog(p, 'mockjeal'); });
    const h = mk('Hedy', p => { p.romance.lang = { words: 5, time: 4, gifts: 0, service: 2, touch: 4 }; R.rAddFromCatalog(p, 'hand'); R.rAddFromCatalog(p, 'dance', { state: 'maybe' }); R.rAddLimit(p, 'jealous'); R.rAddFromCatalog(p, 'roof', { state: 'fantasy' }); });
    const c = R.rchemistry(b, h);
    assert.deepEqual(c.match.map(x => x.name), ['Рука в руке']);
    assert.deepEqual(c.talk.map(x => x.name), ['Зовёт танцевать']);
    assert.deepEqual(c.dream.map(x => x.name), ['Крыша и огни']);
    assert.deepEqual(c.one.map(x => x.name), ['Ревнует с юмором'], 'ревность с юмором — не «сцена ревности»: у каталога нет такой границы');
    const L = Object.fromEntries(c.langs.map(x => [x.k, x.v]));
    assert.equal(L.words, 'miss');
    assert.equal(L.service, 'miss');
    assert.equal(L.touch, 'ok');
    assert.equal(L.time, 'ok');
});

test('сбор по карточке: основа, карточки (каталог и свои), жесты старого вида, языки, мечты — без дублей', () => {
    const p = mk('Bucky Barnes');
    const j = {
        base: { style: 'old', note: 'старомодный', hard: ['voice', 'своё никогда'], soft: [{ t: 'нежности на людях', cond: 'только если она сама начнёт' }], words: { call: '«куколка»', never: '«детка»' }, warmth: { lvl: 4 }, mend: 'ставит чайник', closes: 'когда она рискует молча' },
        lang: { service: 5, touch: 4 },
        cards: [{ k: 'dance', state: 'yes', power: 4 }, { name: 'Зовёт танцевать' }, { name: 'Пишет письма из командировок', when: ['apart'], where: 'apart' }],
        gestures: [{ t: 'греет её руки своими', where: 'any', ex: 'Он сжал её пальцы' }],
        melts: ['когда она смеётся'], hurts: ['шутки про её смерть'], wishes: [{ t: 'дом с садом', hidden: true }],
    };
    const n = R.applyRCollected(p, j);
    const r = p.romance;
    assert.ok(n >= 10);
    assert.equal(r.base.style, 'old');
    assert.equal(r.base.warmth.lvl, 4);
    assert.equal(r.base.hard.length, 2);
    assert.equal(r.cards.filter(c => c.k === 'dance').length, 1, 'дубль по имени каталога не плодится');
    assert.ok(r.cards.some(c => c.name === 'Пишет письма из командировок' && c.when[0] === 'apart'));
    assert.ok(r.cards.some(c => c.name === 'греет её руки своими' && c.ex[0] === 'Он сжал её пальцы'));
    assert.equal(R.applyRCollected(p, j), 0, 'второй раз — ничего нового');
    assert.ok(R.ownsCourt(p));
    assert.match(R.courtBrief(p), /ухаживает старомодно; любит заботой делом и касаниями; его жесты: зовёт танцевать/);
    // старый сбор страсти (0.3) с «romance» — уходит в романтику
    const q = mk('Zemo');
    C.applyCollected(q, { base: {}, kinks: [], romance: { lang: { words: 5 }, gestures: [{ t: 'цитирует стихи' }] } });
    assert.equal(q.romance.lang.words, 5);
    assert.equal(q.romance.cards[0].name, 'цитирует стихи');
});

test('копия в другую эпоху, слияние, файл профиля: романтика едет целиком, ступени — заново', () => {
    const d = C.emptyData();
    const b = mk('Bucky Barnes', p => { p.romance.base.style = 'old'; R.rAddLimit(p, 'voice'); });
    const t = C.addTag(d, '40-е');
    const card = R.rAddFromCatalog(b, 'dance', { tags: [t.id] });
    card.with = { 'hedy barlow': 'usual' };
    b.romance.wishes.push(R.fixRWish({ t: 'дом', voiced: true, mes: 3 }));
    d.profiles[b.key] = b;
    const cp = C.copyProfile(b, 'Bucky Barnes@1943', 'Bucky Barnes');
    assert.equal(cp.romance.cards[0].name, 'Зовёт танцевать');
    assert.deepEqual(cp.romance.cards[0].with, {});
    assert.equal(cp.romance.wishes[0].voiced, false);
    assert.equal(cp.romance.base.style, 'old');
    const ex = C.exportProfile(d, b.key);
    assert.deepEqual(ex.tags.map(x => x.name), ['40-е'], 'тег карточки романтики едет с профилем');
    const dst = mk('Bucky Barnes');
    const n = C.mergeProfile(dst, C.fixProfile(JSON.parse(JSON.stringify(b)), b.key, b.name));
    assert.ok(n >= 3);
    assert.equal(dst.romance.base.style, 'old');
    assert.equal(dst.romance.cards.length, 1);
    assert.equal(dst.romance.base.hard.length, 1);
    assert.equal(C.mergeProfile(dst, C.fixProfile(JSON.parse(JSON.stringify(b)), b.key, b.name)), 0, 'повтор — без дублей');
    // всё целиком: мечты на потом сливаются
    d.dreams.push({ id: 'f1', t: 'танец под снегом', who: [], where: 'двор', done: false });
    const d2 = C.emptyData();
    const r = C.importOwn(d2, C.exportAll(d));
    assert.equal(r.kind, 'all');
    assert.equal(d2.dreams.length, 1);
    assert.equal(R.dreamsHere(d2.dreams, { place: 'Бруклин · Двор у дома' })[0].hit, true);
});

test('градус нежности: дуется — тише, скучает в разлуке — громче, ей плохо — бережнее', () => {
    const b = mk('Bucky');
    assert.equal(R.warmthNow(b).lvl, 3);
    assert.equal(R.warmthNow(b, { state: 'sulky' }).lvl, 2);
    assert.equal(R.warmthNow(b, { state: 'sad', apart: true }).lvl, 4);
    assert.equal(R.warmthNow(b, { partnerHurt: 3, occasion: true }).lvl, 5);
    assert.deepEqual(R.warmthNow(b, { sleep: 2 }).why, ['не выспался']);
});

test('машина романтики: разбор ответа, сила кубиком d20', () => {
    const j = { cards: [{ name: 'Письмо в кармане', cat: 'words', state: 'yes', role: 'gives', power: 2, when: ['apart', 'day'], where: 'any', text: 'Пишет ей короткие письма.', ex: 'Записка: «Вернусь к ужину».', why: 'в сороковых писал письма с фронта' }, { name: '' }] };
    const out = R.parseRMachine(j, { dice: true, rng: () => 0.95 });
    assert.equal(out.length, 1);
    assert.equal(out[0].k.power, 5);
    assert.equal(out[0].d20, 20);
    assert.deepEqual(out[0].k.when, ['apart', 'day']);
    assert.equal(out[0].k.src, 'gen');
    const m = R.rmachineMessages({ who: 'Bucky', n: 3, vibes: ['old'] });
    assert.match(m[0].content, /не приторно и не инфантильно/);
    assert.match(m[0].content, /Ровно 3 карточек/);
    assert.match(m[1].content, /старомодное/);
});

test('каталог: у каждой карточки по умолчанию есть описание для модели', () => {
    const p = mk('Bucky');
    const k = R.rAddFromCatalog(p, 'notes');
    assert.equal(k.cat, 'words');
    assert.equal(rcardById('notes').d.length > 10, true);
    assert.equal(R.rAddFromCatalog(p, 'notes'), k, 'второй раз — та же');
    assert.equal(R.rAddFromCatalog(p, 'нет-такого'), null);
});
