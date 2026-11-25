// More Night in London content so it matches Nuit à Paris: stories, songs, talks, passport places,
// an evening task, street words and greetings. Merged into london.js at load.

// Street words: London objects you can click, plus the extra greetings of London passers-by.
export const words = {
  londonEye: ['the London Eye', 'ðə ˈlʌndən aɪ', 'зе ланден ай', 'Лондонське око (оглядове колесо)', 'The London Eye turns very slowly.', 'Лондонське око обертається дуже повільно.'],
  clockFace: ['the clock face', 'ðə klɒk feɪs', 'зе клок фейс', 'циферблат', 'The clock face glows at night.', 'Циферблат світиться вночі.'],
  railing: ['the railing', 'ðə ˈreɪlɪŋ', 'зе рейлін', 'поруччя', 'Hold on to the railing.', 'Тримайся за поруччя.'],
  parapet: ['the embankment wall', 'ði ɪmˈbæŋkmənt wɔːl', 'зі імбенкмент вол', 'парапет набережної', 'We lean on the embankment wall and watch the river.', 'Ми спираємося на парапет і дивимося на річку.'],
  pavement: ['the pavement', 'ðə ˈpeɪvmənt', 'зе пейвмент', 'тротуар', 'Walk on the pavement, not in the road.', 'Іди тротуаром, а не дорогою.'],
  cheers: ['Cheers!', 'tʃɪəz', 'чіаз', 'Дякую! / Будьмо!', 'Cheers, mate, have a good one!', 'Дякую, друже, гарного дня!'],
  alright: ['You alright?', 'juː ɔːlˈraɪt', 'ю олрайт', 'Як ти? / Усе гаразд?', 'Hiya! You alright, love?', 'Привіт! Як ти, люба?'],
  takeCare: ['Take care!', 'teɪk keə', 'тейк кеа', 'Бережи себе!', 'Take care, it’s dark tonight!', 'Бережи себе, сьогодні темно!'],
  brolly: ['Got a brolly?', 'ɡɒt ə ˈbrɒli', 'ґот е бролі', 'Маєш парасольку? (розм.)', 'It’s pouring! Got a brolly?', 'Ллє! Маєш парасольку?'],
};

// Falling-star words on top of london.js and london-extra.js
export const starWords = {
  tower: ['a tower', 'ə ˈtaʊə', 'е тауе', 'вежа', 'The tower is ninety-six metres tall.', 'Вежа заввишки дев’яносто шість метрів.'],
  bell: ['a bell', 'ə bel', 'е бел', 'дзвін', 'The bell rings every hour.', 'Дзвін б’є щогодини.'],
  crown: ['a crown', 'ə kraʊn', 'е краун', 'корона', 'The crown is made of gold.', 'Корона зроблена із золота.'],
  castle: ['a castle', 'ə ˈkɑːsl', 'е касл', 'замок', 'Windsor Castle is near London.', 'Віндзорський замок неподалік Лондона.'],
  guard: ['a guard', 'ə ɡɑːd', 'е ґад', 'вартовий', 'The guard stands very still.', 'Вартовий стоїть зовсім нерухомо.'],
  flag: ['a flag', 'ə flæɡ', 'е флеґ', 'прапор', 'The flag is flying over the palace.', 'Над палацом майорить прапор.'],
  statue: ['a statue', 'ə ˈstætʃuː', 'е стечу', 'пам’ятник, статуя', 'There is a statue of Churchill in the square.', 'На площі стоїть пам’ятник Черчиллю.'],
  library: ['a library', 'ə ˈlaɪbrəri', 'е лайбрері', 'бібліотека', 'I borrow books from the library.', 'Я беру книжки в бібліотеці.'],
  theatre: ['a theatre', 'ə ˈθɪətə', 'е сіете', 'театр', 'We are going to the theatre tonight.', 'Сьогодні ввечері ми йдемо в театр.'],
  market: ['a market', 'ə ˈmɑːkɪt', 'е макіт', 'ринок', 'The market sells fresh flowers.', 'На ринку продають свіжі квіти.'],
  postcard: ['a postcard', 'ə ˈpəʊstkɑːd', 'е поусткад', 'листівка', 'I send a postcard to my grandma.', 'Я надсилаю листівку бабусі.'],
  stamp: ['a stamp', 'ə stæmp', 'е стемп', 'поштова марка', 'I need a stamp for this letter.', 'Мені потрібна марка для цього листа.'],
  holiday: ['a holiday', 'ə ˈhɒlədeɪ', 'е холедей', 'відпустка, канікули', 'We are on holiday in London.', 'Ми у відпустці в Лондоні.'],
  journey: ['a journey', 'ə ˈdʒɜːni', 'е джерні', 'подорож', 'Have a safe journey!', 'Щасливої дороги!'],
  adventure: ['an adventure', 'ən ədˈventʃə', 'ен едвенче', 'пригода', 'Every night in London is an adventure.', 'Кожна ніч у Лондоні — пригода.'],
  silence: ['silence', 'ˈsaɪləns', 'сайленс', 'тиша', 'I love the silence of the night.', 'Я люблю нічну тишу.'],
};

export const GREETINGS = ['cheers', 'alright', 'takeCare'];
export const RAIN_GREETINGS = ['brolly'];

export const starStories = [
  { kind: 'fact', title: ['Elizabeth Tower', 'Вежа Єлизавети'], lines: [
    ['The tower was renamed in 2012.', 'Вежу перейменували у 2012 році.'],
    ['It was named after Queen Elizabeth II.', 'Її назвали на честь королеви Єлизавети II.'],
    ['There are 334 steps to the top.', 'До верху ведуть 334 сходинки.'],
  ] },
  { kind: 'fact', title: ['The clock and the pennies', 'Годинник і пенні'], lines: [
    ['Big Ben’s clock is very accurate.', 'Годинник Біг-Бена дуже точний.'],
    ['To fix it, workers put old pennies on the pendulum.', 'Щоб його налаштувати, робітники кладуть старі пенні на маятник.'],
    ['One penny makes the clock faster by two fifths of a second a day.', 'Одна монета пришвидшує годинник на дві п’ятих секунди на добу.'],
  ] },
  { kind: 'fact', title: ['Red phone boxes', 'Червоні телефонні будки'], lines: [
    ['The red phone box was designed in 1924.', 'Червону телефонну будку придумали у 1924 році.'],
    ['Few people use them to call now.', 'Тепер з них мало хто дзвонить.'],
    ['Some have become tiny libraries or cafés.', 'Деякі стали крихітними бібліотеками чи кав’ярнями.'],
  ] },
  { kind: 'fact', title: ['Black cabs', 'Чорні таксі'], lines: [
    ['London taxi drivers must learn every street.', 'Лондонські таксисти мусять вивчити кожну вулицю.'],
    ['This test is called “The Knowledge”.', 'Цей іспит називається «Знання».'],
    ['It can take three or four years to pass.', 'Щоб його скласти, може знадобитися три-чотири роки.'],
  ] },
  { kind: 'fact', title: ['The double-decker', 'Двоповерховий автобус'], lines: [
    ['London buses have been red for more than a hundred years.', 'Лондонські автобуси червоні вже понад сто років.'],
    ['The best seat is upstairs at the front.', 'Найкраще місце — нагорі спереду.'],
    ['From there you can see the whole street.', 'Звідти видно всю вулицю.'],
  ] },
  { kind: 'fact', title: ['Afternoon tea', 'Полуденний чай'], lines: [
    ['Afternoon tea was invented by a duchess.', 'Полуденний чай вигадала герцогиня.'],
    ['She felt hungry between lunch and dinner.', 'Їй хотілося їсти між обідом і вечерею.'],
    ['So she asked for tea, bread and cake at four o’clock.', 'Тож вона просила чай, хліб і торт о четвертій.'],
  ] },
  { kind: 'fact', title: ['London fog', 'Лондонський туман'], lines: [
    ['London was once famous for its thick fog.', 'Колись Лондон славився густим туманом.'],
    ['People called it a “pea-souper”.', 'Його називали «гороховим супом».'],
    ['Today the air is much cleaner.', 'Сьогодні повітря набагато чистіше.'],
  ] },
  { kind: 'fact', title: ['The King’s guards', 'Королівська варта'], lines: [
    ['The guards wear tall black hats made of fur.', 'Вартові носять високі чорні хутряні шапки.'],
    ['These hats are called bearskins.', 'Ці шапки називаються «ведмежі шкури».'],
    ['The guards must not smile or talk on duty.', 'На посту вартовим не можна усміхатися й говорити.'],
  ] },
  { kind: 'story', title: ['The fox who loved the Underground', 'Лисиця, яка любила метро'], lines: [
    ['One night a little fox went down into the Underground.', 'Одного вечора маленька лисиця спустилася в метро.'],
    ['She heard a voice say: “Mind the gap!”', 'Вона почула голос: «Обережно, проміжок!»'],
    ['She jumped over the gap and rode all the way to the zoo.', 'Вона перестрибнула проміжок і доїхала аж до зоопарку.'],
  ] },
  { kind: 'story', title: ['The bell who lost his voice', 'Дзвін, який загубив голос'], lines: [
    ['One morning Big Ben could not ring.', 'Одного ранку Біг-Бен не зміг подзвонити.'],
    ['The whole city waited in silence.', 'Усе місто чекало в тиші.'],
    ['A little girl sang “dong, dong, dong” from the bridge.', 'Маленька дівчинка заспівала з мосту: «дон, дон, дон».'],
    ['Big Ben laughed, and his voice came back.', 'Біг-Бен засміявся, і голос повернувся.'],
  ] },
  { kind: 'story', title: ['The swan and the boat', 'Лебідь і човен'], lines: [
    ['A white swan raced a little boat on the Thames.', 'Білий лебідь змагався з маленьким човном на Темзі.'],
    ['The boat was fast, but the swan was clever.', 'Човен був швидким, але лебідь — хитрим.'],
    ['He flew the last part and won.', 'Останню частину він пролетів і переміг.'],
  ] },
  { kind: 'story', title: ['Tea for the moon', 'Чай для місяця'], lines: [
    ['An old lady put two cups on her window sill.', 'Старенька поставила дві чашки на підвіконня.'],
    ['“One for me and one for the moon,” she said.', '«Одна для мене, одна для місяця», — сказала вона.'],
    ['In the morning, the moon’s cup was full of starlight.', 'Уранці чашка місяця була повна зоряного світла.'],
  ] },
];

// Traditional rhymes, public domain. Melody: "note:beats", 1 beat = a quarter.
export const starSongs = [
  {
    title: ['Row, Row, Row Your Boat', 'Веслуй, веслуй човником'],
    tempo: 96,
    lines: [
      ['Row, row, row your boat', 'Веслуй, веслуй човником', 'C4:1.5 C4:1.5 C4:1 D4:.5 E4:1.5'],
      ['Gently down the stream.', 'Тихо вниз по течії.', 'E4:1 D4:.5 E4:1 F4:.5 G4:3'],
      ['Merrily, merrily, merrily, merrily,', 'Весело, весело, весело, весело,', 'C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5'],
      ['Life is but a dream.', 'Життя — лише сон.', 'G4:1 F4:.5 E4:1 D4:.5 C4:3'],
    ],
  },
  {
    title: ['Baa, Baa, Black Sheep', 'Бе-бе, чорна овечко'],
    tempo: 100,
    lines: [
      ['Baa, baa, black sheep, have you any wool?', 'Бе-бе, чорна овечко, чи маєш ти вовну?', 'C4:1 C4:1 G4:1 G4:1 A4:.5 A4:.5 A4:.5 A4:.5 G4:2'],
      ['Yes, sir, yes, sir, three bags full.', 'Так, пане, так, пане, три мішки повні.', 'F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2'],
      ['One for the master, one for the dame,', 'Один для господаря, один для пані,', 'G4:1 G4:.5 G4:.5 F4:1 F4:1 E4:1 E4:.5 E4:.5 D4:2'],
      ['And one for the little boy who lives down the lane.', 'І один для хлопчика, що живе в провулку.', 'G4:.5 G4:.5 G4:.5 G4:.5 F4:.5 F4:.5 F4:1 E4:1 E4:1 D4:2'],
    ],
  },
  {
    title: ['Hot Cross Buns', 'Гарячі булочки з хрестиком'],
    tempo: 104,
    lines: [
      ['Hot cross buns! Hot cross buns!', 'Гарячі булочки! Гарячі булочки!', 'E4:1 D4:1 C4:2 E4:1 D4:1 C4:2'],
      ['One a penny, two a penny,', 'Одна за пенні, дві за пенні,', 'C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5'],
      ['Hot cross buns!', 'Гарячі булочки!', 'E4:1 D4:1 C4:2'],
    ],
  },
];

// Talks: the first choice is the right one.
export const talks = {
  bus: {
    title: 'Який автобус?',
    steps: [
      { npc: null,
        choices: [['Excuse me, which bus goes to Trafalgar Square?', 'Перепрошую, який автобус їде до Трафальгарської площі?'],
          ['Excuse me, which bus is the tallest?', 'Перепрошую, який автобус найвищий?'], ['I’d like a cup of rain.', 'Я б хотіла чашку дощу.']] },
      { npc: ['The number 12. The stop is just there.', 'Дванадцятий. Зупинка он там.'],
        choices: [['Do I pay on the bus?', 'Платити в автобусі?'], ['I am number twelve.', 'Я — номер дванадцять.'], ['Good morning, moon!', 'Доброго ранку, місяцю!']] },
      { npc: ['Just tap your card when you get on.', 'Просто прикладіть картку, коли заходите.'],
        choices: [['Brilliant, thanks a lot!', 'Чудово, дуже дякую!'], ['My card is a cat.', 'Моя картка — кіт.'], ['Mind the gap!', 'Обережно, проміжок!']] },
    ],
    end: ['No worries! Enjoy the ride!', 'Нема за що! Гарної поїздки!'],
  },
  photo: {
    title: 'Сфотографуєте мене?',
    steps: [
      { npc: null,
        choices: [['Excuse me, could you take a photo of me?', 'Перепрошую, можете мене сфотографувати?'],
          ['Excuse me, could you take Big Ben home?', 'Перепрошую, можете забрати Біг-Бен додому?'], ['I’m a photo.', 'Я — фотографія.']] },
      { npc: ['Of course! With Big Ben behind you?', 'Звісно! З Біг-Беном позаду?'],
        choices: [['Yes, please! Thank you!', 'Так, будь ласка! Дякую!'], ['No, with my breakfast.', 'Ні, з моїм сніданком.'], ['It’s half past nine.', 'Пів на десяту.']] },
      { npc: ['Say “cheese”!', 'Скажіть «сир»!'],
        choices: [['Cheese!', 'Сир!'], ['Bread!', 'Хліб!'], ['Goodbye!', 'До побачення!']] },
    ],
    end: ['Lovely photo! Have a great evening!', 'Чудове фото! Гарного вечора!'],
  },
  rain: {
    title: 'Під дощем',
    rain: true,
    steps: [
      { npc: ['What weather! Haven’t you got an umbrella?', 'Ну й погода! У вас немає парасольки?'],
        choices: [['No, I left it at the hotel.', 'Ні, я забула її в готелі.'],
          ['Yes, I am an umbrella.', 'Так, я парасолька.'], ['It’s sunny and hot today.', 'Сьогодні сонячно й спекотно.']] },
      { npc: ['Careful, the pavement is slippery!', 'Обережно, тротуар слизький!'],
        choices: [['Thanks, I’ll be careful!', 'Дякую, я буду обережна!'], ['The pavement is delicious.', 'Тротуар дуже смачний.'],
          ['I live in the rain.', 'Я живу в дощі.']] },
    ],
    end: ['Get home safe, love!', 'Щасливо дістатися додому, люба!'],
  },
};

export const PLACES = [
  ['hall', 'building:Westminster Hall', 'Westminster Hall', 'Вестмінстер-хол', 'This hall is more than nine hundred years old.', 'Цьому залу понад дев’ятсот років.'],
  ['court', 'building:Supreme Court', 'The Supreme Court', 'Верховний суд', 'The highest court in the country sits here.', 'Тут засідає найвищий суд країни.'],
];

export const TASKS = [
  ['cafe', 'Order something in a café.', 'Замовити щось у кафе.', 1, 'cafe'],
];
