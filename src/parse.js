/* Разбор экспорта Telegram Desktop (JSON или HTML). Работает только локально, без сети. */
(function () {
  const App = (globalThis.App = globalThis.App || {});

  const plain = (v) =>
    Array.isArray(v) ? v.map((p) => (typeof p === 'string' ? p : (p && p.text) || '')).join('') : typeof v === 'string' ? v : '';

  function localTime(m) {
    const s = m.date;
    const x = typeof s === 'string' && s.match(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?/);
    if (x) return new Date(+x[1], +x[2] - 1, +x[3], +x[4], +x[5], +(x[6] || 0)).getTime();
    if (m.date_unixtime) return Number(m.date_unixtime) * 1000;
    return NaN;
  }

  const KIND = { voice_message: 'voice', video_message: 'round', sticker: 'sticker', video_file: 'video', animation: 'gif', audio_file: 'audio' };

  function fromJsonChat(c, ownerId) {
    if (!c || !Array.isArray(c.messages)) return null;
    const type = String(c.type || '');
    if (/channel/.test(type) || type === 'saved_messages' || type === 'bot_chat') return null;
    const ids = new Map(); // from_id -> name
    const msgs = [];
    const names = new Set();
    for (const m of c.messages) {
      if (!m || m.type !== 'message') continue;
      const t = localTime(m);
      if (!Number.isFinite(t)) continue;
      const fid = String(m.from_id || m.from || '?');
      let name = (m.from || '').trim() || 'Без имени';
      if (!ids.has(fid)) {
        // одинаковые имена у разных людей — различаем
        const base = name;
        let suffix = 2;
        while (names.has(name)) name = base + ' ' + suffix++;
        ids.set(fid, name);
        names.add(name);
      }
      name = ids.get(fid);
      const text = plain(m.text_entities && m.text_entities.length ? m.text_entities : m.text).trim();
      let kind = KIND[m.media_type] || (m.photo ? 'photo' : m.file ? 'file' : 'text');
      if (kind === 'text' && !text) continue;
      const msg = { t, from: name, text, kind, dur: Number(m.duration_seconds) || 0, emoji: m.sticker_emoji || '' };
      msgs.push(msg);
    }
    if (msgs.length < 2) return null;
    msgs.sort((a, b) => a.t - b.t);
    const people = [...new Set(ids.values())];
    const isGroup = /group/.test(type) || people.length > 2;
    let me = null;
    if (ownerId && ids.has(ownerId)) me = ids.get(ownerId);
    else if (!isGroup) {
      const otherId = 'user' + c.id;
      const meId = [...ids.keys()].find((id) => id !== otherId);
      me = meId ? ids.get(meId) : null;
    }
    const title = (c.name || '').trim() || (isGroup ? 'Группа' : people.find((p) => p !== me) || 'Диалог');
    return { title, type: isGroup ? 'group' : 'personal', me, people, msgs };
  }

  function fromJson(data) {
    const owner = data && data.personal_information && data.personal_information.user_id ? 'user' + data.personal_information.user_id : null;
    const list = data && data.chats && Array.isArray(data.chats.list) ? data.chats.list : [data];
    return list.map((c) => fromJsonChat(c, owner)).filter(Boolean);
  }

  async function fromHtml(files, signal) {
    const msgs = [];
    let title = '';
    let last = null;
    // Содержимое template не подключается к документу и не загружает вложения.
    const template = document.createElement('template');
    for (const file of files) {
      const html = await file.text();
      if (signal?.aborted) return [];
      template.innerHTML = html;
      const doc = template.content;
      if (!title) { const h = doc.querySelector('.page_header .text'); title = h ? h.textContent.trim() : ''; }
      for (const el of doc.querySelectorAll('.message.default')) {
        const fromEl = el.querySelector(':scope > .body > .from_name');
        if (fromEl) last = fromEl.textContent.replace(/\s+via\s+@.*/, '').trim();
        const dEl = el.querySelector('.date.details');
        const x = dEl && (dEl.getAttribute('title') || '').match(/(\d\d)\.(\d\d)\.(\d{4}) (\d\d):(\d\d):(\d\d)/);
        if (!x || !last) continue;
        const t = new Date(+x[3], +x[2] - 1, +x[1], +x[4], +x[5], +x[6]).getTime();
        const tEl = el.querySelector(':scope > .body > .text');
        if (tEl) tEl.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
        const text = tEl ? tEl.textContent.trim() : '';
        let kind = 'text', dur = 0;
        const media = el.querySelector('.media_wrap');
        if (media) {
          const c = media.innerHTML;
          if (/media_voice_message/.test(c)) kind = 'voice';
          else if (/media_video_message|round/.test(c)) kind = 'round';
          else if (/sticker/.test(c)) kind = 'sticker';
          else if (/photo_wrap|media_photo/.test(c)) kind = 'photo';
          else if (/media_video/.test(c)) kind = 'video';
          const st = media.querySelector('.status');
          const dm = st && st.textContent.match(/(\d+):(\d\d)/);
          if (dm) dur = +dm[1] * 60 + +dm[2];
        }
        if (kind === 'text' && !text) continue;
        msgs.push({ t, from: last, text: text.trim(), kind, dur });
      }
    }
    if (msgs.length < 2) return [];
    msgs.sort((a, b) => a.t - b.t);
    const people = [...new Set(msgs.map((m) => m.from))];
    const isGroup = people.length > 2;
    const me = isGroup ? null : people.find((p) => p !== title) || null;
    return [{ title: title || 'Диалог', type: isGroup ? 'group' : 'personal', me, people, msgs }];
  }

  // Буфер Telegram Desktop и формат «[дата, время] Имя: текст».
  App.parseText = function (text) {
    const msgs = [];
    let current;
    const finish = () => {
      if (!current) return;
      current.text = current.text.trim();
      if (current.text) msgs.push(current);
    };
    const header = /^(.{1,100}?),?\s*\[(\d{1,2})[./-](\d{1,2})[./-](\d{4}),?\s+(\d{1,2}):(\d\d)(?::(\d\d))?\]\s*(.*)$/;
    const reversed = /^\[(\d{1,2}[./-]\d{1,2}[./-]\d{4},?\s+\d{1,2}:\d\d(?::\d\d)?)\]\s*(.{1,100}?):\s*(.*)$/;
    for (const line of text.split(/\r?\n/)) {
      const fields = line.replace(reversed, '$2, [$1] $3').match(header);
      if (!fields) {
        if (current) current.text += '\n' + line;
        continue;
      }
      finish();
      const [, name, day, month, year, hour, minute, second, body] = fields;
      const date = new Date(+year, month - 1, +day, +hour, +minute, +(second || 0));
      if (date.getDate() !== +day || date.getMonth() !== month - 1 || +hour > 23 || +minute > 59 || +second > 59) {
        throw new Error('Проверь даты и время в скопированных сообщениях.');
      }
      current = { from: name.trim(), t: date.getTime(), kind: 'text', text: body };
    }
    finish();
    if (msgs.length < 10) throw new Error('Нужно хотя бы 10 сообщений с именем, датой и временем, как в примере. Можно загрузить result.json.');
    msgs.sort((a, b) => a.t - b.t);
    const people = [...new Set(msgs.map(m => m.from))];
    const type = people.length > 2 ? 'group' : 'personal';
    return [{ title: type === 'group' ? 'Фрагмент группы' : people.join(' и '), type, people, me: null, fragment: true, msgs }];
  };

  App.parseFiles = async function (files, signal) {
    files = [...files];
    const max = (globalThis.CONFIG.maxFileMB || 200) * 1048576;
    if (files.reduce((n, f) => n + f.size, 0) > max) throw new Error('Файл слишком большой. Выгрузи только один чат без медиа.');
    if (files.length === 1 && /\.txt$/i.test(files[0].name)) return App.parseText(await files[0].text());
    if (files.length > 1 && files.some(f => !/\.html?$/i.test(f.name))) {
      throw new Error('Выбери один JSON, TXT или несколько HTML-файлов одного чата.');
    }
    const json = files.find((f) => /\.json$/i.test(f.name));
    if (json) {
      let data;
      try { data = JSON.parse(await json.text()); } catch (e) { throw new Error('Не получилось прочитать JSON. Нужен файл result.json из Telegram Desktop.'); }
      const chats = fromJson(data);
      if (!chats.length) throw new Error('В файле не нашлось переписки. Выгрузи личный чат или группу.');
      return chats;
    }
    const htmls = files.filter((f) => /\.html?$/i.test(f.name))
      .sort((a, b) => (+(a.name.match(/\d+/) || [1])[0]) - (+(b.name.match(/\d+/) || [1])[0]));
    if (htmls.length) {
      const chats = await fromHtml(htmls, signal);
      if (!chats.length) throw new Error('Не нашли сообщений в HTML. Лучше выгрузить в формате JSON.');
      return chats;
    }
    throw new Error('Выбери result.json, messages.html или TXT с именами и датами.');
  };
})();
