// node --test tests/ — Будуар 0.2: режимы, общее, лимит, пауза, журнал поста, файлы, перенос из Character Chemistry.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';

const seq = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)]; };
const mk = (name, f) => { const p = C.newProfile(name, name); f?.(p); return p; };
const D = () => C.fixData({});

test('данные 0.1 → 0.2: заводские режимы, пустое общее и теги, у фетишей — в игре, без режимов', () => {
    const old = { v: 1, profiles: { 'Bucky Barnes': { name: 'Bucky Barnes', kinks: [{ k: 'praise', name: 'Похвала' }] } }, fantasies: [] };
    const d = C.fixData(old);
    assert.equal(d.v, 2);
    assert.deepEqual(d.modes.map(m => m.id), ['flirt', 'spark']);
    assert.ok(d.modes.every(m => m.factory && m.auto));
    assert.deepEqual(d.common, []);
    assert.deepEqual(d.tags, []);
    const k = d.profiles['Bucky Barnes'].kinks[0];
    assert.equal(k.on, true);
    assert.deepEqual(k.modes, []);
    assert.equal(d.profiles['Bucky Barnes'].max, null);
    // заводской режим удалить нельзя — только вернуть как было
    d.modes[0].cond = 'моё';
    assert.ok(C.dropMode(d, 'flirt'));
    assert.equal(d.modes.find(m => m.id === 'flirt').cond.startsWith('игривое'), true);
    assert.equal(C.fixData({ modes: [] }).modes.length, 2, 'пустой список — заводские возвращаются');
});

test('пауза и лимит профиля: ⏸ не бросается; 0 — только взведённое в пульте', () => {
    const b = mk('Bucky Barnes');
    const a = C.addFromCatalog(b, 'praise', { chance: 100 });
    const w = C.addFromCatalog(b, 'whisper', { chance: 100 });
    const n = C.addFromCatalog(b, 'neck', { chance: 100 });
    const cx = (o = {}) => ({ phase: 'act', scene: {}, ...o });
    assert.equal(C.rollFor(b, cx(), seq(0.01)).pick.length, 2, 'общий лимит 2');
    b.max = 1;
    assert.equal(C.rollFor(b, cx(), seq(0.01)).pick.length, 1, 'свой лимит 1');
    b.max = 0;
    assert.equal(C.rollFor(b, cx(), seq(0.01)).pick.length, 0, '0 — кубик молчит');
    const r = C.rollFor(b, cx({ scene: { focus: [a.id, w.id] } }), seq(0.01));
    assert.deepEqual(r.pick.map(x => x.k.id).sort(), [a.id, w.id].sort(), 'фокус идёт и при 0');
    b.max = null;
    n.on = false;
    assert.equal(C.eligible(b, n, cx()).why, 'на паузе');
    assert.ok(!C.rollFor(b, cx(), seq(0.01)).all.some(x => x.k === n));
    assert.equal(C.limitOf({ max: null }, { focusMax: 3 }), 3);
});

test('честный отбор: при pickBy=fair сила не решает', () => {
    const b = mk('Bucky Barnes');
    for (let i = 0; i < 6; i++) b.kinks.push(C.fixKink({ name: `k${i}`, power: i < 3 ? 5 : 1, chance: 100, phases: ['act'] }));
    const strong = C.rollFor(b, { phase: 'act', scene: {} }, seq(0.01), { ...C.DEF, focusMax: 2 }).pick;
    assert.ok(strong.every(x => x.k.power === 5), 'по умолчанию — сильные');
    const seen = new Set();
    for (const r of [0.01, 0.3, 0.6, 0.95]) for (const x of C.rollFor(b, { phase: 'act', scene: {} }, seq(0.01, r, r, r, r, r, r, r), { ...C.DEF, focusMax: 2, pickBy: 'fair' }).pick) seen.add(x.k.power);
    assert.ok(seen.has(1), 'честно — попадают и слабые');
});

test('режим: фетиши к режиму, фазы пусто → только в режиме; заметка «сейчас — флирт» (авто — контекст, руками — держать)', () => {
    const d = D();
    const b = mk('Bucky Barnes', p => { p.modeNotes.flirt = { note: 'грубовато, по-бруклински, подколами' }; });
    const tease = b.kinks[b.kinks.push(C.fixKink({ name: 'Дразнит', chance: 100, modes: ['flirt'] })) - 1];
    assert.deepEqual(C.kinkPhases(tease), [], 'привязан к режиму без фаз — только в режиме');
    assert.equal(C.eligible(b, tease, { phase: 'act', scene: {} }).ok, false);
    assert.equal(C.eligible(b, tease, { phase: 'mode', mode: 'flirt', scene: {} }).ok, true);
    assert.equal(C.eligible(b, tease, { phase: 'mode', mode: 'spark', scene: {} }).ok, false);
    const h = mk('Hedy Barlow');
    const people = (mode) => [{ key: b.key, name: 'Bucky Barnes', p: b, partner: { name: 'Hedy Barlow', p: h }, mode }, { key: h.key, name: 'Hedy Barlow', user: true, p: h, partner: { name: 'Bucky Barnes', p: b }, mode: null }];
    const auto = C.buildPrompt({ people: people({ id: 'flirt', auto: true }), mood: {}, modes: d.modes, rng: seq(0.01), userName: 'Hedy Barlow', settings: { outside: false, wishes: false, gestureChance: 0 } });
    assert.match(auto.life, /Bucky сейчас — флирт \(игривое/);
    assert.match(auto.life, /контекст, а не цель/);
    assert.match(auto.life, /как это у него: грубовато, по-бруклински/);
    assert.match(auto.life, /к месту \(кубик\): Bucky — Дразнит/);
    assert.deepEqual(auto.modes, { [b.key]: 'flirt' });
    const hand = C.buildPrompt({ people: people({ id: 'flirt', auto: false }), mood: {}, modes: d.modes, rng: seq(0.01), userName: 'Hedy Barlow', settings: { outside: false, wishes: false, gestureChance: 0 } });
    assert.match(hand.life, /задано игроком — держи/);
    const none = C.buildPrompt({ people: people({ id: 'none', auto: true }), mood: {}, modes: d.modes, rng: seq(0.01), userName: 'Hedy Barlow', settings: { outside: false, wishes: false, gestureChance: 0 } });
    assert.doesNotMatch(none.life, /сейчас —/);
    const off = C.buildPrompt({ people: people({ id: 'flirt', auto: true }), mood: {}, modes: d.modes, rng: seq(0.01), settings: { modesOn: false, outside: false, wishes: false, gestureChance: 0 } });
    assert.doesNotMatch(off.life, /флирт/, 'режимы выключены — ни слова');
});

test('🔕 молчит в этом чате: ни основы, ни фетишей — а границы уходят', () => {
    const b = mk('Bucky Barnes', p => C.applyPreset(p, 'gentle'));
    C.addFromCatalog(b, 'praise', { chance: 100 });
    const out = C.buildPrompt({ people: [{ key: b.key, name: 'Bucky Barnes', p: b, partner: null, mute: true, mode: { id: 'flirt', auto: true } }], mood: { intimOn: true }, rng: seq(0.01), modes: D().modes });
    assert.equal(out.life, '');
    assert.match(out.end, /НИКОГДА: никакого удушья/);
    const cold = C.buildPrompt({ people: [{ key: b.key, name: 'Bucky Barnes', p: b, partner: null, mute: true, mode: { id: 'flirt', auto: true } }], mood: {}, rng: seq(0.01), modes: D().modes });
    assert.equal(cold.life, '');
});

test('🌐 общее: фазы и режимы, у каждой свой кубик, лимит; {{char}} и {{user}} подставляются', () => {
    const d = D();
    d.common.push(C.fixCommon({ name: 'Запах', text: 'одна деталь запаха рядом с {{char}} и {{user}}', chance: 100 }));
    d.common.push(C.fixCommon({ name: 'В постели', text: 'тягуче', chance: 100, phases: ['act'] }));
    d.common.push(C.fixCommon({ name: 'Флирт', text: 'искры в разговоре', chance: 100, modes: ['flirt'] }));
    d.common.push(C.fixCommon({ name: 'Выкл', text: 'нет', chance: 100, on: false }));
    d.common.push(C.fixCommon({ name: 'Редко', text: 'иногда', chance: 0 }));
    const names = (o) => C.rollCommon(d.common, o, seq(0.5), { ...C.DEF, commonMax: 9 }).map(x => x.c.name).sort();
    assert.deepEqual(names({ phase: 'out' }), ['Запах']);
    assert.deepEqual(names({ phase: 'act' }), ['В постели', 'Запах']);
    assert.deepEqual(names({ phase: 'out', modes: ['flirt'] }), ['Запах', 'Флирт']);
    assert.equal(C.rollCommon(d.common, { phase: 'act' }, seq(0.5), { ...C.DEF, commonMax: 1 }).length, 1, 'лимит');
    const b = mk('Bucky Barnes');
    const out = C.buildPrompt({ people: [{ key: b.key, name: 'Bucky Barnes', p: b, partner: null, mode: null }], mood: {}, common: d.common, modes: d.modes, rng: seq(0.5), userName: 'Hedy Barlow', charName: 'Bucky Barnes', settings: { commonMax: 1, outside: false, wishes: false } });
    assert.match(out.life, /для всей сцены \(кубик\): Запах .*рядом с Bucky и Hedy/);
    assert.equal(out.common.length, 1);
    const offAll = C.buildPrompt({ people: [], mood: {}, common: d.common, rng: seq(0.5), settings: { commonOn: false } });
    assert.equal(offAll.life, '');
});

test('{{char}} в «как это у него» — его имя', () => {
    const b = mk('Bucky Barnes');
    C.addFromCatalog(b, 'praise', { chance: 100, text: '{{char}} хвалит {{user}} шёпотом' });
    const out = C.buildPrompt({ people: [{ key: b.key, name: 'Bucky Barnes', p: b, partner: { name: 'Hedy Barlow', p: null } }], mood: { intimOn: true }, rng: seq(0.01), userName: 'Hedy Barlow' });
    assert.match(out.life, /Bucky хвалит Hedy шёпотом/);
    assert.match(out.life, /не переносить на других и не приписывать Hedy/);
});

test('Летописец: режимы — вход, разбор только живых смен, ручной не трогает', () => {
    const d = D();
    d.modes.push({ id: 'mjealous1', name: 'Ревнует', ico: '😤', cond: 'ревнует к чужому вниманию', auto: true, factory: false });
    d.modes.push({ id: 'mhand0001', name: 'Только руками', ico: '✦', cond: '', auto: false, factory: false });
    const b = mk('Bucky Barnes', p => { p.modeNotes.flirt = { cond: 'подкалывает и улыбается краем рта' }; });
    const n = mk('Natasha Romanoff');
    const people = [{ name: 'Bucky Barnes', p: b, mode: { id: 'none', auto: true } }, { name: 'Natasha Romanoff', p: n, mode: { id: 'spark', auto: false } }, { name: 'Hedy Barlow', p: mk('Hedy Barlow'), mode: null, user: true }];
    const inp = C.modesInput(people, d.modes);
    assert.match(inp, /flirt — Флирт/);
    assert.match(inp, /mjealous1 — Ревнует: ревнует к чужому вниманию/);
    assert.doesNotMatch(inp, /mhand0001/, 'режим «только руками» Летописцу не показываю');
    assert.match(inp, /Bucky Barnes: сейчас none; flirt у него — подкалывает/);
    assert.doesNotMatch(inp, /Natasha/, 'ручной — не спрашиваю');
    assert.doesNotMatch(inp, /Hedy/, 'за неё режим не ведётся');
    const ch = C.modeChanges({ mode: { Bucky: 'mjealous1', 'Natasha Romanoff': 'flirt', Hedy: 'flirt', Чужой: 'flirt' } }, people, d.modes);
    assert.deepEqual(ch, [{ who: 'Bucky Barnes', key: b.key, from: 'none', to: 'mjealous1' }]);
    assert.deepEqual(C.modeChanges({ mode: { Bucky: 'mhand0001' } }, people, d.modes), [], 'не-авто режим Летописцу не даётся');
    assert.deepEqual(C.modeChanges({ mode: { Bucky: 'none' } }, people, d.modes), [], 'и так none');
    const g = C.guardApply({ post: 'Он улыбнулся.', j: { bd: { mode: { Bucky: 'flirt' } } }, people, modes: d.modes });
    assert.deepEqual(g.mode.map(x => x.to), ['flirt']);
    assert.deepEqual(C.guardApply({ post: '', j: { bd: { mode: { Bucky: 'flirt' } } }, people, modes: d.modes, settings: { ...C.DEF, modesAuto: false } }).mode, []);
});

test('журнал поста: режимы, ступени, желания — свайп откатывает и возвращает', () => {
    const d = D();
    const b = mk('Bucky Barnes');
    const h = mk('Hedy Barlow');
    d.profiles[b.key] = b;
    d.profiles[h.key] = h;
    const praise = C.addFromCatalog(b, 'praise', { state: 'fantasy' });
    b.wishes.push({ id: 'w1', t: 'чтобы она осталась', hidden: true, voiced: false, mes: null });
    const st = { mode: {} };
    const list = [];
    C.applySeen(d, [{ who: 'Bucky Barnes', key: b.key, kid: praise.id }], () => 'Hedy Barlow', 7, list);
    C.applyVoiced(d, [{ who: 'Bucky Barnes', key: b.key, wid: 'w1' }], 7, list);
    C.applyModes(st, [{ who: 'Bucky Barnes', key: b.key, from: 'none', to: 'flirt' }], 7, list);
    assert.equal(C.withStatus(praise, 'Hedy Barlow'), 'once');
    assert.equal(b.wishes[0].voiced, true);
    assert.equal(st.mode[b.key].id, 'flirt');
    C.undoJournal(d, st, list);
    assert.equal(C.withStatus(praise, 'Hedy Barlow'), 'never', 'ступень откатилась');
    assert.equal(b.wishes[0].voiced, false);
    assert.equal(st.mode[b.key], undefined);
    C.redoJournal(d, st, list);
    assert.equal(C.withStatus(praise, 'Hedy Barlow'), 'once');
    assert.equal(st.mode[b.key].id, 'flirt');
    // она поставила режим руками после поста — откат его не трогает; ручной Летописец не меняет
    st.mode[b.key] = { id: 'spark', auto: false };
    C.undoJournal(d, st, list);
    assert.equal(st.mode[b.key].id, 'spark');
    assert.deepEqual(C.applyModes(st, [{ who: 'Bucky Barnes', key: b.key, from: 'spark', to: 'none' }], 8, []), []);
});

test('записи постов после удаления: съехали — переезжают, пропали — откат', () => {
    const chat = [{ is_user: true, mes: 'а' }, { mes: 'первый', swipes: ['первый'], swipe_id: 0 }, { is_user: true, mes: 'б' }, { mes: 'второй', swipes: ['второй-0', 'второй'], swipe_id: 1 }];
    const store = { 1: { 0: { ...C.recMark(chat[1], 0), id: 'r1' } }, 3: { 0: { ...C.recMark(chat[3], 0), id: 'r3a' }, 1: { ...C.recMark(chat[3], 1), id: 'r3b' } } };
    chat.splice(1, 1);   // удалили первый ответ: всё после съехало на 1
    const gone = [];
    assert.equal(C.healByText(store, chat, (r) => gone.push(r.id)), true);
    assert.deepEqual(gone, ['r1']);
    assert.equal(store[2][0].id, 'r3a');
    assert.equal(store[2][1].id, 'r3b');
    assert.equal(store[3], undefined);
    // удалили свайп 0: свайп 1 стал 0 — запись находит свой текст
    chat[2].swipes.shift();
    chat[2].swipe_id = 0;
    const gone2 = [];
    C.healByText(store, chat, (r) => gone2.push(r.id));
    assert.deepEqual(gone2, ['r3a']);
    assert.equal(store[2][0].id, 'r3b');
    // правка текста — узнаётся по дате свайпа
    const m = { mes: 'текст', swipes: ['текст'], swipe_id: 0, swipe_info: [{ send_date: 'D1' }] };
    const s2 = { 0: { 0: { ...C.recMark(m, 0), id: 'e' } } };
    m.swipes[0] = 'поправленный текст';
    m.mes = 'поправленный текст';
    const g3 = [];
    C.healByText(s2, [m], (r) => g3.push(r.id));
    assert.deepEqual(g3, []);
});

test('файлы: всё целиком — слить и заменить; профиль — в чужой ключ, режимы и теги не теряются', () => {
    const a = D();
    const b = mk('Bucky Barnes@1943', p => { C.applyPreset(p, 'gentle'); C.addFromCatalog(p, 'praise'); p.modeNotes.flirt = { note: 'по-бруклински' }; });
    a.profiles[b.key] = b;
    a.modes.push({ id: 'mjeal0001', name: 'Ревнует', ico: '😤', cond: 'ревнует', auto: true, factory: false });
    const t = C.addTag(a, '40-е');
    b.tags.push(t.id);
    b.kinks[0].modes.push('mjeal0001');
    b.kinks[0].tags.push(t.id);
    a.common.push(C.fixCommon({ name: 'Запах', text: 'запах', chance: 50 }));
    const all = C.exportAll(a);
    assert.equal(all.format, 'buduar');
    const z = D();
    const r = C.importOwn(z, all);
    assert.equal(r.profiles, 1);
    const zb = z.profiles['Bucky Barnes@1943'];
    assert.equal(zb.kinks[0].name, 'Похвала');
    const zm = z.modes.find(m => m.name === 'Ревнует');
    assert.ok(zm && zb.kinks[0].modes.includes(zm.id), 'свой режим приехал и привязка цела');
    assert.ok(z.tags.some(x => x.name === '40-е') && zb.tags.length === 1);
    assert.equal(z.common.length, 1);
    assert.equal(C.importOwn(z, all).profiles, 0, 'второй раз — без дублей');
    assert.equal(z.profiles['Bucky Barnes@1943'].kinks.length, 1);
    // профиль → в другой ключ (другая эпоха), с совпадением режима по имени
    const one = C.exportProfile(a, b.key);
    const r2 = C.importOwn(z, one, { keyFor: () => ({ key: 'Bucky Barnes@2024', name: 'Bucky Barnes' }) });
    assert.equal(r2.kind, 'one');
    const z2 = z.profiles['Bucky Barnes@2024'];
    assert.equal(z2.kinks[0].modes[0], zm.id, 'режим — свой, по имени');
    assert.equal(z2.modeNotes.flirt.note, 'по-бруклински');
    assert.equal(z.modes.filter(m => m.name === 'Ревнует').length, 1);
    // заменить всё
    const r3 = C.importOwn(z, C.exportAll(D()), { replace: true });
    assert.equal(r3.replaced, true);
    assert.equal(Object.keys(z.profiles).length, 0);
    assert.equal(C.importOwn(z, { format: 'нечто' }), null);
});

test('Character Chemistry → Будуар: режимы в фазы и режимы, сила 10→5, выключенные — на паузе, свои режимы, общее', () => {
    const lib = {
        format: 'character-chemistry-manager', version: 1, settings: {
            modeDefinitions: { flirt: { id: 'flirt', name: 'Flirt', icon: 'fa-star', condition: 'x', auto: true }, mode_abc: { id: 'mode_abc', name: 'Ревнует', icon: 'fa-face-angry', condition: 'ревнует к чужому вниманию', auto: true } },
            tags: [{ id: 't1', name: 'Modern AU', color: '#a98dbd' }],
            characters: [{
                name: 'Bucky Barnes', alias: 'bucky', maxInjectsPerTurn: 2, tagIds: ['t1'], avatar: 'data:image/webp;base64,AAAA',
                modes: {
                    flirt: [{ label: 'Подколы', text: 'дразнит {{user}}', strength: 10, chance: 80, enabled: true }],
                    spicy: [{ label: 'Шёпот', text: 'шепчет', strength: 5, chance: 70 }],
                    sex: [{ label: 'Похвала', text: 'хвалит', strength: 1, chance: 100, enabled: false }],
                    aftercare: [{ label: 'Плед', text: 'укрывает', strength: 6, chance: 100 }],
                    mode_abc: [{ label: 'Метит', text: 'ладонь на пояснице на людях', strength: 8, chance: 50 }],
                },
            }],
            constructor: { enabled: true, maxInjectsPerTurn: 2, prompts: [{ label: 'Запах', text: 'деталь запаха', strength: 4, chance: 60, enabled: true }] },
        },
    };
    const P = C.ccmParse(lib);
    assert.equal(P.chars.length, 1);
    const d = D();
    const n = C.ccmTake(d, P, 0, 'Bucky Barnes', 'Bucky Barnes');
    assert.equal(n, 5);
    const p = d.profiles['Bucky Barnes'];
    const by = (name) => p.kinks.find(k => k.name === name);
    assert.deepEqual([by('Подколы').modes, by('Подколы').phases, by('Подколы').power, by('Подколы').chance], [['flirt'], ['out'], 5, 80]);
    assert.deepEqual([by('Шёпот').modes, by('Шёпот').phases], [['spark'], ['fore']]);
    assert.deepEqual([by('Похвала').phases, by('Похвала').on, by('Похвала').power], [['act', 'peak'], false, 1]);
    assert.deepEqual(by('Плед').phases, ['after']);
    const jm = d.modes.find(m => m.name === 'Ревнует');
    assert.ok(jm && jm.ico === '😤' && /ревнует к чужому/.test(jm.cond));
    assert.deepEqual([by('Метит').modes, C.kinkPhases(by('Метит'))], [[jm.id], []]);
    assert.equal(p.max, 2);
    assert.equal(p.ava, 'data:image/webp;base64,AAAA');
    assert.ok(d.tags.some(t => t.name === 'Modern AU') && p.tags.length === 1);
    assert.equal(C.ccmTake(d, P, 0, 'Bucky Barnes', 'Bucky Barnes'), 0, 'второй раз — без дублей');
    assert.equal(C.ccmTakeCommon(d, P), 1);
    assert.equal(d.common[0].name, 'Запах');
    assert.equal(d.common[0].power, 2);
    // профиль-экспорт и сами настройки расширения тоже понимаем
    assert.equal(C.ccmParse({ format: 'character-chemistry-profile', version: 1, profile: lib.settings.characters[0], modeDefinitions: lib.settings.modeDefinitions, tags: lib.settings.tags }).chars.length, 1);
    assert.equal(C.ccmParse(lib.settings).chars.length, 1);
    assert.equal(C.ccmParse({ hello: 1 }), null);
});

test('теги и режимы: убрать — уходит отовсюду', () => {
    const d = D();
    const p = mk('Bucky Barnes');
    d.profiles[p.key] = p;
    const t = C.addTag(d, 'AU');
    assert.equal(C.addTag(d, 'au').id, t.id, 'по имени без регистра — тот же');
    const k = C.addFromCatalog(p, 'praise');
    k.tags.push(t.id);
    p.tags.push(t.id);
    d.modes.push({ id: 'mxyz00001', name: 'Свой', ico: '✦', cond: 'c', auto: true, factory: false });
    k.modes.push('mxyz00001');
    p.modeNotes.mxyz00001 = { note: 'n', cond: '' };
    d.common.push(C.fixCommon({ name: 'c', text: 't', modes: ['mxyz00001'], tags: [t.id] }));
    C.dropTag(d, t.id);
    assert.deepEqual([p.tags, k.tags, d.common[0].tags], [[], [], []]);
    C.dropMode(d, 'mxyz00001');
    assert.deepEqual([k.modes, p.modeNotes.mxyz00001, d.common[0].modes], [[], undefined, []]);
    assert.ok(!d.modes.some(m => m.id === 'mxyz00001'));
    assert.ok(C.kinkMatch(k, 'похв'));
    assert.ok(!C.kinkMatch(k, 'удушье'));
});

test('удалили два поста разом: ступень откатывается до самого начала', () => {
    const d = D();
    const b = mk('Bucky Barnes');
    d.profiles[b.key] = b;
    const k = C.addFromCatalog(b, 'praise', { state: 'fantasy' });
    const st = { mode: {} };
    const chat = [{ is_user: true, mes: 'а' }, { mes: 'пост 1', swipe_id: 0 }, { is_user: true, mes: 'б' }, { mes: 'пост 2', swipe_id: 0 }];
    const log = {};
    for (const i of [1, 3]) {
        const list = [];
        C.applySeen(d, [{ who: 'Bucky Barnes', key: b.key, kid: k.id }], () => 'Hedy Barlow', i, list);
        log[i] = { 0: { on: true, list, ...C.recMark(chat[i], 0) } };
    }
    assert.equal(C.withStatus(k, 'Hedy Barlow'), 'once');
    assert.equal(k.seenWith[C.nk('Hedy Barlow')], 2);
    chat.splice(1, 3);   // удалила оба ответа и свой пост между ними
    C.healJournal(log, chat, d, st);
    assert.equal(C.withStatus(k, 'Hedy Barlow'), 'never', 'до самого начала');
    assert.deepEqual(log, {});
});
