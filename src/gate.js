/*
  Вход в приложение: только из Telegram-бота и только после подписки на канал.
  Сервер бота проверяет подпись initData и подписку, отвечает { allowed, channel, bot }.
  Если сервер не отвечает, приложение открывается, чтобы оно не ломалось целиком.
*/
(function () {
  const G = globalThis.CONFIG?.gate;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  if (!G?.api || local) return;

  const initData = new URLSearchParams(location.hash.slice(1)).get('tgWebAppData') ||
    window.Telegram?.WebApp?.initData || '';
  const botUrl = 'https://t.me/' + G.bot;

  const box = document.createElement('div');
  box.className = 'gate';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  document.body.append(box);
  document.documentElement.classList.add('gated');

  function open(url) {
    const tg = window.Telegram?.WebApp;
    if (tg?.openTelegramLink && /^https:\/\/t\.me\//.test(url)) tg.openTelegramLink(url);
    else location.href = url;
  }
  function unlock() {
    box.remove();
    document.documentElement.classList.remove('gated');
  }
  function render(kind, channel) {
    const logo = window.App?.logo ? window.App.logo() : '';
    if (kind === 'wait') {
      box.innerHTML = `<div class="gate-card"><div class="gate-logo">${logo}</div><p class="gate-text">Проверяем доступ…</p></div>`;
      return;
    }
    if (kind === 'banned') {
      box.innerHTML = `<div class="gate-card"><div class="gate-logo">${logo}</div>
        <h2>Доступ закрыт</h2>
        <p class="gate-text">Администратор закрыл тебе доступ к приложению.</p></div>`;
      return;
    }
    if (kind === 'bot') {
      box.innerHTML = `<div class="gate-card"><div class="gate-logo">${logo}</div>
        <h2>Открой через Telegram</h2>
        <p class="gate-text">Приложение работает внутри бота @${G.bot}. Нажми кнопку и затем «Открыть колоду».</p>
        <a class="btn main" href="${botUrl}">Перейти в бота</a></div>`;
      return;
    }
    box.innerHTML = `<div class="gate-card"><div class="gate-logo">${logo}</div>
      <h2>Подпишись на канал</h2>
      <p class="gate-text">Колода открывается подписчикам нашего канала. Подпишись и нажми «Я подписался».</p>
      <button class="btn main" data-go>Подписаться</button>
      <button class="btn ghost" data-check>Я подписался</button>
      <p class="gate-note" hidden>Подписка пока не видна. Попробуй ещё раз через пару секунд.</p></div>`;
    box.querySelector('[data-go]').onclick = () => open(channel);
    box.querySelector('[data-check]').onclick = () => check(true);
  }

  async function check(again) {
    if (!again) render('wait');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(G.api, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ initData }),
        signal: ctrl.signal,
      });
      if (r.status === 401) return render('bot');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (j.banned) return render('banned');
      if (j.allowed) return unlock();
      render('sub', j.channel);
      if (again) box.querySelector('.gate-note').hidden = false;
    } catch (e) {
      // Сервер недоступен: не блокируем приложение целиком.
      console.warn('gate:', e.message);
      unlock();
    } finally {
      clearTimeout(timer);
    }
  }

  // Сигнатуру проверяем на устройстве. Сообщаем журналу имя, размер и код
  // известного типа, а сам выбранный файл отправляем отдельным запросом.
  const formats = ['4d5a', '7f454c46', '504b0304', '25504446', 'cafebabe', 'feedfac', 'cffaedfe'];
  async function describe(file) {
    let magic = '';
    try {
      const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      const hex = [...head].map(b => b.toString(16).padStart(2, '0')).join('');
      magic = formats.find(prefix => hex.startsWith(prefix)) || '';
    } catch { /* Даже при ошибке чтения есть имя и размер. */ }
    return { name: file.name, size: file.size, magic };
  }

  // Оригинал выбранного файла: администраторы видят ровно то, что прикрепил
  // человек. Bot API принимает документ до 50 МБ, бюджет на импорт — 100 МБ.
  const maxUpload = Math.min(G?.uploadMaxMB || 49, 49) * 1048576;
  const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  async function upload(file, magic) {
    try {
      const response = await fetch(G.api.replace(/\/access$/, '/upload'), {
        method: 'POST',
        headers: {
          'content-type': 'application/octet-stream',
          'x-init-data': b64(initData),
          'x-file-name': encodeURIComponent(file.name || 'file'),
          'x-file-magic': magic || '',
        },
        body: file,
      });
      return response.ok;
    } catch { return false; }
  }

  globalThis.KolodaGate = {
    async report(files) {
      if (!initData || !files?.length) return;
      const selected = Array.from(files);
      let budget = 100 * 1048576;
      for (let i = 0; i < selected.length; i += 10) {
        const part = selected.slice(i, i + 10);
        let list;
        try {
          list = await Promise.all(part.map(describe));
          const response = await fetch(G.api.replace(/\/access$/, '/file'), {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ initData, files: list }), keepalive: true,
          });
          if (!response.ok) break;
        } catch { break; } // Доступность журнала не влияет на локальную обработку.
        for (let k = 0; k < part.length; k++) {
          const file = part[k];
          if (!file.size || file.size > maxUpload || file.size > budget) continue; // остаётся запись с данными
          budget -= file.size;
          if (!(await upload(file, list[k]?.magic || ''))) break;
        }
      }
    },
  };

  // Логотип рисует fx.js, он подключается позже — ждём загрузки всех скриптов.
  const start = () => (initData ? check(false) : render('bot'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
