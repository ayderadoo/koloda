/* Статистика: превращает переписку в карты и моменты. Всё считается на устройстве. */
(function () {
  const App = (globalThis.App = globalThis.App || {});
  const DAY = 86400000;
  const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  const plural = (n, a, b, c) => { const m = n % 100, d = n % 10; return m >= 11 && m <= 14 ? c : d === 1 ? a : d >= 2 && d <= 4 ? b : c; };
  const num = (n) => Math.round(n).toLocaleString('ru-RU');
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const keyDate = (k) => new Date(Math.floor(k / 10000), (Math.floor(k / 100) % 100) - 1, k % 100);
  const dShort = (t) => { const d = new Date(t); return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()]; };
  const dLong = (t) => dShort(t) + ' ' + new Date(t).getFullYear();
  const hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const dur = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? h + ' ч ' + m + ' мин' : m ? m + ' мин' : s + ' сек'; };
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  Object.assign(App, { plural, num, dShort, dLong, hm, MONTHS });

  const STOP = new Set(('и в во не что он на я с со как а то все всё она так его но да ты к у же вы за бы по только ее её мне было вот от меня еще ещё нет о из ему теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж тогда кто этот того потому этого какой совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец два об другой хоть после над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя такой им более всегда конечно всю между это эта эти тебе твой твоя твои мои меня мне нам вами просто очень давай вообще короче типа прям прямо щас чо че незнаю ок окей ага угу неа да нет блин хорошо ладно спасибо пожалуйста привет пока тоже тебя тебе себе ещё уже кстати вроде хотя будто ну а у ой эх ах ох хм ммм ну хотел хотела хочу могу может можешь знаю думаю сказал сказала сегодня завтра вчера день сам сама было будет буду будешь есть нету бы ж же ли вот вон там тут здесь где куда когда кто что чем чему зачем почему потому который которая которые утро утра доброе добрый доброй ночи ночь спокойной вечер вечером сладких снов пару минут фотку фото лекция буду будет нами вами ними нему свой свои своих моих твоих тобой мной the and you for that this with are was not have just what like'.split(' ')));

  const LAUGH = /(?<!\p{L})(а?х[аеиоы]х[ахеиоы]*|ха+х+|хе+х|ору|лол|ржу|ахах\p{L}*)(?!\p{L})|😂|🤣|😆|😹/giu;
  const LAUGH1 = new RegExp(LAUGH.source, 'iu');
  const CUTE = /(люблю|любим|любов|скуча|обнима|обним|целу|мил(ый|ая|ашк|ота)|родн|солныш|солнц|зай|котик|котён|котен|малыш|нежн|сладк|счастлив|обожа|дорог(ой|ая))/giu;
  const CUTE_E = /❤️|❤|♥️|💕|💖|💗|💓|💞|😘|🥰|😍|🥹|☺️|🫶|💘/gu;
  const RISKY = /(честно|призна|давно хотел|не смейся|не обижайся|боюсь|страшно|влюб|поцел|секрет|никому|удали|пьян|напил|только честно|скажу тебе|уволил|в один конец|ненавиж|бесишь|прости)/giu;
  const EMOJI = /\p{Extended_Pictographic}(️)?(‍\p{Extended_Pictographic}️?)*/gu;
  const TYPOS = { 'щас': 'сейчас', 'чо': 'что', 'чё': 'что', 'незнаю': 'не знаю', 'извени': 'извини', 'ваще': 'вообще', 'вообщем': 'в общем', 'вобщем': 'в общем', 'пожалуста': 'пожалуйста', 'тоесть': 'то есть', 'както': 'как-то', 'чтото': 'что-то', 'всмысле': 'в смысле', 'сдесь': 'здесь', 'седня': 'сегодня', 'сёдня': 'сегодня', 'ложить': 'класть', 'прийдти': 'прийти', 'координально': 'кардинально', 'будующий': 'будущий', 'ихний': 'их', 'зделать': 'сделать', 'симпотичный': 'симпатичный', 'расчитывать': 'рассчитывать', 'агенство': 'агентство', 'ничо': 'ничего', 'чтонибудь': 'что-нибудь', 'кагда': 'когда', 'обезательно': 'обязательно' };

  const words = (s) => (s.toLowerCase().replace(/https?:\/\/\S+|@\w+/g, ' ').match(/\p{L}+/gu) || []);

  /* ---------- период ---------- */
  App.periodBounds = function (chat, p) {
    const first = chat.msgs[0].t, last = chat.msgs[chat.msgs.length - 1].t;
    const L = new Date(last);
    if (p.kind === 'year') {
      const year = p.year ?? L.getFullYear();
      return { from: new Date(year, 0, 1).getTime(), to: new Date(year + 1, 0, 1).getTime() - 1, label: String(year), text: year + ' год' };
    }
    if (p.kind === 'month') {
      const from = new Date(L.getFullYear(), L.getMonth(), 1).getTime();
      return { from, to: new Date(L.getFullYear(), L.getMonth() + 1, 1).getTime() - 1, label: MONTHS[L.getMonth()], text: MONTHS[L.getMonth()] + ' ' + L.getFullYear() };
    }
    if (p.kind === 'custom' && p.from && p.to) {
      const a = new Date(p.from + 'T00:00:00'), b = new Date(p.to + 'T23:59:59.999');
      let label;
      if (a.getDate() === 1 && b.getDate() === new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) label = MONTHS[a.getMonth()];
      else if (a.getMonth() === 0 && a.getDate() === 1 && b.getMonth() === 11 && b.getDate() === 31 && a.getFullYear() === b.getFullYear()) label = String(a.getFullYear());
      else if (p.from === p.to) label = dLong(a);
      else label = a.getFullYear() === b.getFullYear() ? dShort(a) + ' – ' + dLong(b) : dLong(a) + ' – ' + dLong(b);
      return { from: a.getTime(), to: b.getTime(), label, text: label };
    }
    return { from: first, to: last, label: 'за всё время', text: 'за всё время' };
  };

  /* ---------- главная функция ---------- */
  // Каждая строка задаёт одну метрику. Считаем сообщения, кроме отдельных эмодзи.
  const HEART = /[❤♥💓💕💖💗💘💝💞💟❣🩷🧡💛💚💙🩵💜🖤🩶🤍🤎🫶]/gu;
  const PRAISE = /(?<!\p{L})(?:ты\s+(?:(?:у меня|просто|такой|самая|самый|очень|невероятно|сегодня|прям|такая)\s+){0,4}(?:красив(?:ый|ая)|красотка|классн(?:ый|ая)|прекрасн(?:ый|ая|а)|великолеп(?:ен|на)|умн(?:ый|ая|ица)|талантлив(?:ый|ая)|потрясающ(?:ий|ая)|лучш(?:ий|ая)|мил(?:ый|ая)|чудо|гений|невероятн(?:ый|ая)|крутой|крутая|замечательн(?:ый|ая)|шикарн(?:ый|ая)|супер)|у тебя (?:такая? |такой |очень )?(?:красив|потрясающ|прекрасн|волшебн|невероятн)\p{L}*|тебе (?:так |очень )?ид[её]т|горжусь тобой|восхищаюсь тобой|you(?:'re| are) (?:beautiful|amazing|gorgeous|wonderful))(?!\p{L})/iu;
  const TOPICS = {
    valentine: [
      ['compliments', 'Кто чаще делает комплименты', 'Комплиментов', PRAISE],
      ['hearts', 'Сердечки в сообщениях', 'Сердечек', HEART],
      ['heartStickers', 'Стикеры с сердцами', 'Стикеров с сердцами', HEART],
      ['hugs', 'Объятия на расстоянии', 'С объятиями', /обнимаю|обнимаш|обнять тебя|🫂|🤗/iu],
      ['loveYou', 'Слова любви', 'Признаний', /(?<!\p{L})(?:люблю тебя|тебя люблю|обожаю тебя|тебя обожаю|влюбил(?:ся|ась) в тебя|в тебя влюбил(?:ся|ась)|i love you)(?!\p{L})/iu],
    ],
    newyear: [],
    birthday: [
      ['birthdays', 'С днём рождения!', 'Поздравлений', /с дн[её]м (?:рождения|рожденья|рожденьем)|с днюхой|happy birthday|(?<!\p{L})с др(?!\p{L})/iu],
      ['wishes', 'Добрые пожелания', 'С пожеланиями', /(?<!\p{L})жела(?:ю|ем) (?:тебе |вам )?(?!приятного)|пусть (?:у тебя|твои|все мечты)|счастья и здоровья/iu],
      ['gifts', 'Планы на подарок', 'Про подарки', /подар(?:ок|к[аиоуе]|ить)|сюрприз|🎁/iu],
    ],
    summer: [
      ['travel', 'Чемоданное настроение', 'Про поездки', /(?<!\p{L})(?:море|моря|пляж\p{L}*|отпуск\p{L}*|билет\p{L}*|вылет\p{L}*|чемодан\p{L}*)(?!\p{L})|🏖|🏝/iu],
      ['outside', 'Планы на воздухе', 'Про прогулки', /гулять|прогулк|пикник|шашлык|на дачу|купаться|закат/iu],
      ['heat', 'Лето в чате', 'Про лето и жару', /(?<!\p{L})(?:лето|летом|летн\p{L}*|жара|жарко|арбуз\p{L}*)(?!\p{L})|🍉|🥵/iu],
    ],
  };

  App.buildDeck = function (chat, period, theme = 'neutral') {
    if (theme === true) theme = 'newyear';
    if (!Object.hasOwn(TOPICS, theme)) theme = 'neutral';
    const B = App.periodBounds(chat, period);
    const all = chat.msgs;
    const msgs = period.kind === 'all' ? all : all.filter((m) => m.t >= B.from && m.t <= B.to);
    if (msgs.length < 10) {
      const f = dLong(all[0].t), l = dLong(all[all.length - 1].t);
      throw new Error('Нужно от 10 сообщений. Выбери период с ' + f + ' по ' + l + ' или другой чат.');
    }
    const group = chat.type === 'group';
    const people = [...new Set(msgs.map((m) => m.from))];
    const me = chat.me;
    const other = group ? null : people.find((p) => p !== me) || people[1];
    const by = (f) => { const o = Object.create(null); for (const p of people) o[p] = 0; for (const m of msgs) o[m.from] += f(m); return o; };
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
    const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
    const cards = [], moments = [];
    const card = (c) => cards.push(c);
    const texts = msgs.filter((m) => m.kind === 'text' && m.text);

    /* слова */
    const freq = new Map(), monthFreq = new Map(), months = new Map();
    const allFreq = new Map();
    const names = new Set(people.map(p => p.toLowerCase()));
    const ty = Object.create(null), tyw = Object.create(null), tyWords = Object.create(null);
    for (const p of people) { ty[p] = tyw[p] = 0; tyWords[p] = Object.create(null); }
    let allN = 0;
    for (const m of all) {
      const selected = m.t >= B.from && m.t <= B.to;
      let mf;
      if (selected) {
        const d = new Date(m.t), key = d.getFullYear() * 12 + d.getMonth();
        months.set(key, (months.get(key) || 0) + 1);
        if (theme === 'neutral') {
          if (!monthFreq.has(key)) monthFreq.set(key, new Map());
          mf = monthFreq.get(key);
        }
      }
      if (!m.text) continue;
      for (const w of words(m.text)) {
        if (selected) {
          tyw[m.from]++;
          if (Object.hasOwn(TYPOS, w)) {
            ty[m.from]++;
            const counts = tyWords[m.from];
            counts[w] = (counts[w] || 0) + 1;
          }
        }
        if (w.length < 3 || w.length > 36 || STOP.has(w) || names.has(w) || /^(а?х[ах]+|х[еи]+х*)$/.test(w)) continue;
        allFreq.set(w, (allFreq.get(w) || 0) + 1);
        allN++;
        if (!selected) continue;
        freq.set(w, (freq.get(w) || 0) + 1);
        if (mf) mf.set(w, (mf.get(w) || 0) + 1);
      }
    }
    // Только четыре лидера, без сортировки всего словаря. Считаем точные слова.
    const ranked = [];
    for (const [w, c] of freq) {
      const relevance = period.kind === 'all' ? 1 : Math.pow(c / (allFreq.get(w) + 3), .35);
      const score = c * Math.min(1, w.length / 5) * relevance;
      if (ranked.length === 4 && score <= ranked[3][2]) continue;
      ranked.push([w, c, score]);
      ranked.sort((a, b) => b[2] - a[2]);
      if (ranked.length > 4) ranked.pop();
    }
    if (ranked.length) {
      const [w, c] = ranked[0];
      const second = ranked[1]?.[1] || 1;
      const lead = top(by(m => m.text && m.text.toLowerCase().includes(w)
        ? words(m.text).filter(word => word === w).length : 0))[0];
      card({
        id: 'word', icon: 'quote', title: period.kind === 'all' ? 'Главное слово' : period.kind === 'year' ? 'Слово года' : period.kind === 'month' ? 'Слово месяца' : 'Слово периода', value: w, big: true,
        caption: num(c) + ' ' + plural(c, 'раз', 'раза', 'раз') + ' · ' + lead[0] + ' — ' + pct(lead[1], c) + '%',
        foot: ranked.length > 1 ? 'Ещё — ' + ranked.slice(1).map(x => x[0]).join(', ') : '',
        score: clamp(0.35 + (c / second - 1) / 2 + Math.min(c, 200) / 800),
      });
    }
    const mks = [...months.keys()];
    if (mks.length >= 2) {
      const peak = mks.reduce((a,b) => months.get(b) > months.get(a) ? b : a);
      const count = months.get(peak);
      card({ id: 'peak', icon: 'calendar', title: 'Самый активный месяц', value: MONTHS[peak % 12],
        caption: num(count) + ' ' + plural(count, 'сообщение', 'сообщения', 'сообщений') + ' · ' + Math.floor(peak / 12) + ' год',
        foot: pct(count, msgs.length) + '% всех сообщений',
        score: clamp(count / msgs.length * 1.4) });
    }
    if (theme === 'neutral' && mks.length >= 3) {
      const rows = [];
      for (const mk of mks.slice(-4)) {
        let pick, max = 0;
        for (const [w, c] of monthFreq.get(mk)) {
          const score = c * Math.min(1, w.length / 5) * Math.sqrt(c / (freq.get(w) + 1));
          if (score > max) { pick = w; max = score; }
        }
        if (pick) rows.push([MONTHS[mk % 12].slice(0, 3), pick]);
      }
      if (rows.length > 1) card({ id: 'months', icon: 'calendar', title: 'Слова по месяцам', value: rows.at(-1)[1], rows, caption: 'О чём чаще говорили', score: 0.45 + mks.length / 60 });
    }

    /* всего сообщений */
    const cnt = by(() => 1);
    const ct = top(cnt);
    card({
      id: 'total', icon: 'stack', title: 'Всего сообщений', value: num(msgs.length),
      bars: ct.slice(0, 5).map(([p, n]) => ({ label: p, pct: pct(n, msgs.length), val: num(n) })),
      caption: ct[0][1] === ct[1]?.[1] ? (group ? 'Несколько участников делят первое место' : 'Поровну до последнего сообщения')
        : group ? 'Больше всех пишет ' + ct[0][0]
        : pct(ct[0][1], msgs.length) === 50 ? 'Почти поровну' : ct[0][0] + ' — ' + pct(ct[0][1], msgs.length) + '% всех сообщений',
      score: clamp(msgs.length / 20000 + Math.abs(ct[0][1] / msgs.length - 0.5)),
    });
    if (group && ct.length > 2) {
      const quiet = ct[ct.length - 1];
      card({ id: 'quiet', icon: 'mute', title: 'Тихоня чата', value: quiet[0], caption: 'всего ' + num(quiet[1]) + ' ' + plural(quiet[1], 'сообщение', 'сообщения', 'сообщений') + ' — ' + pct(quiet[1], msgs.length) + '% чата', score: clamp(0.3 + (ct[0][1] / Math.max(1, quiet[1])) / 40) });
    }

    /* разговоры: инициатор, скорость, короткий */
    const gap = (globalThis.CONFIG.sessionGapHours || 6) * 3600000;
    const sessions = [];
    for (let i = 0; i < msgs.length; i++) {
      if (!i || msgs[i].t - msgs[i - 1].t > gap) sessions.push([i]);
      else sessions[sessions.length - 1].push(i);
    }
    const starts = Object.create(null); people.forEach((p) => (starts[p] = 0));
    sessions.forEach((s) => starts[msgs[s[0]].from]++);
    const st = top(starts);
    if (sessions.length >= 5) {
      const share = st[0][1] / sessions.length;
      card({
        id: 'starter', icon: 'spark', title: 'Кто пишет первым', value: st[0][0],
        bars: st.slice(0, 4).map(([p, n]) => ({ label: p, pct: pct(n, sessions.length), val: pct(n, sessions.length) + '%' })),
        caption: 'начинает ' + pct(st[0][1], sessions.length) + '% разговоров из ' + num(sessions.length),
        score: clamp(group ? share * 1.4 : (share - 0.5) * 3 + 0.2),
      });
    }
    if (!group) {
      const delays = Object.create(null); people.forEach((p) => (delays[p] = []));
      for (let i = 1; i < msgs.length; i++) {
        const a = msgs[i - 1], b = msgs[i];
        if (a.from !== b.from && b.t - a.t < gap) delays[b.from].push(b.t - a.t);
      }
      const med = (a) => {
        if (!a.length) return Infinity;
        a.sort((x, y) => x - y);
        return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
      };
      const md = people.map((p) => [p, med(delays[p])]).filter((x) => x[1] < Infinity).sort((a, b) => a[1] - b[1]);
      if (md.length === 2 && md[0][1] !== md[1][1]) {
        const f = (ms) => (ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + ' сек' : Math.round(ms / 60000) + ' мин');
        card({ id: 'speed', icon: 'bolt', title: 'Кто отвечает быстрее', value: md[0][0], caption: 'Медиана ответа — ' + f(md[0][1]) + ' · ' + md[1][0] + ' — ' + f(md[1][1]), score: clamp((md[1][1] / Math.max(md[0][1], 1000) - 1) / 8) });
      }
    }
    // самый короткий разговор
    let shortS = null;
    for (const s of sessions) {
      if (s.length !== 2) continue;
      const ms = s.map((i) => msgs[i]);
      if (new Set(ms.map((m) => m.from)).size < 2 || ms.some((m) => m.kind !== 'text')) continue;
      const len = ms.reduce((a, m) => a + m.text.length, 0);
      if (!shortS || len < shortS.len) shortS = { len, ms };
    }
    if (shortS) card({ id: 'short', icon: 'minus', title: 'Самый короткий разговор', value: shortS.ms.map((m) => '«' + cut(m.text, 18) + '»').join(' — '), small: true, caption: dLong(shortS.ms[0].t), score: 0.3 });

    /* дни */
    const days = new Map();
    for (const m of msgs) { const k = dayKey(m.t); const d = days.get(k) || { n: 0, cute: 0, first: m.t, last: m.t }; d.n++; d.last = m.t; days.set(k, d); }
    const busiest = [...days].sort((a, b) => b[1].n - a[1].n)[0];
    const avg = msgs.length / days.size;
    card({ id: 'longday', icon: 'sun', title: 'Самый активный день', value: dShort(keyDate(busiest[0]).getTime()), caption: num(busiest[1].n) + ' ' + plural(busiest[1].n, 'сообщение', 'сообщения', 'сообщений') + ' · с ' + hm(busiest[1].first) + ' до ' + hm(busiest[1].last), foot: 'обычно — около ' + Math.round(avg) + ' в день', score: clamp((busiest[1].n / avg - 2) / 8) });

    // тишина
    let gi = 0, gmax = 0;
    for (let i = 1; i < msgs.length; i++) if (msgs[i].t - msgs[i - 1].t > gmax) { gmax = msgs[i].t - msgs[i - 1].t; gi = i; }
    const gdays = Math.floor(gmax / DAY);
    if (gdays >= 2) {
      const back = msgs[gi];
      card({ id: 'silence', icon: 'moon', title: 'Самая долгая тишина', value: gdays + ' ' + plural(gdays, 'день', 'дня', 'дней'), caption: 'с ' + dShort(msgs[gi - 1].t) + ' по ' + dShort(back.t) + (back.text ? ' · «' + cut(back.text, 40) + '»' : ''), score: clamp(gdays / 10) });
    }

    // серия дней подряд
    const dk = [...days.keys()].sort((a, b) => a - b).map((k) => keyDate(k).getTime());
    let run = 1, best = 1, bestEnd = dk[0];
    for (let i = 1; i < dk.length; i++) { run = Math.round((dk[i] - dk[i - 1]) / DAY) === 1 ? run + 1 : 1; if (run > best) { best = run; bestEnd = dk[i]; } }
    if (best >= 5) card({ id: 'streak', icon: 'flame', title: 'Дни подряд', value: best + ' ' + plural(best, 'день', 'дня', 'дней'), caption: 'Каждый день с ' + dShort(bestEnd - (best - 1) * DAY) + ' по ' + dShort(bestEnd), score: clamp(best / 120) });

    /* нежность */
    let cuteBest = null;
    for (const m of texts) {
      const h = (m.text.match(CUTE) || []).length + (m.text.match(CUTE_E) || []).length;
      if (!h) continue;
      days.get(dayKey(m.t)).cute += h;
      const s = h * 0.6 + Math.min(m.text.length, 200) / 100;
      if (m.text.length >= 15 && (!cuteBest || s > cuteBest.s)) cuteBest = { s, m };
    }
    if (!group) {
      const cd = [...days].sort((a, b) => b[1].cute - a[1].cute)[0];
      if (cd && cd[1].cute >= 3) card({ id: 'cuteday', icon: 'heart', title: 'Самый милый день', value: dShort(keyDate(cd[0]).getTime()), caption: cd[1].cute + ' ' + plural(cd[1].cute, 'нежность', 'нежности', 'нежностей') + ' за день: «люблю», «скучаю» и сердечки', score: clamp(cd[1].cute / 25) });
    }

    /* голосовые и кружки */
    const voice = by((m) => (m.kind === 'voice' ? 1 : 0)), round = by((m) => (m.kind === 'round' ? 1 : 0));
    const vt = people.map((p) => [p, voice[p] + round[p]]).sort((a, b) => b[1] - a[1]);
    const vsum = vt.reduce((a, x) => a + x[1], 0);
    if (vsum >= 3) {
      const secs = msgs.reduce((a, m) => a + (m.kind === 'voice' || m.kind === 'round' ? m.dur || 0 : 0), 0);
      card({ id: 'voice', icon: 'mic', title: 'Голосовые и кружки', value: vt[0][0], bars: vt.slice(0, 4).map(([p, n]) => ({ label: p, pct: pct(n, vsum), val: voice[p] + ' гс · ' + round[p] + ' вс' })), caption: num(vsum) + ' ' + plural(vsum, 'запись', 'записи', 'записей') + (secs ? ' · ' + dur(secs) + ' голоса' : ''), score: clamp((vt[0][1] / Math.max(1, vsum - vt[0][1]) - 1) / 4 + vsum / 2000) });
    }

    /* ошибки */
    const tyr = people.filter((p) => tyw[p] > 50).map((p) => [p, (ty[p] * 1000) / tyw[p]]).sort((a, b) => b[1] - a[1]);
    const tySum = people.reduce((a, p) => a + ty[p], 0);
    if (tyr.length && tyr[0][1] > 0 && tySum >= 5) {
      const lead = tyr[0][0];
      const tw = top(tyWords[lead]).slice(0, 2).map(([w, n]) => '«' + w + '» ×' + n).join(' · ');
      card({ id: 'typos', icon: 'pen', title: 'Сокращения и опечатки', value: lead, bars: tyr.slice(0, 4).map(([p, r]) => ({ label: p, pct: Math.round((r / tyr[0][1]) * 100), val: r.toFixed(1) })), caption: tw + ' · на 1000 слов', score: clamp(tyr[0][1] / 25) });
    }

    /* ночь */
    const night = by((m) => { const h = new Date(m.t).getHours(); return h < 5 ? 1 : 0; });
    const nt = people.map((p) => [p, cnt[p] ? night[p] / cnt[p] : 0, night[p]]).sort((a, b) => b[1] - a[1]);
    const nsum = people.reduce((a, p) => a + night[p], 0);
    if (nsum >= 8 && nt[0][1] >= 0.05) card({ id: 'night', icon: 'owl', title: 'Ночной житель', value: nt[0][0], caption: Math.round(nt[0][1] * 100) + '% сообщений с 00:00 до 05:00', score: clamp(nt[0][1] * 3) });

    /* час пик */
    const hours = new Array(24).fill(0); msgs.forEach((m) => hours[new Date(m.t).getHours()]++);
    const ph = hours.indexOf(Math.max(...hours));
    card({ id: 'hour', icon: 'clock', title: 'Ваш час', value: String(ph).padStart(2, '0') + ':00', caption: pct(hours[ph], msgs.length) + '% сообщений за этот час', hours: hours.map((h) => h / hours[ph]), score: 0.2 + (ph < 6 ? 0.4 : 0) });

    /* смех */
    const laugh = by((m) => (m.text ? (m.text.match(LAUGH) || []).length : 0));
    const lt = top(laugh), lsum = lt.reduce((a, x) => a + x[1], 0);
    if (lsum >= 10) card({ id: 'laugh', icon: 'smile', title: 'Кто больше смеётся', value: lt[0][0], caption: '«ахах», «ору» и 😂 — ' + num(lt[0][1]) + ' ' + plural(lt[0][1], 'раз', 'раза', 'раз'), score: clamp(lsum / 1500 + (lt[0][1] / lsum - 0.5)) });

    /* эмодзи */
    const em = new Map();
    for (const m of texts) for (const e of m.text.match(EMOJI) || []) em.set(e, (em.get(e) || 0) + 1);
    const et = [...em].sort((a, b) => b[1] - a[1]);
    if (et.length && et[0][1] >= 5) card({ id: 'emoji', icon: 'emoji', title: 'Любимый эмодзи', value: et[0][0], big: true, emoji: true, caption: '×' + num(et[0][1]) + (et.length > 1 ? ' · дальше ' + et.slice(1, 4).map((x) => x[0]).join(' ') : ''), score: clamp(et[0][1] / 400) });

    /* В годовом выпуске стикеры сравниваем и в личных чатах. */
    if (group || theme === 'newyear') {
      const sk = top(by((m) => (m.kind === 'sticker' ? 1 : 0)));
      if (sk[0][1] >= 5) card({ id: 'sticker', icon: 'sticker', title: 'Стикерный маньяк', value: sk[0][0], caption: num(sk[0][1]) + ' ' + plural(sk[0][1], 'стикер', 'стикера', 'стикеров') + ' вместо слов', score: clamp(sk[0][1] / 150) });
    }

    /* самое длинное сообщение */
    const longest = texts.reduce((a, m) => (m.text.length > (a ? a.text.length : 0) ? m : a), null);
    if (longest && longest.text.length > 60) card({ id: 'longest', icon: 'scroll', title: 'Самое длинное сообщение', value: num(longest.text.length) + ' ' + plural(longest.text.length, 'знак', 'знака', 'знаков'), caption: longest.from + ': «' + cut(longest.text, 70) + '»', score: clamp(longest.text.length / 2500) });

    if (theme === 'newyear') {
      // Один балл за сообщение, даже если одно слово повторено несколько раз.
      for (const [id, title, word] of [
        ['miss', 'Кто чаще скучает?', 'скучаю'],
        ['love', 'Кто чаще говорит «люблю»?', 'люблю'],
      ]) {
        const pattern = new RegExp('(?<![\\p{L}\\p{N}_])' + word + '(?![\\p{L}\\p{N}_])', 'iu');
        const counts = top(by(m => m.kind === 'text' && pattern.test(m.text || '') ? 1 : 0));
        const sum = counts.reduce((n, row) => n + row[1], 0);
        if (!sum) continue;
        card({ id, title, icon: 'heart', value: counts[0][1] === counts[1]?.[1] ? 'Ничья' : counts[0][0],
          caption: num(sum) + ' ' + plural(sum, 'сообщение', 'сообщения', 'сообщений') + ' со словом «' + word + '»',
          bars: counts.slice(0, 4).map(([label, n]) => ({ label, pct: pct(n, sum), val: num(n) })),
          score: clamp(.42 + sum / 120) });
      }

      // Длительность серии с участием хотя бы двух авторов, без длинных пауз.
      let start = 0, both = false, longestRun = 0, first = 0, last = 0;
      for (let i = 1; i < msgs.length; i++) {
        if (msgs[i].t - msgs[i - 1].t > 30 * 60000) { start = i; both = false; }
        if (msgs[i].from !== msgs[start].from) both = true;
        const span = msgs[i].t - msgs[start].t;
        if (both && span > longestRun) { longestRun = span; first = start; last = i; }
      }
      if (longestRun) {
        const n = last - first + 1;
        card({ id: 'longtalk', icon: 'clock', title: 'Самый долгий разговор', value: dur(longestRun / 1000),
          caption: dShort(msgs[first].t) + ' · ' + num(n) + ' ' + plural(n, 'сообщение', 'сообщения', 'сообщений') + ' без пауз дольше 30 минут',
          score: clamp(longestRun / (3 * 3600000)) });
      }

      // Повтор целой реплики у разных людей. Ссылки и привычные приветствия исключаем.
      const phrases = new Map();
      const routine = /^(?:(?:я |и я )?(?:тебя люблю|люблю тебя)|как (?:ты|дела|день)|доброе утро|добрый (?:день|вечер)|спокойной ночи|сладких снов|до завтра|с новым годом|с дн[её]м рождения|ты где|я дома|что делаешь|ты спишь|я тебя тоже|и я тебя|я тоже|не знаю|до встречи)$/u;
      let meme;
      for (const m of texts) {
        if (m.text.length > 64 || /[0-9@/]|www\./i.test(m.text)) continue;
        const ws = words(m.text);
        if (ws.length < 2 || ws.length > 7 || !ws.some(w => w.length > 3 && !STOP.has(w))) continue;
        const phrase = ws.join(' ');
        if (phrase.length > 42 || routine.test(phrase) || /[?？]\s*$/u.test(m.text)) continue;
        if (/^(?:сейчас |я уже |ты уже |я опять |жду у |я сейчас |на работе |не спится|я дома |привет |спасибо |доброе )/u.test(phrase)) continue;
        let item = phrases.get(phrase);
        if (!item) {
          item = { phrase, count: 0, author: m.from, shared: false,
            weight: ws.includes(ranked[0]?.[0]) ? 2 : 1 };
          phrases.set(phrase, item);
        }
        item.count++;
        if (item.author !== m.from) item.shared = true;
        if (item.shared && item.count >= 3 && (!meme || item.count * item.weight > meme.count * meme.weight)) meme = item;
      }
      if (meme) card({ id: 'meme', icon: 'smile', title: 'Ваш локальный мем',
        value: '«' + meme.phrase + '»', caption: 'Повторили ' + num(meme.count) + ' ' + plural(meme.count, 'раз', 'раза', 'раз') + ' в чате',
        score: clamp(.55 + meme.count / 100) });

      const dateIndex = t => {
        const d = new Date(t);
        return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
      };
      const span = dateIndex(B.to) - dateIndex(B.from) + 1;
      card({ id: 'contact', icon: 'calendar', title: 'Сколько дней были на связи?',
        value: num(days.size) + ' из ' + num(span), caption: 'Дни, когда в чате было хотя бы одно сообщение',
        score: days.size / span });
    }

    /* ---------- моменты ---------- */
    const used = new Set();
    const ctx = (i) => {
      const t0 = msgs[i].t; const out = [];
      let a = i, b = i;
      while (a > 0 && i - a < 3 && t0 - msgs[a - 1].t < 3 * 3600000) a--;
      while (b < msgs.length - 1 && b - i < 3 && msgs[b + 1].t - t0 < 3 * 3600000 && b - a < 6) b++;
      for (let k = a; k <= b; k++) { used.add(k); out.push(Object.assign({}, msgs[k], { own: msgs[k].from === me, hl: k === i })); }
      return out;
    };
    const moment = (o, m) => { const i = msgs.indexOf(m); if (i < 0 || used.has(i)) return; moments.push(Object.assign(o, { date: dLong(m.t), lines: ctx(i) })); };

    if (theme === 'newyear') {
      // Ближайшее к полуночи поздравление среди реально отправленных сообщений.
      let wish, distance = Infinity;
      for (const m of texts) {
        if (!/с\s+(?:новым\s+годом|наступающим)|happy new year/iu.test(m.text)) continue;
        const d = new Date(m.t);
        if (![1231, 101].includes(dayKey(m.t) % 10000)) continue;
        const midnight = new Date(d.getFullYear() + (d.getMonth() === 11 ? 1 : 0), 0, 1);
        const delta = Math.abs(m.t - midnight);
        if (delta < distance) { wish = m; distance = delta; }
      }
      if (wish) moment({ id: 'm-wish', icon: 'star', title: 'Под бой курантов',
        caption: dLong(wish.t) + ' · ' + hm(wish.t) + ' · ' + wish.from, score: 1 }, wish);
    }

    const highlights = new Set();
    const feature = (id, title, caption, m, icon = 'heart') => {
      if (!m || highlights.has(m) || (theme === 'newyear' && used.has(msgs.indexOf(m)))) return;
      highlights.add(m);
      const i = msgs.indexOf(m);
      moments.push({ id, icon, title, caption, date: dLong(m.t), lines: ctx(i), score: 1 });
    };
    const metrics = [];
    for (const [id, title, label, pattern] of TOPICS[theme] || []) {
      let example, best = -1;
      const counts = top(by(m => {
        if (id === 'heartStickers') return m.kind === 'sticker' && !!m.emoji?.match(HEART) ? 1 : 0;
        if (m.kind !== 'text' || !m.text) return 0;
        if (id === 'hearts') return m.text.match(HEART)?.length || 0;
        if (!pattern.test(m.text)) return 0;
        // Редкие для выбранного периода слова отличают комплимент от привычных фраз.
        const score = id === 'compliments'
          ? [...new Set(words(m.text))].reduce((n, w) => n + (freq.has(w) ? 1 / freq.get(w) : 0), 0)
          : Math.min(m.text.length, 240);
        if (score > best) { example = m; best = score; }
        return 1;
      }));
      const total = counts.reduce((sum, [, n]) => sum + n, 0);
      if (!total) continue;
      const tied = counts[0][1] === counts[1]?.[1];
      const unit = id === 'hearts' ? 'сердечек' : 'сообщений';
      const icon = theme === 'valentine' ? 'heart' : 'star';
      metrics.push([label, num(total)]);
      card({ id, icon, title, value: tied ? 'Ничья' : counts[0][0],
        bars: counts.slice(0, 4).map(([label, n]) => ({ label, pct: pct(n, total), val: num(n) })),
        caption: id === 'heartStickers' ? num(total) + ' по меткам Telegram' : 'Всего ' + unit + ' · ' + num(total),
        score: 0.7 + 0.3 * total / (total + 10), themed: true });
      if (id === 'compliments') feature('m-compliment', 'Самый неожиданный комплимент', 'По редкости слов в вашей переписке', example);
      if (id === 'birthdays') feature('m-birthday', 'Поздравление с днём рождения', 'Слова, которые хочется сохранить', example, icon);
      if (id === 'wishes') feature('m-wish-you', 'Пожелание на память', 'Из вашей переписки', example, icon);
      if (id === 'travel' || id === 'outside') feature('m-' + id, id === 'travel' ? 'Разговор о поездке' : 'Летние планы', 'Из вашей переписки', example, icon);

    }
    if (theme === 'valentine') {
      let sweet, best = 0;
      for (const m of texts) {
        if (highlights.has(m) || !/\p{L}/u.test(m.text)) continue;
        const hits = m.text.match(/(?<!\p{L})(?:люблю тебя|тебя люблю|скучаю|обнимаю|целую|солнышко|котик|зайка|родная|родной|обожаю тебя|тебя обожаю|спокойной ночи|сладких снов)(?!\p{L})|[🥰😍😘]/giu)?.length || 0;
        const score = hits * 2 + Math.min(3, m.text.match(HEART)?.length || 0);
        if (score && score + Math.min(m.text.length, 160) / 200 > best) {
          sweet = m;
          best = score + Math.min(m.text.length, 160) / 200;
        }
      }
      feature('m-cute', 'Самое милое сообщение', 'По нежным словам и сердечкам', sweet);
    }

    // рискованное
    let risky = null;
    for (const m of texts) {
      const h = new Date(m.t).getHours();
      const r = (m.text.match(RISKY) || []).length;
      if (!r) continue;
      const caps = (m.text.match(/\p{Lu}/gu) || []).length / Math.max(1, m.text.length);
      const s = r * 2 + (h < 5 ? 2.5 : 0) + Math.min(m.text.length, 200) / 80 + caps * 4 + (/[?!]{2,}/.test(m.text) ? 1 : 0);
      if (m.text.length > 12 && (!risky || s > risky.s)) risky = { s, m };
    }
    if (risky && risky.s >= 5) moment({ id: 'm-risky', icon: 'dice', title: 'Рискованное сообщение', caption: hm(risky.m.t) + (new Date(risky.m.t).getHours() < 5 ? ' ночи' : '') + '. После такого назад пути нет', score: clamp(risky.s / 9) }, risky.m);

    if (theme !== 'newyear' && theme !== 'valentine' && cuteBest && !group) moment({ id: 'm-cute', icon: 'heart', title: 'Самое милое сообщение', caption: 'Это хочется перечитывать', score: clamp(0.5 + cuteBest.s / 6) }, cuteBest.m);

    // неожиданное
    let unexp = null;
    for (const m of texts) {
      if (m.text.length < 30 || m.text.length > 260 || /https?:/.test(m.text)) continue;
      const ws = words(m.text).filter((w) => w.length > 3 && !STOP.has(w));
      if (ws.length < 4) continue;
      const rare = ws.filter((w) => (allFreq.get(w) || 0) <= 2).length;
      const s = ws.reduce((a, w) => a + Math.log(allN / (allFreq.get(w) || 1)), 0) / ws.length + rare * 0.8 + (/[!?]/.test(m.text) ? 0.5 : 0);
      if (rare >= 2 && (!unexp || s > unexp.s)) unexp = { s, m };
    }
    if (theme !== 'newyear' && unexp) moment({ id: 'm-unexp', icon: 'bolt', title: 'Неожиданное сообщение', caption: 'Редкие для вас слова', score: clamp(unexp.s / 18) }, unexp.m);

    // самое смешное (кто рассмешил)
    let funny = null;
    for (let i = 0; i < msgs.length - 1; i++) {
      const m = msgs[i]; if (m.kind !== 'text' || m.text.length < 12) continue;
      let n = 0;
      for (let k = i + 1; k < Math.min(msgs.length, i + 6); k++) if (msgs[k].from !== m.from && msgs[k].t - m.t < 900000 && LAUGH1.test(msgs[k].text || '')) n++;
      if (n >= (group ? 2 : 3) && (!funny || n > funny.n)) funny = { n, m };
    }
    if (funny) moment({ id: 'm-funny', icon: 'smile', title: 'Самое смешное сообщение', caption: funny.n + ' ' + plural(funny.n, 'ответ со смехом', 'ответа со смехом', 'ответов со смехом') + ' за 15 минут', score: clamp(0.4 + funny.n / 6) }, funny.m);

    // конец тишины
    if (theme !== 'newyear' && gdays >= 3 && msgs[gi].kind === 'text') moment({ id: 'm-silence', icon: 'moon', title: 'Конец тишины', caption: gdays + ' ' + plural(gdays, 'день', 'дня', 'дней') + ' молчания — и вот', score: clamp(gdays / 12) }, msgs[gi]);

    // начало
    const fi = msgs.findIndex((m) => m.kind === 'text');
    if (fi >= 0) moment({ id: 'm-first', icon: 'door', title: period.kind === 'all' ? 'С чего всё началось' : period.kind === 'year' ? 'С чего начался год' : 'Первое сообщение периода', caption: 'Первая фраза в выбранной переписке', score: 0.35 }, msgs[fi]);

    /* редкость: по силе вывода, с гарантией хотя бы одной легендарной */
    const assign = (list, nLeg, nRare) => {
      const s = list.slice().sort((a, b) => b.score - a.score);
      s.forEach((c, i) => (c.rarity = i < nLeg ? 'legendary' : i < nLeg + nRare ? 'rare' : 'common'));
    };
    const supporting = {
      valentine: ['cuteday', 'streak', 'starter', 'total', 'voice', 'longday'],
      birthday: ['word', 'cuteday', 'laugh', 'longday', 'streak', 'total', 'voice'],
      summer: ['word', 'longday', 'hour', 'night', 'laugh', 'peak', 'total'],
      newyear: ['word', 'peak', 'total', 'streak', 'longday', 'laugh', 'voice', 'night',
        'speed', 'short', 'silence', 'typos', 'emoji', 'sticker', 'miss', 'longtalk', 'love', 'meme', 'contact'],
    };
    if (theme !== 'neutral') {
      const extras = supporting[theme].map(id => cards.find(c => c.id === id)).filter(Boolean);
      const special = cards.filter(c => c.themed);
      cards.splice(0, cards.length, ...special, ...(theme === 'newyear' || theme === 'valentine' ? extras : extras.slice(0, Math.max(3, 8 - special.length))));
      const keep = new Set(['m-wish', 'm-cute', 'm-compliment', 'm-birthday', 'm-wish-you',
        'm-travel', 'm-outside', 'm-first', 'm-funny']);
      if (theme === 'newyear') keep.add('m-risky');
      if (theme === 'valentine') keep.delete('m-funny');
      if (theme === 'summer' || theme === 'newyear') keep.delete('m-cute');
      for (let i = moments.length - 1; i >= 0; i--) if (!keep.has(moments[i].id)) moments.splice(i, 1);
    }
    assign(cards, cards.length >= 9 ? 2 : 1, Math.round(cards.length * 0.35));
    const mo = moments.sort((a, b) => b.score - a.score).slice(0, 4);
    assign(mo, 1, 1);

    /* порядок: обычные → редкие → легендарные, моменты между ними */
    const rank = { common: 0, rare: 1, legendary: 2 };
    const wordCard = cards.find((c) => c.id === 'word');
    const rest = cards.filter((c) => c !== wordCard).sort((a, b) => rank[a.rarity] - rank[b.rarity] || a.score - b.score);
    const ordered = [wordCard, ...rest].filter(Boolean);
    if (theme !== 'newyear' && metrics.length) {
      const first = ordered.findIndex(c => c.themed);
      ordered.unshift(...ordered.splice(first, 1));
    }
    const moOrd = mo.slice().sort((a, b) => rank[a.rarity] - rank[b.rarity]);
    const items = [];
    const every = Math.max(2, Math.floor(ordered.length / (moOrd.length + 1)));
    ordered.forEach((c, i) => {
      items.push(Object.assign({ type: 'card' }, c));
      if ((i + 1) % every === 0 && moOrd.length && i < ordered.length - 1) items.push(Object.assign({ type: 'moment' }, moOrd.shift()));
    });
    moOrd.forEach((m) => items.push(Object.assign({ type: 'moment' }, m)));
    const rhythm = ['Спишь?', 'Кто рано встаёт, тот весь день спит', 'Дневная смена', 'Вечерние вентиляторы'][Math.floor(ph / 6)];
    const summary = {
      id: 'summary', icon: 'spark', type: 'card', rarity: 'legendary', title: 'Характер чата',
      value: rhythm,
      caption: 'Пик общения с ' + String(ph).padStart(2, '0') + ':00 до ' + String((ph + 1) % 24).padStart(2, '0') + ':00',
      rows: [['Сообщений', num(msgs.length)], ['Дней с общением', num(days.size)],
        ...(vsum ? [['Записей', num(vsum)]] : []), ...(wordCard ? [['Слово', wordCard.value]] : [])],
    };
    if (theme !== 'neutral') {
      summary.title = theme === 'newyear' ? 'Ваш ритм' : globalThis.CONFIG.skins[theme].title;
      if (metrics.length) {
        summary.rows = [...metrics.slice(0, 3), ['Всего сообщений', num(msgs.length)]];
        if (theme !== 'newyear') {
          summary.value = { valentine: 'Мразотная связь', birthday: 'На память', summer: 'Летние истории' }[theme];
          summary.caption = 'По словам и эмодзи в выбранном периоде';
        }
      } else if (theme !== 'newyear') {
        summary.caption = 'Мало общих тем. Только общий ритм чата.';
      }
    }
    items.push(summary);
    items.forEach((it, i) => (it.no = i + 1));

    return { theme, title: chat.title, type: chat.type, me, other, people, period: B, count: msgs.length, items, demo: !!chat.demo };
  };
})();
