/*
  Настройки продукта. Меняйте здесь — код трогать не нужно.
  Название нигде не пишется в тексте напрямую: везде подставляется CONFIG.name
  (в подписях — через шаблон {name}).
*/
globalThis.CONFIG = {
  name: 'Колода',
  hook: 'Итоги года в Telegram',
  lead: 'Собери из чата в Telegram карты со статистикой и яркими моментами.',
  privacy: 'Текст остаётся на устройстве. В журнал идут профиль, имя, размер и тип файла',

  // Оформление по умолчанию: neutral | newyear | birthday | valentine | summer
  // Можно переключить и адресом: index.html?skin=newyear
  skin: 'newyear',
  availableSkins: ['newyear', 'valentine'],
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

  periods: { all: 'За всё время', year: String(new Date().getFullYear()) + ' год', month: 'Последний месяц', custom: 'Свои даты' },

  /*
    Ключ темы определяет набор карт в stats.js и оформление в fx.js.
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
      title: 'Итоги года',
      exampleTitle: 'Слово года', example: 'капибара',
      accent: '#0085dc',
      accent2: '#affcff',
      bg: '#0872ce',
      winter: true,
      lead: 'Узнайте ваше слово года и вспомните, с чего всё началось.',
      particles: 'snow',
      packTitle: '{name}',
      packSub: 'итоги года',
      hook: 'Ваш год в Telegram',
      finale: 'Ваши итоги',
    },
    birthday: {
      title: 'День рождения',
      exampleTitle: 'Пожелания', example: 'счастья',
      lead: 'Собери поздравления, пожелания и разговоры о подарках в одну праздничную колоду.',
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
      title: 'День святого Валентина',
      exampleTitle: 'Слова любви', example: 'люблю',
      lead: 'Узнай, кто чаще говорит комплименты и шлёт сердечки. Перечитай самые нежные сообщения.',
      accent: '#ff4f7b',
      accent2: '#ffd1dc',
      bg: '#c02459',
      particles: 'hearts',
      packTitle: '{name}',
      packSub: 'выпуск 14 февраля',
      hook: 'День святого Валентина',
      finale: 'Ваши знаки внимания',
    },
    summer: {
      title: 'Лето',
      exampleTitle: 'Планы на лето', example: 'море',
      lead: 'Вспомни, кто звал гулять, мечтал о море и первым предлагал сбежать от жары.',
      accent: '#ffd23f',
      accent2: '#fff4c2',
      bg: '#0c1310',
      particles: 'sun',
      packTitle: '{name}',
      packSub: 'летний выпуск',
      hook: 'Летняя колода',
      finale: 'Летняя коллекция собрана',
    },
  },
};
