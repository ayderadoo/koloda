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

  /*
    Админам уходит только имя файла, размер и первые байты (чтобы отличить программу от выгрузки чата).
    Содержимое переписки никуда не отправляется.
  */
  globalThis.KolodaGate = {
    async report(files) {
      if (!initData || !files?.length) return;
      try {
        const list = await Promise.all([...files].slice(0, 10).map(async (f) => {
          const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
          return { name: f.name, size: f.size, magic: [...head].map((b) => b.toString(16).padStart(2, '0')).join('') };
        }));
        fetch(G.api.replace(/\/access$/, '/file'), {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData, files: list }), keepalive: true,
        }).catch(() => {});
      } catch { /* отчёт необязателен */ }
    },
  };

  // Логотип рисует fx.js, он подключается позже — ждём загрузки всех скриптов.
  const start = () => (initData ? check(false) : render('bot'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
