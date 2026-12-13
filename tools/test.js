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
  assert.equal(deck.items.at(-1).value, 'Ночные совы');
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
