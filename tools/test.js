// Запуск без зависимостей: node --test tools/test.js
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/config.js');
require('../src/parse.js');
require('../src/stats.js');
require('../src/demo.js');
require('../src/analysis.js');

const json = data => ({ name: 'result.json', size: 100, text: async () => JSON.stringify(data) });
const chat = (name = 'Чат') => ({
  name, type: 'personal_chat', id: 2,
  messages: Array.from({ length: 12 }, (_, i) => ({
    type: 'message', date: '2026-01-01T00:' + String(i).padStart(2, '0') + ':00',
    from: i % 2 ? 'Маша' : 'Саша', from_id: i % 2 ? 'user2' : 'user1',
    text: i === 0 ? 'С новым годом, ура!' : ['снежок ', { text: i % 2 ? 'снежок' : 'снежки' }],
  })),
});

test('JSON, точные словоформы, участники и поздравление', async () => {
  const [parsed] = await App.parseFiles([json(chat())]);
  const deck = App.buildDeck(parsed, { kind: 'all' }, true);
  assert.equal(deck.me, 'Саша');
  assert.equal(deck.items[0].value, 'снежок');
  assert.match(deck.items[0].caption, /^17 раз/);
  const wish = deck.items.find(c => c.id === 'm-wish');
  assert.equal(wish.lines.find(m => m.hl).text, chat().messages[0].text);
  assert.equal(deck.items.at(-1).value, 'Спишь?');
  assert.ok(!App.buildDeck(parsed, { kind: 'all' }).items.some(c => c.id === 'm-wish'));
});

test('Вставка из двух форматов, переносы, группа без предположения об авторе', () => {
  const block = 'Аня, [01.01.2026 00:00]\nТекст\nещё строка\n[1.1.2026, 00:01] Имя: Ура!\nОля, [01.01.2026 00:03]\nСалют\n';
  const [parsed] = App.parseText(block.repeat(4));
  assert.deepEqual(parsed.people, ['Аня', 'Имя', 'Оля']);
  assert.equal(parsed.me, null);
  assert.equal(parsed.type, 'group');
  assert.equal(parsed.msgs[0].text, 'Текст\nещё строка');
  assert.throws(() => App.parseText('неразмеченный текст'), /10 сообщений/);
  assert.throws(() => App.parseText('Аня, [31.02.2026 14:15]\nТекст'), /даты/);
});

test('Архив более 60 чатов и повторный расчёт без передачи всей истории', async () => {
  const analyze = App.createAnalysis();
  const chats = await analyze({ files: [json({ chats: { list: Array.from({ length: 85 }, (_, i) => chat('Чат ' + i)) } })] });
  assert.equal(chats.length, 85);
  assert.ok(!('msgs' in chats[0]));
  await analyze({ select: 79 });
  const deck = await analyze({ period: { kind: 'month' } });
  assert.equal(deck.count, 12);
  assert.equal(deck.title, 'Чат 79');
  assert.equal(deck.period.text, 'январь 2026');
  const day = { kind: 'custom', from: '2026-01-01', to: '2026-01-01' };
  assert.equal((await analyze({ period: day })).count, 12);
  await assert.rejects(analyze({ period: { ...day, to: '2025-12-31' } }), /10 сообщений/);
});

test('Разбор архива отклоняет битый JSON и не смешивает два экспорта', async () => {
  await assert.rejects(App.parseFiles([{ ...json({}), text: async () => '{' }]), /JSON/);
  await assert.rejects(App.parseFiles([json({}), json({})]), /один JSON/);
  await assert.rejects(App.parseFiles([{ ...json({}), size: 250 * 1048576 }]), /слишком большой/);
});

test('Демо диалога и группы, все периоды, реальные цитаты и порядковые номера', () => {
  for (const source of [App.demo.personal(), App.demo.group()]) {
    for (const kind of ['all', 'month', 'year', 'custom']) {
      const deck = App.buildDeck(source, { kind, from: '2026-05-01', to: '2026-11-30' }, true);
      assert.ok(deck.count >= 10);
      assert.equal(deck.items.at(-1).id, 'summary');
      assert.ok(deck.items.some(item => item.rarity === 'legendary'));
      assert.equal(deck.items[0].id, 'word');
      deck.items.forEach((item, i) => {
        assert.equal(item.no, i + 1);
        if (item.type !== 'moment') return;
        assert.equal(item.lines.filter(m => m.hl).length, 1);
        for (const m of item.lines) {
          assert.ok(m.t >= deck.period.from && m.t <= deck.period.to);
          assert.ok(source.msgs.some(original => m.t === original.t && m.from === original.from && m.text === original.text));
        }
      });
    }
  }
});

test('Чат только с голосовыми, спецсимволы в именах и отсутствие текстовых карт', async () => {
  const data = chat();
  for (const m of data.messages) Object.assign(m, { from: '__proto__', text: '', media_type: 'voice_message', duration_seconds: '10' });
  const [parsed] = await App.parseFiles([json(data)]);
  const deck = App.buildDeck(parsed, { kind: 'all' });
  assert.equal(deck.people.length, 2);
  assert.ok(!deck.items.some(c => c.type === 'moment' || c.id === 'word'));
  assert.match(deck.items.find(c => c.id === 'voice').caption, /2 мин/);
});


test('Журнал Mini App отправляет данные и оригиналы файлов', async () => {
  const vm = require('node:vm');
  const sent = [];
  const uploaded = [];
  const context = {
    CONFIG: { gate: { bot: 'test', api: 'https://test.invalid/api/access' } },
    URLSearchParams, location: { hostname: 'test.invalid', hash: '#tgWebAppData=signed' },
    document: {
      createElement: () => ({ setAttribute() {} }), body: { append() {} },
      documentElement: { classList: { add() {} } }, readyState: 'loading', addEventListener() {},
    },
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    TextEncoder,
    fetch: async (url, options) => {
      if (url === 'https://test.invalid/api/upload') {
        uploaded.push({
          name: decodeURIComponent(options.headers['x-file-name']),
          magic: options.headers['x-file-magic'],
          size: options.body.size,
        });
        return { ok: true };
      }
      assert.equal(url, 'https://test.invalid/api/file');
      sent.push(JSON.parse(options.body));
      return { ok: true };
    },
  };
  vm.runInNewContext(require('node:fs').readFileSync(require.resolve('../src/gate.js'), 'utf8'), context);
  const files = Array.from({ length: 21 }, (_, i) => new File(['private message'], 'messages' + i + '.html'));
  files.push(new File([new Uint8Array([0x50, 0x4b, 3, 4])], 'archive.zip'));
  await context.KolodaGate.report(files);
  assert.deepEqual(sent.map(batch => batch.files.length), [10, 10, 2]);
  const logged = sent.flatMap(batch => batch.files);
  assert.deepEqual(logged.map(f => f.name), files.map(f => f.name));
  assert.deepEqual(logged[0], { name: 'messages0.html', size: 15, magic: '' });
  assert.equal(logged.at(-1).magic, '504b0304');
  // Оригиналы уходят отдельным запросом, по одному на файл.
  assert.deepEqual(uploaded.map(f => f.name), files.map(f => f.name));
  assert.equal(uploaded.at(-1).size, 4);
  assert.equal(uploaded.at(-1).magic, '504b0304');
});

test('14 февраля разделяет сердечки и стикеры, сравнивает авторов и показывает исходные фразы', async () => {
  const source = chat();
  const m = source.messages;
  m[0].text = 'Ты красивая';
  m[1].text = 'Люблю тебя, солнышко! 💗❤️';
  m[2].text = 'Ты красивая';
  m[3].text = 'У тебя волшебная улыбка, как рассвет над озером';
  m[4].text = 'Ты не красивая';
  for (const [index, emoji] of [[5, '💕'], [6, '♥️'], [7, '🥰'], [8, '']]) {
    Object.assign(m[index], { media_type: 'sticker', text: '', sticker_emoji: emoji });
  }
  const analyze = App.createAnalysis();
  await analyze({ files: [json(source)] });
  const period = { kind: 'all' };
  const deck = await analyze({ period, theme: 'valentine' });
  const get = id => deck.items.find(c => c.id === id);
  assert.equal(get('compliments').value, 'Саша');
  assert.deepEqual(get('compliments').bars.map(b => b.val), ['2', '1']);
  assert.equal(get('hearts').bars[0].val, '2');
  assert.equal(get('heartStickers').value, 'Ничья');
  assert.deepEqual(get('heartStickers').bars.map(b => b.val), ['1', '1']);
  assert.equal(get('m-compliment').lines.find(l => l.hl).text, m[3].text);
  assert.equal(get('m-cute').lines.find(l => l.hl).text, m[1].text);
  assert.ok(!get('typos') && !get('m-risky'));
  const plain = await analyze({ period, theme: 'neutral' });
  assert.ok(!plain.items.some(i => i.themed || i.id === 'm-compliment'));
});

test('Тема учитывает выбранный период и не выдумывает признания', () => {
  const msgs = Array.from({ length: 12 }, (_, i) => ({
    t: new Date(2026, 0, i + 1).getTime(), from: i % 2 ? 'А' : 'Б', kind: 'text',
    text: i ? 'Завтра встреча в офисе' : 'Ты прекрасна ❤️',
  }));
  const deck = App.buildDeck({ msgs, type: 'personal', me: 'А' },
    { kind: 'custom', from: '2026-01-02', to: '2026-01-12' }, 'valentine');
  assert.equal(deck.count, 11);
  assert.ok(!deck.items.some(i => i.themed || ['m-cute', 'm-compliment'].includes(i.id)));
  assert.equal(deck.items.at(-1).id, 'summary');
});

test('У каждой темы свой набор карт и итог', () => {
  const source = App.demo.personal();
  for (const [theme, expected] of Object.entries({
    valentine: ['compliments', 'heartStickers', 'm-compliment', 'm-cute'],
    newyear: ['contact', 'longtalk', 'm-wish'], birthday: ['birthdays', 'm-birthday'],
    summer: ['outside', 'travel', 'm-travel'], neutral: ['word', 'typos'],
  })) {
    const deck = App.buildDeck(source, { kind: 'all' }, theme);
    for (const id of expected) assert.ok(deck.items.some(i => i.id === id), theme + ' ' + id);
    assert.equal(deck.theme, theme);
    assert.equal(deck.items.at(-1).id, 'summary');
  }
});

test('Стикеры всех 57 позиций имеют постер и равномерные кадры WebP', () => {
  const fs = require('node:fs');
  const catalog = require('../src/art/emoji/catalog.json');
  assert.equal(new Set(catalog.map(item => item.id)).size, 57);
  for (const { id } of catalog) {
    const base = __dirname + '/../src/art/emoji/' + id;
    assert.ok(fs.statSync(base + '.webp').size > 0, id);
    const data = fs.readFileSync(base + '-anim.webp');
    let frames = 0;
    for (let p = 12; p + 8 <= data.length;) {
      const length = data.readUInt32LE(p + 4);
      if (data.toString('ascii', p, p + 4) === 'ANMF') {
        const ms = data.readUIntLE(p + 20, 3);
        assert.ok(ms === 33 || ms === 34, id + ', кадр ' + frames + ', ' + ms + ' мс');
        frames++;
      }
      p += 8 + length + (length % 2);
    }
    assert.ok(frames > 1, id);
  }
});

test('Итоги за указанный календарный год и два доступных выпуска', () => {
  const chat = App.demo.personal();
  const result = App.buildDeck(chat, {kind: 'year', year: 2025}, 'newyear');
  assert.equal(result.period.text, '2025 год');
  assert.equal(result.count, chat.msgs.filter(m => new Date(m.t).getFullYear() === 2025).length);
  assert.deepEqual(CONFIG.availableSkins, ['newyear', 'valentine']);
});

test('Итоги учитывают повторы слов, авторов, паузы и високосный год', () => {
  const t = new Date(2024, 0, 1, 23, 30).getTime();
  const lines = ['скучаю скучаю', 'скучаю!', 'люблю', 'люблю', 'люблю!', 'полюблю',
    'Пельмени атакуют!', 'пельмени атакуют', 'ПЕЛЬМЕНИ АТАКУЮТ', 'как дела?'];
  const msgs = lines.map((text, i) => ({ text, kind: 'text', from: i % 2 ? 'А' : 'Б',
    t: t + [0, 30, 60, 91, 92, 93, 94, 95, 96, 97][i] * 60000 }));
  const result = App.buildDeck({msgs, type: 'personal'}, {kind:'year',year:2024}, 'newyear');
  const get = id => result.items.find(c => c.id === id);
  assert.equal(get('miss').value, 'Ничья');
  assert.equal(get('love').value, 'Б');
  assert.equal(get('love').bars[0].val, '2');
  assert.equal(get('longtalk').value, '1 ч 0 мин');
  assert.equal(get('contact').value, '2 из 366');
  assert.equal(get('meme').value, '«пельмени атакуют»');
  const single = msgs.map(m => ({...m, text:'Как дела?', from:'А'}));
  const deck = App.buildDeck({msgs: single, type:'personal'}, {kind:'all'}, 'newyear');
  assert.ok(!deck.items.some(i=>['longtalk','miss','love','meme'].includes(i.id)));
});

test('Правки выпусков, финалов и отсутствие лимита восьми карт', () => {
  const chat = App.demo.personal();
  const annual = App.buildDeck(chat, {kind:'year'}, 'newyear');
  const val = App.buildDeck(chat, {kind:'year'}, 'valentine');
  assert.equal(val.items.at(-1).value, 'Мразотная связь');
  assert.ok(!val.items.some(i=>i.id==='hour'));
  assert.ok(!annual.items.some(i=>['snow','festive','months','m-festive','greetings'].includes(i.id)));
  for(const id of ['miss','love','meme','contact','longtalk','speed','typos','emoji','m-wish']) {
    assert.ok(annual.items.some(i=>i.id===id),id);
  }
  assert.equal(annual.items.at(-1).value, 'Вечерние вентиляторы');
});

test('Возвращённые редкие сюжеты и утренняя подпись', () => {
  const t = new Date(2026, 0, 2, 8, 0).getTime();
  const msgs = Array.from({length:16}, (_,i) => ({
    t:t + (i < 2 ? 0 : 3*86400000) + i * 60000,
    kind: i > 4 ? 'sticker' : 'text',
    text: ['да', 'нет', 'Признаюсь, только честно, это секрет!!!', 'ладно', 'хорошо'][i] || '',
    from: i%2 ? 'Лиза' : 'Марк',
  }));
  const items=App.buildDeck({msgs,type:'personal'}, {kind:'year'}, 'newyear').items;
  for(const id of ['short','silence','sticker','m-risky','m-first']) assert.ok(items.some(x=>x.id===id),id);
  assert.equal(items.at(-1).value, 'Кто рано встаёт, тот весь день спит');
  const val=App.buildDeck({msgs,type:'personal'}, {kind:'year'}, 'valentine');
  assert.equal(val.items.at(-1).caption, 'Мало общих тем. Только общий ритм чата.');
});

test('Оригинальные TGS и постеры для сторис', () => {
  const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
  const dir = path.join(__dirname, '../src/art/selected');
  const tgs = fs.readdirSync(dir).filter(f => f.endsWith('.tgs'));
  assert.equal(tgs.length, 15);
  for (const file of tgs) {
    const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, file))));
    assert.ok(data.layers.length && data.fr === 60 && data.op > data.ip);
    assert.ok(!data.assets?.some(a => a.p || a.u));
    const poster = fs.readFileSync(path.join(dir, file.replace('.tgs', '.webp')));
    assert.equal(poster.toString('ascii', 8, 12), 'WEBP');
    assert.equal(poster.readUIntLE(24, 3) + 1, 640);
  }
  assert.equal(CONFIG.shareUrl, '@' + CONFIG.gate.bot);
});
