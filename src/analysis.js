/* Один экземпляр на импорт. Сообщения остаются в нём до сброса чата.
   При смене периода передаём только даты, обратно — готовые карты. */
(function () {
  const App = globalThis.App;
  App.createAnalysis = function () {
    let chats = [];
    return async function analyze(job, signal) {
      if (job.period) return App.buildDeck(chats[0], job.period, job.theme);
      if (job.select != null) chats = [chats[job.select]];
      else if (job.demo) chats = [App.demo[job.demo]()];
      else if (job.text) chats = App.parseText(job.text);
      else if (job.chats) chats = job.chats;
      else chats = await App.parseFiles(job.files, signal);

      chats.sort((a, b) => b.msgs.length - a.msgs.length);
      return chats.map(({ title, type, demo, msgs }) => ({
        title, type, demo, count: msgs.length, first: msgs[0].t, last: msgs[msgs.length - 1].t,
      }));
    };
  };

  if (typeof document === 'undefined') return;
  App.openAnalysis = function () {
    let worker, local;
    const controller = new AbortController();
    const { signal } = controller;
    if (location.protocol !== 'file:' && typeof Worker !== 'undefined') {
      try { worker = new Worker('src/worker.js?v=4'); } catch { /* локальный резервный режим */ }
    }
    function request(job) {
      if (signal.aborted) return null;
      if (!worker) {
        local ||= App.createAnalysis();
        return local(job, signal);
      }
      // Интерфейс разрешает только один запрос за раз.
      return new Promise((resolve, reject) => {
        const abort = () => { clean(); resolve(null); };
        const clean = () => {
          signal.removeEventListener('abort', abort);
          worker.onmessage = worker.onerror = null;
        };
        worker.onmessage = ({ data }) => {
          clean();
          if (data.error) reject(new Error(data.error));
          else resolve(data.result);
        };
        worker.onerror = (e) => {
          e.preventDefault();
          clean();
          worker.terminate();
          worker = null;
          if (job.period || job.select != null) reject(new Error('Не хватило памяти. Выгрузи один чат без медиа.'));
          else resolve(request(job));
        };
        signal.addEventListener('abort', abort, { once: true });
        worker.postMessage(job);
      });
    }
    return {
      async run(job) {
        // Для чтения HTML нужен DOM. Читаем по одной странице, расчёты по-прежнему в Worker.
        if (job.files?.every(f => /\.html?$/i.test(f.name))) {
          return request({ chats: await App.parseFiles(job.files, signal) });
        }
        return request(job);
      },
      close() {
        controller.abort();
        worker?.terminate();
        local = null;
      }
    };
  };
})();

