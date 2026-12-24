"""Кого Будуар считает парой у каждого в её чатах и что про это знает Life.  python3 tools/real/t_who.py [id группы …|all]"""
import json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__))
# стенд с настоящим фронтом таверны — в st-data/tools/tavern-stand (собранный lib.bundle.js — рядом с tav.py); данные — лёгкая копия её st-data (prep.py)
STAND = next(p for p in (os.environ.get('TAVERN_STAND'), '/home/claude/tav', f'{HERE}/../../../st-data/tools/tavern-stand') if p and os.path.exists(f'{p}/tav.py'))
DATA = os.environ.get('TAVERN_DATA', '/tmp/tavlight')
sys.path.insert(0, STAND)
from tav import Tav
D = f'/tmp/tavw_{os.getpid()}'; shutil.copytree(DATA, D)
for f in os.listdir(f'{D}/user/files'):
    if f.startswith('buduar'): os.remove(f'{D}/user/files/{f}')   # профили от случайных нажатий обезьянки — не её
ALL = sorted(f[:-5] for f in os.listdir(f'{D}/groups') if f.endswith('.json'))
G = sys.argv[1:] or ['1781971991172']
if G == ['all']: G = ALL
with Tav(data=D, tree='/home/claude/lab') as t:
    t.start(90); t.plan(full=True, main='— Ладно, — сказал он.', other='{}')
    for g in G:
        dt = round(t.open(g), 1); t.p.wait_for_timeout(8000)
        r = t.ev("""async () => { const U = await import('/scripts/extensions/third-party/buduar/ui.js'); const x = SillyTavern.getContext(); const s = LifeBridge.api.senses; const me = U.userName();
            const cm = LifeBridge.api.chatMeta() || {}; const out = { chat: x.getCurrentChatId(), group: x.groups.find(y => y.id === x.groupId)?.name, me, cast: U.cast(), ties: {}, keys: {}, kin: (cm.kin?.links || []).map(l => `${l.a} —${l.rel}→ ${l.b}`), mate: {}, adult: {} };
            for (const n of U.cast()) { out.ties[n] = s.ties(n).map(x => [x.to, x.love ?? '—', x.desire ?? '—', x.closeness ?? '—', x.trust ?? '—']).sort((a, b) => (Number(b[2]) || 0) + (Number(b[1]) || 0) - (Number(a[2]) || 0) - (Number(a[1]) || 0)).slice(0, 4); out.keys[n] = U.keyOf(n); out.mate[n] = U.mateOf?.(n); out.adult[n] = U.ageFor?.(n); }
            const t0 = performance.now(); U.onChatChanged?.(); for (const n of U.cast()) U.mateOf?.(n); const t1 = performance.now(); for (const n of U.cast()) U.mateOf?.(n); out.ms = [t1 - t0, performance.now() - t1].map(x => Math.round(x * 10) / 10);
            const raw = (x.groups.find(y => y.id === x.groupId)?.members || []).map(a => x.characters.find(c => c.avatar === a)?.name); out.gone = raw.filter(n => !U.cast().some(m => LifeBridge.api.sameName(m, n))).map(n => `${n} (${U.ageFor?.(n) ?? '—'})`);
            return out; }""")
        print('\n####', r['group'], '|', r['chat'], '|', dt, 'с | персона', r['me']); print('  состав Будуара:', ', '.join(r['cast']), '| нет:', ', '.join(r['gone']) or '—', '| мс:', r['ms']); print('  родня:', '; '.join(r['kin']) or '—')
        for n, l in r['ties'].items(): print(f"  {n} [{r['keys'][n]}] пара: {r['mate'].get(n)} возраст: {r['adult'].get(n)} | ", '; '.join(f'{x[0]} — л{x[1]} в{x[2]} б{x[3]} д{x[4]}' for x in l))
        t.ev("(me) => globalThis.Buduar.open('passion', me)", r['me']); t.p.wait_for_timeout(1500)
        print('  у персоны на экране:', t.ev("() => [...document.querySelectorAll('#bd-app .bd-f span')].map(x => x.textContent).filter(x => /зовёт/.test(x))"))
        t.ev("() => globalThis.Buduar.close?.()"); t.p.wait_for_timeout(500)
    print('\nошибки:', t.errs()[:6] or 'нет')
shutil.rmtree(D, ignore_errors=True)
