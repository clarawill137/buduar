"""Будуар 0.6.1 «с кем» на её чате с настоящим фронтом: профиль Хеди, собранный прошлой версией под Сэма, — подпись, плашка,
   переписать одним тапом, и что из Будуара уходит модели в горячей сцене и в обычной.  python3 tools/real/t_mate.py [модель]"""
import json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__))
# стенд с настоящим фронтом таверны — в st-data/tools/tavern-stand (собранный lib.bundle.js — рядом с tav.py); данные — лёгкая копия её st-data (prep.py)
STAND = next(p for p in (os.environ.get('TAVERN_STAND'), '/home/claude/tav', f'{HERE}/../../../st-data/tools/tavern-stand') if p and os.path.exists(f'{p}/tav.py'))
DATA = os.environ.get('TAVERN_DATA', '/tmp/tavlight')
sys.path.insert(0, STAND)
from tav import Tav
model = sys.argv[1] if len(sys.argv) > 1 else 'google/gemini-4-neon'
D = f'/tmp/tavm_{os.getpid()}'; shutil.copytree(DATA, D)
for f in os.listdir(f'{D}/user/files'):
    if f.startswith('buduar'): os.remove(f'{D}/user/files/{f}')
prof = lambda name, **k: {'key': name, 'name': name, **k}
OLD = {'v': 4, 'profiles': {   # как у неё на снимке: собрано 0.5, полей пары в файле ещё нет
    'Hedy Barlow': prof('Hedy Barlow', base={'style': 'free', 'hard': [{'t': 'фиксация рук'}], 'after': 'Рядом, в тепле, чай вместо виски', 'cold': 'Контроль, связывание, грубость', 'words': {'call': 'по имени, коротко; ласковых имён Сэму не даёт', 'never': 'унижение, приказ сдаться', 'lang': 'тихий русский, мало слов: шёпот'}, 'libido': {'lvl': 2, 'note': 'Тяга к телесной близости как к теплу'}},
        kinks=[{'name': 'Похвала', 'text': 'Верит Сэму на слово, когда он хвалит', 'src': 'card', 'chance': 100, 'power': 3}], wishes=[{'t': 'танец без музыки', 'hidden': True}], romance={'base': {'style': 'free', 'note': 'любит делом'}, 'melts': [{'t': 'тишина рядом'}]}),
    'Bucky Barnes': prof('Bucky Barnes', base={'style': 'tender', 'words': {'call': '«куколка»'}}, kinks=[], romance={'base': {'style': 'old', 'words': {'call': '«куколка»'}}}),
    'Тони Старк': prof('Тони Старк', base={'style': 'free'}, kinks=[], romance={'base': {'style': 'deed', 'note': 'ворчит и чинит'}}),
}}
json.dump(OLD, open(f'{D}/user/files/buduar.json', 'w', encoding='utf8'), ensure_ascii=False)
text = lambda m: m['content'] if isinstance(m['content'], str) else '\n'.join(p.get('text', '') for p in m['content'])
with Tav(data=D, tree='/home/claude/lab') as t:
    print('старт', round(t.start(90), 1), 'чат', round(t.open('1781971991172'), 1)); t.p.wait_for_timeout(9000)
    print('версии', t.ev("() => ({ buduar: globalThis.Buduar?.version, life: globalThis.LifeBridge?.version, люди: SillyTavern.getContext().name1 })"))
    t.ev("(m) => { const c = SillyTavern.getContext(); c.chatCompletionSettings.openrouter_model = m; const s = document.querySelector('#model_openrouter_select'); if (s) { if (![...s.options].some(o => o.value === m)) s.add(new Option(m, m)); s.value = m; } }", model)
    say = lambda: t.ev("() => ({ подпись: [...document.querySelectorAll('#bd-app .bd-f span')].map(x => x.textContent).filter(x => /зовёт/.test(x)), чип: document.querySelector('#bd-app .bd-mate')?.textContent.trim(), плашка: document.querySelector('#bd-app .bd-matefix')?.innerText.replace(/\\s+/g, ' ') || '', зовёт: document.querySelector('[data-bd-in=\"words.call\"]')?.value })")
    tap = lambda s: (t.ev("(s) => document.querySelector(s).click()", s), t.p.wait_for_timeout(700))
    t.ev("() => globalThis.Buduar.open('passion', 'Хеди')"); t.p.wait_for_timeout(1500); print('открыла:', say()); t.p.screenshot(path='/tmp/mate_real_1.png')
    t.plan(full=True, main='— Ладно, — сказал он.', other=json.dumps({'lines': [{'n': 1, 't': '«Баки»; «Джеймс» — когда всерьёз'}, {'n': 7, 't': 'Верит Баки на слово, когда он хвалит'}]}, ensure_ascii=False))
    n = len(t.state()['gen']); tap('[data-bd="mate-redo"]'); t.p.wait_for_timeout(2500); print('переписала:', say())
    g = [x for x in t.state()['gen'][n:] if not x.get('main')]; r = next((x for x in g if 'Профиль собрали с ошибкой' in json.dumps(x.get('messages'), ensure_ascii=False)), None)
    if r: u = text(r['messages'][-1]); print('запрос:', len(u), 'зн.;', u[:120].replace('\n', ' ⏎ '), '…', u[u.index('Строки профиля'):][:700])
    else: print('запроса на переписывание нет', len(g))
    t.p.screenshot(path='/tmp/mate_real_2.png'); tap('[data-bd="mate-ok"]'); tap('[data-bd="mate-open"]'); t.p.screenshot(path='/tmp/mate_real_3.png'); tap('.bd-sheet .bd-btn.primary'); tap('[data-bd="close"]')
    def run(name, intim, here, bed=None):
        t.ev('''([v, here, bed]) => { const c = SillyTavern.getContext(), m = c.chatMetadata.life; m.mood = { ...(m.mood || {}), intim: v }; if (m.heat) m.heat.cur = null; if (m.reply) m.reply.list = {}; m.lust = { ...(m.lust || {}), cur: bed ? { who: bed.map(name => ({ name })) } : null };
            const strip = (o, n = 0) => { if (!o || typeof o !== 'object' || n > 7) return; if (o.scene && typeof o.scene === 'object' && 'intim' in o.scene) { o.scene.intim = 0; o.scene.tone = ''; o.scene.end = false; } for (const k of Object.keys(o)) if (typeof o[k] === 'object') strip(o[k], n + 1); };
            if (v !== 'on') { strip(m); c.chat.slice(-14).forEach(x => strip(x)); c.chat.findLast(x => x.is_user && !x.is_system).mes = 'Хеди наливает себе кофе и садится к окну. «Что на завтрак?»'; }
            window.__here = here; const a = LifeBridge.api; if (!a.__ws) { a.__ws = a.worldState; a.worldState = () => { const w = a.__ws(); return window.__here ? { ...w, scene: { ...(w.scene || {}), characters_present: window.__here } } : w; }; } }''', [intim, here, bed])
        t.plan(full=True, main='<horae>\nlocation: тест\n</horae>\nОн поставил кружку на край раковины и усмехнулся.', other=json.dumps({'items': [], 'bd_go': False, 'bd_lift': []}))
        k = len([g for g in t.state()['gen'] if g.get('main')]); t.swipe(); t.p.wait_for_timeout(2500); t.idle(120); t.p.wait_for_timeout(1200)
        g = [x for x in t.state()['gen'] if x.get('main')][k:]
        if not g: print(name, '— главного запроса нет'); return
        full = '\n'.join(text(m) for m in g[-1]['messages']); lines = [x for x in full.split('\n') if x.startswith(('[Будуар', '[Границы (Будуар', '[Романтика'))]
        print(f'\n═══ {name}: строк Будуара {len(lines)}'); [print('  ', x[:330]) for x in lines]
        print('   Sam в строках Будуара:', any('Sam' in x or 'Сэм' in x for x in lines), '· Хеди и Тони вместе:', any('Тони с Hedy' in x or 'Hedy с Тони' in x for x in lines))
    run('идёт секс, в комнате ещё и Сэм', 'on', ['Hedy Barlow', 'Bucky Barnes', 'Sam Wilson'])
    run('обычная сцена: Хеди, Тони и Сэм', 'auto', ['Hedy Barlow', 'Тони Старк', 'Sam Wilson'])
    run('обычная сцена: Хеди и Баки', 'auto', ['Hedy Barlow', 'Bucky Barnes'])
    print('\nошибки:', [e[:200] for e in t.errs()][:6] or 'нет')
shutil.rmtree(D, ignore_errors=True)
