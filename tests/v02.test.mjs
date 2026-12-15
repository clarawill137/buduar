// node --test tests/ — Будуар 0.2–0.3: вайбы (0.3 — горят по Life), общее → Правила сцены Life, лимит, пауза, журнал поста,
// файлы, перенос из Character Chemistry.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';

const seq = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)]; };
const mk = (name, f) => { const p = C.newProfile(name, name); f?.(p); return p; };
const D = () => C.fixData({});

test('данные 0.1/0.2 → 0.3: заводские вайбы по Life, у фетишей — в игре, без вайбов; старый свой режим — на Life по словам', () => {
    const old = { v: 1, profiles: { 'Bucky Barnes': { name: 'Bucky Barnes', kinks: [{ k: 'praise', name: 'Похвала' }] } }, fantasies: [] };
    const d = C.fixData(old);
    assert.equal(d.v, 4);
    assert.deepEqual(d.modes.map(m => m.id), ['flirt', 'spark']);
    assert.ok(d.modes.every(m => m.factory && Array.isArray(m.life) && !('cond' in m) && !('auto' in m)));
    assert.deepEqual(d.modes[0].life, ['st:playful', 'beh:flirt', 'beh:tease']);
    assert.deepEqual(d.modes[1].life, ['st:aroused', 'beh:desire']);
    assert.deepEqual(d.common, []);
    assert.deepEqual(d.tags, []);
    const k = d.profiles['Bucky Barnes'].kinks[0];
    assert.equal(k.on, true);
    assert.deepEqual(k.modes, []);
    assert.equal(d.profiles['Bucky Barnes'].max, null);
    // заводской вайб удалить нельзя — только вернуть как было
    d.modes[0].life = ['beh:joke'];
    assert.ok(C.dropMode(d, 'flirt'));
    assert.deepEqual(d.modes.find(m => m.id === 'flirt').life, ['st:playful', 'beh:flirt', 'beh:tease']);
    assert.equal(C.fixData({ modes: [] }).modes.length, 2, 'пустой список — заводские возвращаются');
    // 0.2: свой режим со своим условием → вайб на состояния Life по словам
    const v2 = C.fixData({ v: 2, modes: [{ id: 'flirt', name: 'Флирт', ico: '😏', cond: 'x', auto: true }, { id: 'mabc00001', name: 'Скучает', ico: '🌙', cond: 'тоскует по ней, когда её нет', auto: true }] });
    assert.deepEqual(v2.modes.find(m => m.id === 'flirt').life, ['st:playful', 'beh:flirt', 'beh:tease'], 'заводской 0.2 — заводские сигналы');
    assert.deepEqual(v2.modes.find(m => m.id === 'mabc00001').life, ['st:sad', 'beh:needy']);
    assert.deepEqual(C.fixMode({ id: 'mabc00002', name: 'Своё', life: ['st:playful', 'чушь', 'beh:Flirt', 'beh:flirt'] }).life, ['st:playful', 'beh:flirt'], 'только сигналы Life, без дублей');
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

test('вайб: горит по Life; фетиши к вайбу, фазы пусто → только в вайбе; заметка — только его, без пересказа состояния', () => {
    const d = D();
    const b = mk('Bucky Barnes', p => { p.modeNotes.flirt = { note: 'грубовато, по-бруклински, подколами' }; });
    const tease = b.kinks[b.kinks.push(C.fixKink({ name: 'Дразнит', chance: 100, modes: ['flirt'] })) - 1];
    assert.deepEqual(C.kinkPhases(tease), [], 'привязан к вайбу без фаз — только в вайбе');
    assert.equal(C.eligible(b, tease, { phase: 'act', scene: {} }).ok, false);
    assert.equal(C.eligible(b, tease, { phase: 'mode', modes: ['flirt'], scene: {} }).ok, true);
    assert.equal(C.eligible(b, tease, { phase: 'mode', modes: ['spark'], scene: {} }).ok, false);
    assert.equal(C.eligible(b, tease, { phase: 'mode', modes: ['spark', 'flirt'], scene: {} }).ok, true, 'горят два — годится привязанное к любому');
    // сигналы Life → вайбы
    assert.deepEqual(C.lifeSignals({ id: 'playful' }, { desire: 2, shy: 0 }), ['st:playful', 'beh:desire']);
    assert.deepEqual(C.vibesOf(d.modes, ['st:playful']), ['flirt']);
    assert.deepEqual(C.vibesOf(d.modes, ['beh:desire', 'beh:tease']), ['flirt', 'spark']);
    assert.deepEqual(C.vibesOf(d.modes, ['st:sad']), []);
    const h = mk('Hedy Barlow');
    const people = (vibes) => [{ key: b.key, name: 'Bucky Barnes', p: b, partner: { name: 'Hedy Barlow', p: h }, vibes }, { key: h.key, name: 'Hedy Barlow', user: true, p: h, partner: { name: 'Bucky Barnes', p: b }, vibes: [] }];
    const S0 = { outside: false, wishes: false, gestureChance: 0 };
    const on = C.buildPrompt({ people: people(['flirt']), mood: {}, modes: d.modes, rng: seq(0.01), userName: 'Hedy Barlow', settings: S0 });
    assert.match(on.life, /Будуар — Bucky сейчас: флирт\. как это у него: флирт — грубовато, по-бруклински/);
    assert.match(on.life, /к месту \(кубик\): Bucky — Дразнит/);
    assert.doesNotMatch(on.life, /контекст, а не цель|задано игроком|игривое или/, 'состояние модели говорит Life — Будуар его не пересказывает');
    assert.deepEqual(on.modes, { [b.key]: ['flirt'] });
    const none = C.buildPrompt({ people: people([]), mood: {}, modes: d.modes, rng: seq(0.01), userName: 'Hedy Barlow', settings: S0 });
    assert.doesNotMatch(none.life, /сейчас:/);
    // горит, а своего к нему ничего — молчим и не пишем «модель знала»
    const bare = C.buildPrompt({ people: people(['spark']), mood: {}, modes: d.modes, rng: seq(0.01), userName: 'Hedy Barlow', settings: S0 });
    assert.doesNotMatch(bare.life, /сейчас:/);
    assert.deepEqual(bare.modes, {});
    const off = C.buildPrompt({ people: people(['flirt']), mood: {}, modes: d.modes, rng: seq(0.01), settings: { ...S0, modesOn: false } });
    assert.doesNotMatch(off.life, /флирт/, 'вайбы выключены — ни слова');
    // в постели вайбы не нужны — там фазы Life
    const hot = C.buildPrompt({ people: people(['flirt']), mood: { intimOn: true }, modes: d.modes, rng: seq(0.01), userName: 'Hedy Barlow', settings: S0 });
    assert.doesNotMatch(hot.life, /сейчас: флирт/);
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

test('🌐 общее 0.2 → правило Life «Правила сцены»: фазы и вайбы — «когда» словами, пусто — всегда; в заметку Будуара не идёт', () => {
    const d = D();
    const a = C.commonRule({ name: 'Запах', text: 'одна деталь запаха рядом с {{char}}', chance: 60, power: 2 }, d.modes);
    assert.deepEqual(a, { name: 'Запах', hint: 'одна деталь запаха рядом с {{char}}', when: '', always: true, chance: 60, prio: 1, off: false, src: 'buduar' });
    const b = C.commonRule({ name: 'В постели', text: 'тягуче', chance: 100, power: 4, phases: ['fore', 'act'], on: false }, d.modes);
    assert.equal(b.when, 'в сцене близости: прелюдия или секс');
    assert.deepEqual([b.always, b.chance, b.prio, b.off], [false, 100, 3, true]);
    const c = C.commonRule({ name: 'Флирт', text: 'искры в разговоре', modes: ['flirt', 'spark'] }, d.modes);
    assert.equal(c.when, 'кто-то в сцене — флирт или искра');
    assert.equal(C.commonRule({ name: 'пусто' }, d.modes), null, 'без текста — нечего переносить');
    // в самой заметке Будуара общего больше нет
    const p = mk('Bucky Barnes');
    const out = C.buildPrompt({ people: [{ key: p.key, name: 'Bucky Barnes', p, partner: null, vibes: [] }], mood: {}, common: [C.fixCommon({ name: 'x', text: 'для всех', chance: 100 })], modes: d.modes, rng: seq(0.5), settings: { outside: false, wishes: false } });
    assert.equal(out.life, '');
    assert.equal(out.common, undefined);
    assert.equal(C.rollCommon, undefined);
});

test('{{char}} в «как это у него» — его имя', () => {
    const b = mk('Bucky Barnes');
    C.addFromCatalog(b, 'praise', { chance: 100, text: '{{char}} хвалит {{user}} шёпотом' });
    const out = C.buildPrompt({ people: [{ key: b.key, name: 'Bucky Barnes', p: b, partner: { name: 'Hedy Barlow', p: null } }], mood: { intimOn: true }, rng: seq(0.01), userName: 'Hedy Barlow' });
    assert.match(out.life, /Bucky хвалит Hedy шёпотом/);
    assert.match(out.life, /не переносить на других и не приписывать Hedy/);
});

test('Летописец: у Будуара больше нет своего вопроса про режимы — только сторож; поле mode из старых ответов не трогает', () => {
    assert.equal(C.MODE_RULE, undefined);
    assert.equal(C.modesInput, undefined);
    assert.equal(C.modeChanges, undefined);
    assert.doesNotMatch(C.GUARD_RULE, /mode/);
    const b = mk('Bucky Barnes');
    const g = C.guardApply({ post: 'Он улыбнулся.', j: { bd: { mode: { Bucky: 'flirt' } } }, people: [{ name: 'Bucky Barnes', p: b }] });
    assert.deepEqual(Object.keys(g).sort(), ['broke', 'rseen', 'rvoiced', 'seen', 'voiced']);
    // настройки 0.2, которых больше нет, убираются
    const s = C.cfgFix({ modesAuto: false, commonOn: true, commonMax: 3, indMode: true, indRolls: true, fab: true, fabPos: { mobile: { x: 1, y: 1 } } });
    for (const k of ['modesAuto', 'commonOn', 'commonMax', 'indMode', 'indRolls', 'fab', 'fabPos']) assert.ok(!(k in s), k);
    assert.equal(s.modesOn, true);
});

test('журнал поста: ступени, желания — свайп откатывает и возвращает; записи 0.2 о режимах — без дела', () => {
    const d = D();
    const b = mk('Bucky Barnes');
    const h = mk('Hedy Barlow');
    d.profiles[b.key] = b;
    d.profiles[h.key] = h;
    const praise = C.addFromCatalog(b, 'praise', { state: 'fantasy' });
    b.wishes.push({ id: 'w1', t: 'чтобы она осталась', hidden: true, voiced: false, mes: null });
    const st = {};
    const list = [];
    C.applySeen(d, [{ who: 'Bucky Barnes', key: b.key, kid: praise.id }], () => 'Hedy Barlow', 7, list);
    C.applyVoiced(d, [{ who: 'Bucky Barnes', key: b.key, wid: 'w1' }], 7, list);
    list.push({ t: 'mode', who: 'Bucky Barnes', key: b.key, from: 'none', to: 'flirt', prev: null, next: { id: 'flirt', auto: true, mes: 7 } });
    assert.equal(C.withStatus(praise, 'Hedy Barlow'), 'once');
    assert.equal(b.wishes[0].voiced, true);
    C.undoJournal(d, st, list);
    assert.equal(C.withStatus(praise, 'Hedy Barlow'), 'never', 'ступень откатилась');
    assert.equal(b.wishes[0].voiced, false);
    C.redoJournal(d, st, list);
    assert.equal(C.withStatus(praise, 'Hedy Barlow'), 'once');
    assert.equal(b.wishes[0].voiced, true);
    assert.deepEqual(st, {}, 'запись 0.2 о режиме ничего не заводит');
    assert.equal(C.applyModes, undefined);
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

test('Character Chemistry → Будуар: режимы в фазы и вайбы, сила 10→5, выключенные — на паузе, свои режимы — вайбы на Life, общее — в правила Life', () => {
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
            constructor: { enabled: true, maxInjectsPerTurn: 2, prompts: [{ label: 'Запах', text: 'деталь запаха', strength: 4, chance: 60, enabled: true }, { label: 'Тише', text: 'тише', strength: 9, chance: 100, enabled: false }] },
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
    assert.ok(jm && jm.ico === '😤' && !('cond' in jm));
    assert.deepEqual(jm.life, ['beh:jealous'], 'свой режим CCM — вайб на «ревнует» из Поведения на сцену');
    assert.deepEqual([by('Метит').modes, C.kinkPhases(by('Метит'))], [[jm.id], []]);
    assert.equal(p.max, 2);
    assert.equal(p.ava, 'data:image/webp;base64,AAAA');
    assert.ok(d.tags.some(t => t.name === 'Modern AU') && p.tags.length === 1);
    assert.equal(C.ccmTake(d, P, 0, 'Bucky Barnes', 'Bucky Barnes'), 0, 'второй раз — без дублей');
    // общие промпты — правилами Life: «всегда», шанс как был, сила → приоритет
    assert.deepEqual(C.ccmCommonRules(P), [
        { name: 'Запах', hint: 'деталь запаха', always: true, chance: 60, prio: 2, off: false, src: 'ccm' },
        { name: 'Тише', hint: 'тише', always: true, chance: 100, prio: 3, off: true, src: 'ccm' },
    ]);
    assert.deepEqual(d.common, [], 'в Будуар общее больше не кладём');
    assert.equal(C.ccmTakeCommon, undefined);
    // профиль-экспорт и сами настройки расширения тоже понимаем
    assert.equal(C.ccmParse({ format: 'character-chemistry-profile', version: 1, profile: lib.settings.characters[0], modeDefinitions: lib.settings.modeDefinitions, tags: lib.settings.tags }).chars.length, 1);
    assert.equal(C.ccmParse(lib.settings).chars.length, 1);
    assert.equal(C.ccmParse({ hello: 1 }), null);
});

test('Character Chemistry → Life 1.7: режимы не про близость уходят в инстинкты Life, близость остаётся в Будуаре', () => {
    const lib = { characters: [{ name: 'Bucky Barnes', modes: {
        flirt: [{ label: 'Подколы', text: 'дразнит {{user}}', strength: 6, chance: 80 }],
        mode_cur: [{ label: 'Любопытный обмен', text: 'замечает разницу в опыте и сам начинает разговор', strength: 5, chance: 40 }],
        mode_sp: [{ label: 'Жар', text: 'прижимает ближе', strength: 7, chance: 50 }],
    } }], modeDefinitions: { mode_cur: { id: 'mode_cur', name: 'Curious', icon: 'fa-magnifying-glass', condition: 'Curious, fascinated, eager to learn.' }, mode_sp: { id: 'mode_sp', name: 'Страсть', icon: 'fa-fire', condition: 'сильное влечение' } } };
    const P = C.ccmParse(lib);
    const d = D();
    const got = [];
    const n = C.ccmTake(d, P, 0, 'Bucky Barnes', 'Bucky Barnes', (def, pr) => { got.push([def.id, def.name, pr.label]); return 1; });
    assert.deepEqual(got, [['mode_cur', 'Curious', 'Любопытный обмен']], 'в Life — только Curious');
    assert.equal(n, 3, 'Подколы и Жар — в Будуар, Curious — в Life (1)');
    const p = d.profiles['Bucky Barnes'];
    assert.ok(p.kinks.some(k => k.name === 'Подколы') && p.kinks.some(k => k.name === 'Жар') && !p.kinks.some(k => k.name === 'Любопытный обмен'));
    assert.equal(C.ccmIntimate('mode_sp', lib.modeDefinitions.mode_sp), true, '«Страсть» — близость');
    assert.equal(C.ccmIntimate('mode_cur', lib.modeDefinitions.mode_cur), false);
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
