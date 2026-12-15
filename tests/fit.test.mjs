// 0.5 — тело к телу: размер, теснота, первый раз (fit.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../fit.js';
import * as C from '../core.js';

const seq = (...v) => { let n = 0; return () => v[n++ % v.length]; };

test('основа хранит «тело к телу», мусор отбрасывает', () => {
    const p = C.fixProfile({ base: { fit: { size: 'xl', tight: 'бред', first: 'yes', sizeRoll: 'zzz' } } }, 'Баки', 'Баки');
    assert.deepEqual([p.base.fit.size, p.base.fit.tight, p.base.fit.first, p.base.fit.sizeRoll], ['xl', '', 'yes', '']);
    assert.equal(C.fixProfile({}, 'x', 'x').base.fit.size, '');
});

test('кубик размера бросается один раз и запоминается', () => {
    const fit = F.fixFit({ size: 'dice' });
    const a = F.sizeOf(fit, () => 0.99);
    assert.equal(a, 'xl');
    assert.equal(F.sizeOf(fit, () => 0), 'xl', 'второй раз не перебрасывает');
    assert.equal(fit.sizeRoll, 'xl');
});

test('сцена: крупный и тесно — «тесно», напряжены — ещё теснее; первый раз — боль и кровь по кубику', () => {
    const him = { key: 'b', name: 'Баки', p: { base: { fit: F.fixFit({ size: 'l' }) } } };
    const her = { key: 'h', name: 'Хеди', p: { base: { fit: F.fixFit({ tight: 'tight', first: 'yes' }) } } };
    // d6 → 3 (ровно), d20 боли → 15 (больно), d100 крови → 10 (есть)
    const res = F.rollScene([him, her], seq(0.4, 0.7, 0.05));
    assert.equal(res.pairs.length, 1);
    assert.match(res.pairs[0].feel, /тесно/);
    assert.equal(res.first.length, 1);
    assert.equal(res.first[0].pain, 'больно — нужна пауза');
    assert.equal(res.first[0].blood, true);
    assert.match(F.sceneNote(res), /ПЕРВЫЙ раз.*немного крови/);
    assert.match(F.plaqueHtml(res, (x) => x), /🌸 <b>Первый раз<\/b> · Хеди и Баки/);
});

test('сцена кончилась — «уже было», с кем и когда', () => {
    const prof = { h: { base: { fit: F.fixFit({ first: 'yes' }) } } };
    const out = F.closeFirst({ first: [{ key: 'h', name: 'Хеди', with: 'Баки' }] }, (k) => prof[k], '1944-03-10');
    assert.deepEqual(out, ['Хеди']);
    assert.deepEqual([prof.h.base.fit.first, prof.h.base.fit.firstWith, prof.h.base.fit.firstAt], ['no', 'Баки', '1944-03-10']);
});

test('без размера и тесноты — модели ничего', () => {
    assert.equal(F.sceneNote(F.rollScene([{ name: 'a', p: { base: { fit: F.fixFit({}) } } }, { name: 'b', p: { base: { fit: F.fixFit({}) } } }])), '');
});
