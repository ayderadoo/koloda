/*
  Настройки продукта. Меняйте здесь — код трогать не нужно.
  Название нигде не пишется в тексте напрямую: везде подставляется CONFIG.name
  (в подписях — через шаблон {name}).
*/
globalThis.CONFIG = {
  name: 'Колода',
  hook: 'Итоги 2026 Года',
  lead: 'Собери из чата в Telegram карты со статистикой и яркими моментами.',
  privacy: 'Текст остаётся на устройстве. В журнал идут профиль, имя, размер и тип файла',

  // Оформление по умолчанию: neutral | newyear | birthday | valentine | summer
  // Можно переключить и адресом: index.html?skin=newyear
  skin: 'newyear',
  showSkinPicker: true, // показывать переключатель оформлений на главном экране

  // Ссылка, которая печатается внизу картинок для сторис (пусто — не печатать)
  shareUrl: 'ayderadoo.github.io/koloda',

  // Вход только через бота и после подписки на канал. api пустой — проверка выключена.
  gate: {
    api: 'https://koloda-89-168-24-91.sslip.io/api/access',
    bot: 'kolodachat_bot',
    uploadMaxMB: 49, // больше Bot API не принимает документ для журнала
  },

  holdMs: 800, // сколько держать пачку, мс
  sessionGapHours: 6, // пауза, после которой разговор считается новым
  maxFileMB: 200,

  rarities: {
    common: { label: 'Обычная', color: '#c9ccd6' },
    rare: { label: 'Редкая', color: '#5cc8ff' },
    legendary: { label: 'Легендарная', color: '#ffc94a' },
  },

  periods: { all: 'За всё время', year: 'Последний год', month: 'Последний месяц', custom: 'Свои даты' },

  /*
    Скины: акцентный цвет, фон, частицы (dust | snow | confetti | hearts | sun)
    и пара подписей. Структура экранов одна и та же.
  */
  skins: {
    neutral: {
      title: 'Без повода',
      accent: '#ab93ff',
      accent2: '#ffd6b8',
      bg: '#0f0e13',
      particles: 'dust',
      packTitle: '{name}',
      packSub: 'выпуск переписки',
      hook: null,
      finale: 'Коллекция собрана',
    },
    newyear: {
      title: 'Новый год',
      accent: '#977aff',
      accent2: '#c5c0ff',
      bg: '#0b0b1c',
      winter: true,
      lead: 'Собери из чата в Telegram новогодние карты со статистикой и яркими моментами.',
      particles: 'snow',
      packTitle: '{name}',
      packSub: 'новогодний выпуск',
      hook: null,
      finale: 'Новогодняя коллекция',
    },
    birthday: {
      title: 'День рождения',
      accent: '#ffb02e',
      accent2: '#fff0c9',
      bg: '#120e08',
      particles: 'confetti',
      packTitle: '{name}',
      packSub: 'праздничный выпуск',
      hook: 'Подарок из вашей переписки',
      finale: 'Праздничная коллекция',
    },
    valentine: {
      title: '14 февраля',
      accent: '#ff4f7b',
      accent2: '#ffd1dc',
      bg: '#14070c',
      particles: 'hearts',
      packTitle: '{name}',
      packSub: 'выпуск 14 февраля',
      hook: 'Ваша история в одной колоде',
      finale: 'Ваша коллекция собрана',
    },
    summer: {
      title: 'Лето',
      accent: '#ffd23f',
      accent2: '#fff4c2',
      bg: '#0c1310',
      particles: 'sun',
      packTitle: '{name}',
      packSub: 'летний выпуск',
      hook: 'Лето переписки в одной колоде',
      finale: 'Летняя коллекция собрана',
    },
  },
};
