/* Статистика: превращает переписку в карты и моменты. Всё считается на устройстве. */
(function () {
  const App = (window.App = window.App || {});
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
  const TYPOS = { 'щас': 'сейчас', 'чо': 'что', 'чё': 'что', 'незнаю': 'не знаю', 'извени': 'извини', 'ваще': 'вообще', 'вообщем': 'в общем', 'вобщем': 'в общем', 'пожалуста': 'пожалуйста', 'тоесть': 'то есть', 'както': 'как-то', 'чтото': 'что-то', 'всмысле': 'в смысле', 'сдесь': 'здесь', 'седня': 'сегодня', 'сёдня': 'сегодня', 'ложить': 'класть', 'прийдти': 'прийти', 'координально': 'кардинально', 'будующий': 'будущий', 'ихний': 'их', 'зделать': 'сделать', 'симпотичный': 'симпатичный', 'расчитывать': 'рассчитывать', 'агенство': 'агентство', 'ничо': 'ничего', 'чтонибудь': 'что-нибудь', 'кагда': 'когда', 'итак': 'и так' };

  const words = (s) => (s.toLowerCase().replace(/https?:\/\/\S+|@\w+/g, ' ').match(/\p{L}+/gu) || []);

  /* ---------- период ---------- */
  App.periodBounds = function (chat, p) {
    const first = chat.msgs[0].t, last = chat.msgs[chat.msgs.length - 1].t;
    const L = new Date(last);
    if (p.kind === 'year') return { from: new Date(L.getFullYear(), 0, 1).getTime(), to: new Date(L.getFullYear() + 1, 0, 1).getTime() - 1, label: String(L.getFullYear()), text: L.getFullYear() + ' год' };
    if (p.kind === 'month') {
      const from = new Date(L.getFullYear(), L.getMonth(), 1).getTime();
      return { from, to: new Date(L.getFullYear(), L.getMonth() + 1, 1).getTime() - 1, label: MONTHS[L.getMonth()], text: MONTHS[L.getMonth()] + ' ' + L.getFullYear() };
    }
    if (p.kind === 'custom' && p.from && p.to) {
      const a = new Date(p.from + 'T00:00:00'), b = new Date(p.to + 'T23:59:59');
      let label;
      if (a.getDate() === 1 && b.getDate() === new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) label = MONTHS[a.getMonth()];
      else if (a.getMonth() === 0 && a.getDate() === 1 && b.getMonth() === 11 && b.getDate() === 31 && a.getFullYear() === b.getFullYear()) label = String(a.getFullYear());
      else label = dShort(a.getTime()) + ' – ' + dShort(b.getTime());
      return { from: a.getTime(), to: b.getTime(), label, text: label };
    }
    return { from: first, to: last, label: 'за всё время', text: 'за всё время' };
  };

  /* ---------- главная функция ---------- */
  App.buildDeck = function (chat, period) {
    const B = App.periodBounds(chat, period);
    const all = chat.msgs;
    const msgs = all.filter((m) => m.t >= B.from && m.t <= B.to);
    if (msgs.length < 10) {
      const f = dLong(all[0].t), l = dLong(all[all.length - 1].t);
      throw new Error('За этот период слишком мало сообщений. Переписка идёт с ' + f + ' по ' + l + '.');
    }
    const group = chat.type === 'group';
    const people = [...new Set(msgs.map((m) => m.from))];
    const me = chat.me;
    const other = group ? null : people.find((p) => p !== me) || people[1];
    const by = (f) => { const o = {}; for (const p of people) o[p] = 0; for (const m of msgs) o[m.from] += f(m); return o; };
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
    const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
    const cards = [], moments = [];
    const card = (c) => cards.push(c);
    const texts = msgs.filter((m) => m.kind === 'text' && m.text);

    /* слова */
    const forms = new Map();
    const form = (st) => { const f = forms.get(st); return f ? [...f].sort((a, b) => b[1] - a[1])[0][0] : st; };
    const freq = new Map(), perPerson = new Map(), monthFreq = new Map();
    const allFreq = new Map();
    for (const m of all) if (m.text) for (const w of words(m.text)) if (w.length > 2) allFreq.set(w, (allFreq.get(w) || 0) + 1);
    let totalWords = 0;
    for (const m of texts) {
      const d = new Date(m.t); const mk = d.getFullYear() * 12 + d.getMonth();
      for (let w of words(m.text)) {
        totalWords++;
        w = w.replace(/ё/g, 'е');
        if (w.length < 3 || STOP.has(w) || /^(а?х[ах]+|х[еи]+х*)$/.test(w)) continue;
        if (people.some((p) => p.toLowerCase() === w)) continue;
        const raw = w; w = w.length > 5 ? w.slice(0, w.length - 2) : w; const sf = forms.get(w) || new Map(); sf.set(raw, (sf.get(raw) || 0) + 1); forms.set(w, sf);
        freq.set(w, (freq.get(w) || 0) + 1);
        const pp = perPerson.get(w) || {}; pp[m.from] = (pp[m.from] || 0) + 1; perPerson.set(w, pp);
        if (!monthFreq.has(mk)) monthFreq.set(mk, new Map());
        const mf = monthFreq.get(mk); mf.set(w, (mf.get(w) || 0) + 1);
      }
    }
    const allN = [...allFreq.values()].reduce((a, b) => a + b, 0) || 1;
    const scoreWord = (w, c, n) => (period.kind === 'all' ? c * Math.min(1, w.length / 5) : c * Math.min(1, w.length / 5) * Math.pow((c / n) / (((allFreq.get(w) || c) + 3) / allN), 0.35));
    const ranked = [...freq].map(([w, c]) => [w, c, scoreWord(w, c, totalWords || 1)]).sort((a, b) => b[2] - a[2]);
    if (ranked.length) {
      const [w, c] = ranked[0];
      const second = ranked[1] ? ranked[1][1] : 1;
      const pp = top(perPerson.get(w));
      const lead = pp[0];
      card({
        id: 'word', icon: 'quote', title: 'Слово: ' + B.label, value: form(w), big: true,
        caption: c + ' ' + plural(c, 'раз', 'раза', 'раз') + ' · ' + lead[0] + ' — ' + pct(lead[1], c) + '%',
        foot: 'Дальше: ' + ranked.slice(1, 4).map((x) => form(x[0])).join(', '),
        score: clamp(0.35 + (c / second - 1) / 2 + Math.min(c, 200) / 800),
      });
    }
    // слова по месяцам
    const mks = [...monthFreq.keys()].sort((a, b) => a - b);
    if (mks.length >= 3) {
      const rows = [];
      const used = new Set();
      for (const mk of mks.slice(-6)) {
        const mf = [...monthFreq.get(mk)].map(([w, c]) => [w, c * Math.min(1, w.length / 5) / Math.sqrt((freq.get(w) || c) + 1) * Math.sqrt(c)]).sort((a, b) => b[1] - a[1]);
        const pick = mf.find((x) => !used.has(x[0]));
        if (pick) { used.add(pick[0]); rows.push([MONTHS[mk % 12].slice(0, 3), form(pick[0])]); }
      }
      card({ id: 'months', icon: 'calendar', title: 'Слово месяца', value: rows[rows.length - 1][1], rows, caption: 'Каждый месяц — своё слово', score: 0.45 + mks.length / 60 });
    }

    /* всего сообщений */
    const cnt = by(() => 1);
    const ct = top(cnt);
    card({
      id: 'total', icon: 'stack', title: 'Сообщений: ' + B.label, value: num(msgs.length),
      bars: ct.slice(0, 5).map(([p, n]) => ({ label: p, pct: pct(n, msgs.length), val: num(n) })),
      caption: group ? 'Больше всех пишет ' + ct[0][0] : ct[0][0] + ' пишет больше: ' + pct(ct[0][1], msgs.length) + '%',
      score: clamp(msgs.length / 20000 + Math.abs(ct[0][1] / msgs.length - 0.5)),
    });
    if (group && ct.length > 2) {
      const quiet = ct[ct.length - 1];
      card({ id: 'quiet', icon: 'mute', title: 'Тихоня чата', value: quiet[0], caption: 'всего ' + num(quiet[1]) + ' ' + plural(quiet[1], 'сообщение', 'сообщения', 'сообщений') + ' — ' + pct(quiet[1], msgs.length) + '% чата', score: clamp(0.3 + (ct[0][1] / Math.max(1, quiet[1])) / 40) });
    }

    /* разговоры: инициатор, скорость, короткий */
    const gap = (window.CONFIG.sessionGapHours || 6) * 3600000;
    const sessions = [];
    for (let i = 0; i < msgs.length; i++) {
      if (!i || msgs[i].t - msgs[i - 1].t > gap) sessions.push([i]);
      else sessions[sessions.length - 1].push(i);
    }
    const starts = {}; people.forEach((p) => (starts[p] = 0));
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
      const delays = {}; people.forEach((p) => (delays[p] = []));
      for (let i = 1; i < msgs.length; i++) {
        const a = msgs[i - 1], b = msgs[i];
        if (a.from !== b.from && b.t - a.t < gap) delays[b.from].push(b.t - a.t);
      }
      const med = (a) => { if (!a.length) return Infinity; a = a.slice().sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
      const md = people.map((p) => [p, med(delays[p])]).filter((x) => x[1] < Infinity).sort((a, b) => a[1] - b[1]);
      if (md.length === 2) {
        const f = (ms) => (ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + ' сек' : Math.round(ms / 60000) + ' мин');
        card({ id: 'speed', icon: 'bolt', title: 'Кто отвечает быстрее', value: md[0][0], caption: 'в среднем за ' + f(md[0][1]) + ' · ' + md[1][0] + ' — за ' + f(md[1][1]), score: clamp((md[1][1] / Math.max(md[0][1], 1000) - 1) / 8) });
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
    if (shortS) card({ id: 'short', icon: 'minus', title: 'Самый короткий разговор', value: shortS.ms.map((m) => '«' + cut(m.text, 18) + '»').join(' — '), small: true, caption: dLong(shortS.ms[0].t) + ' · и тишина до следующего раза', score: 0.3 });

    /* дни */
    const days = new Map();
    for (const m of msgs) { const k = dayKey(m.t); const d = days.get(k) || { n: 0, cute: 0, first: m.t, last: m.t }; d.n++; d.last = m.t; days.set(k, d); }
    const busiest = [...days].sort((a, b) => b[1].n - a[1].n)[0];
    const avg = msgs.length / days.size;
    card({ id: 'longday', icon: 'sun', title: 'Самый длинный день', value: dShort(keyDate(busiest[0]).getTime()), caption: num(busiest[1].n) + ' ' + plural(busiest[1].n, 'сообщение', 'сообщения', 'сообщений') + ' · с ' + hm(busiest[1].first) + ' до ' + hm(busiest[1].last), foot: 'обычно — около ' + Math.round(avg) + ' в день', score: clamp((busiest[1].n / avg - 2) / 8) });

    // тишина
    let gi = 0, gmax = 0;
    for (let i = 1; i < msgs.length; i++) if (msgs[i].t - msgs[i - 1].t > gmax) { gmax = msgs[i].t - msgs[i - 1].t; gi = i; }
    const gdays = Math.floor(gmax / DAY);
    if (gdays >= 2) {
      const back = msgs[gi];
      card({ id: 'silence', icon: 'moon', title: 'Самая долгая тишина', value: gdays + ' ' + plural(gdays, 'день', 'дня', 'дней'), caption: 'с ' + dShort(msgs[gi - 1].t) + ' по ' + dShort(back.t) + (back.text ? ' · первым словом было «' + cut(back.text, 40) + '»' : ''), score: clamp(gdays / 10) });
    }

    // серия дней подряд
    const dk = [...days.keys()].sort((a, b) => a - b).map((k) => keyDate(k).getTime());
    let run = 1, best = 1, bestEnd = dk[0];
    for (let i = 1; i < dk.length; i++) { run = Math.round((dk[i] - dk[i - 1]) / DAY) === 1 ? run + 1 : 1; if (run > best) { best = run; bestEnd = dk[i]; } }
    if (best >= 5) card({ id: 'streak', icon: 'flame', title: 'Без перерыва', value: best + ' ' + plural(best, 'день', 'дня', 'дней'), caption: 'переписка каждый день: с ' + dShort(bestEnd - (best - 1) * DAY) + ' по ' + dShort(bestEnd), score: clamp(best / 120) });

    /* нежность */
    let cuteBest = null;
    for (const m of texts) {
      const h = (m.text.match(CUTE) || []).length + (m.text.match(CUTE_E) || []).length;
      if (!h) continue;
      days.get(dayKey(m.t)).cute += h;
      const wc = words(m.text).length;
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
    const ty = {}, tyw = {}, tyWords = {};
    people.forEach((p) => { ty[p] = 0; tyw[p] = 0; tyWords[p] = {}; });
    for (const m of texts) for (const w of words(m.text)) { tyw[m.from]++; if (TYPOS[w]) { ty[m.from]++; tyWords[m.from][w] = (tyWords[m.from][w] || 0) + 1; } }
    const tyr = people.filter((p) => tyw[p] > 50).map((p) => [p, (ty[p] * 1000) / tyw[p]]).sort((a, b) => b[1] - a[1]);
    const tySum = people.reduce((a, p) => a + ty[p], 0);
    if (tyr.length && tySum >= 5) {
      const lead = tyr[0][0];
      const tw = top(tyWords[lead]).slice(0, 2).map(([w, n]) => '«' + w + '» ×' + n).join(' · ');
      card({ id: 'typos', icon: 'pen', title: 'Кто пишет небрежнее', value: lead, bars: tyr.slice(0, 4).map(([p, r]) => ({ label: p, pct: Math.round((r / tyr[0][1]) * 100), val: r.toFixed(1) + '‰' })), caption: tw + ' — по словарю частых ошибок', score: clamp(tyr[0][1] / 25) });
    }

    /* ночь */
    const night = by((m) => { const h = new Date(m.t).getHours(); return h < 5 ? 1 : 0; });
    const nt = people.map((p) => [p, cnt[p] ? night[p] / cnt[p] : 0, night[p]]).sort((a, b) => b[1] - a[1]);
    const nsum = people.reduce((a, p) => a + night[p], 0);
    if (nsum >= 8 && nt[0][1] >= 0.05) card({ id: 'night', icon: 'owl', title: 'Ночной житель', value: nt[0][0], caption: Math.round(nt[0][1] * 100) + '% сообщений — между полуночью и пятью утра', score: clamp(nt[0][1] * 3) });

    /* час пик */
    const hours = new Array(24).fill(0); msgs.forEach((m) => hours[new Date(m.t).getHours()]++);
    const ph = hours.indexOf(Math.max(...hours));
    card({ id: 'hour', icon: 'clock', title: 'Ваш час', value: String(ph).padStart(2, '0') + ':00', caption: 'в этот час написано ' + pct(hours[ph], msgs.length) + '% всех сообщений', hours: hours.map((h) => h / hours[ph]), score: 0.2 + (ph < 6 ? 0.4 : 0) });

    /* смех */
    const laugh = by((m) => (m.text ? (m.text.match(LAUGH) || []).length : 0));
    const lt = top(laugh), lsum = lt.reduce((a, x) => a + x[1], 0);
    if (lsum >= 10) card({ id: 'laugh', icon: 'smile', title: 'Кто больше смеётся', value: lt[0][0], caption: '«ахах», «ору» и 😂 — ' + num(lt[0][1]) + ' ' + plural(lt[0][1], 'раз', 'раза', 'раз'), score: clamp(lsum / 1500 + (lt[0][1] / lsum - 0.5)) });

    /* эмодзи */
    const em = new Map();
    for (const m of texts) for (const e of m.text.match(EMOJI) || []) em.set(e, (em.get(e) || 0) + 1);
    const et = [...em].sort((a, b) => b[1] - a[1]);
    if (et.length && et[0][1] >= 5) card({ id: 'emoji', icon: 'emoji', title: 'Эмодзи: ' + B.label, value: et[0][0], big: true, emoji: true, caption: '×' + num(et[0][1]) + (et.length > 1 ? ' · дальше ' + et.slice(1, 4).map((x) => x[0]).join(' ') : ''), score: clamp(et[0][1] / 400) });

    /* стикеры (группа) */
    if (group) {
      const sk = top(by((m) => (m.kind === 'sticker' ? 1 : 0)));
      if (sk[0][1] >= 5) card({ id: 'sticker', icon: 'sticker', title: 'Стикерный маньяк', value: sk[0][0], caption: num(sk[0][1]) + ' ' + plural(sk[0][1], 'стикер', 'стикера', 'стикеров') + ' вместо слов', score: clamp(sk[0][1] / 150) });
    }

    /* самое длинное сообщение */
    const longest = texts.reduce((a, m) => (m.text.length > (a ? a.text.length : 0) ? m : a), null);
    if (longest && longest.text.length > 60) card({ id: 'longest', icon: 'scroll', title: 'Самое длинное сообщение', value: num(longest.text.length) + ' ' + plural(longest.text.length, 'знак', 'знака', 'знаков'), caption: longest.from + ': «' + cut(longest.text, 70) + '»', score: clamp(longest.text.length / 2500) });

    /* ---------- моменты ---------- */
    const used = new Set();
    const ctx = (i) => {
      const t0 = msgs[i].t; const out = [];
      let a = i, b = i;
      while (a > 0 && i - a < 3 && t0 - msgs[a - 1].t < 3 * 3600000) a--;
      while (b < msgs.length - 1 && b - i < 3 && msgs[b + 1].t - t0 < 3 * 3600000 && b - a < 6) b++;
      for (let k = a; k <= b; k++) { used.add(k); out.push(Object.assign({}, msgs[k], { own: !group && msgs[k].from === me, hl: k === i })); }
      return out;
    };
    const idx = new Map(msgs.map((m, i) => [m, i]));
    const moment = (o, m) => { const i = idx.get(m); if (i == null || used.has(i)) return; moments.push(Object.assign(o, { date: dLong(m.t), lines: ctx(i) })); };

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

    if (cuteBest && !group) moment({ id: 'm-cute', icon: 'heart', title: 'Самое милое сообщение', caption: 'Это хочется перечитывать', score: clamp(0.5 + cuteBest.s / 6) }, cuteBest.m);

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
    if (unexp) moment({ id: 'm-unexp', icon: 'bolt', title: 'Неожиданное сообщение', caption: 'Слова, которых в этом чате больше не было', score: clamp(unexp.s / 18) }, unexp.m);

    // самое смешное (кто рассмешил)
    let funny = null;
    for (let i = 0; i < msgs.length - 1; i++) {
      const m = msgs[i]; if (m.kind !== 'text' || m.text.length < 12) continue;
      let n = 0;
      for (let k = i + 1; k < Math.min(msgs.length, i + 6); k++) if (msgs[k].from !== m.from && msgs[k].t - m.t < 900000 && LAUGH1.test(msgs[k].text || '')) n++;
      if (n >= (group ? 2 : 3) && (!funny || n > funny.n)) funny = { n, m };
    }
    if (funny) moment({ id: 'm-funny', icon: 'smile', title: 'Самое смешное сообщение', caption: funny.n + ' ' + plural(funny.n, 'человек засмеялся', 'человека засмеялись', 'человек засмеялись') + ' сразу', score: clamp(0.4 + funny.n / 6) }, funny.m);

    // конец тишины
    if (gdays >= 3 && msgs[gi].kind === 'text') moment({ id: 'm-silence', icon: 'moon', title: 'Конец тишины', caption: gdays + ' ' + plural(gdays, 'день', 'дня', 'дней') + ' молчания — и вот', score: clamp(gdays / 12) }, msgs[gi]);

    // начало
    const fi = msgs.findIndex((m) => m.kind === 'text');
    if (fi >= 0) moment({ id: 'm-first', icon: 'door', title: period.kind === 'all' ? 'С чего всё началось' : 'Первое сообщение периода', caption: 'Самое первое «привет» в этой колоде', score: 0.35 }, msgs[fi]);

    /* редкость: по силе вывода, с гарантией хотя бы одной легендарной */
    const assign = (list, nLeg, nRare) => {
      const s = list.slice().sort((a, b) => b.score - a.score);
      s.forEach((c, i) => (c.rarity = i < nLeg ? 'legendary' : i < nLeg + nRare ? 'rare' : 'common'));
    };
    assign(cards, cards.length >= 9 ? 2 : 1, Math.round(cards.length * 0.35));
    const mo = moments.sort((a, b) => b.score - a.score).slice(0, 4);
    assign(mo, 1, 1);

    /* порядок: обычные → редкие → легендарные, моменты между ними */
    const rank = { common: 0, rare: 1, legendary: 2 };
    const wordCard = cards.find((c) => c.id === 'word');
    const rest = cards.filter((c) => c !== wordCard).sort((a, b) => rank[a.rarity] - rank[b.rarity] || a.score - b.score);
    const ordered = [wordCard, ...rest].filter(Boolean);
    const moOrd = mo.slice().sort((a, b) => rank[a.rarity] - rank[b.rarity]);
    const items = [];
    const every = Math.max(2, Math.floor(ordered.length / (moOrd.length + 1)));
    ordered.forEach((c, i) => {
      items.push(Object.assign({ type: 'card' }, c));
      if ((i + 1) % every === 0 && moOrd.length && i < ordered.length - 1) items.push(Object.assign({ type: 'moment' }, moOrd.shift()));
    });
    moOrd.forEach((m) => items.push(Object.assign({ type: 'moment' }, m)));
    items.forEach((it, i) => (it.no = i + 1));

    return { title: chat.title, type: chat.type, me, other, people, period: B, count: msgs.length, items, demo: !!chat.demo };
  };
})();
