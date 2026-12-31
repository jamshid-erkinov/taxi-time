const TEXT = {
en: {
  title: "Taxi time in New York", head: "How long will the taxi take?", close: "Close", more: "Details", tap: "Map of New York taxi zones", tap_a: "Tap the map: where from?", tap_b: "Now tap: where to?", manhattan: "Manhattan", city: "Whole city",
  days: "Mon Tue Wed Thu Fri Sat Sun", minutes: "{n} min", range: "8 of 10 trips: {low}–{high} min · {km} km", rare: "Taxis rarely go here, rough guess: {low}–{high} min · {km} km",
  line: "LightGBM, tested on {test} trips of October 2026: off by {mae:1} minutes on average (the usual time of the same trip: {base_mae:1}).",
  notes: [
    ["The problem", "<p>“When do I have to leave?” From the Upper East Side to Midtown a taxi takes 7 minutes at six in the morning and 18 minutes at five in the afternoon.</p>"],
    ["Data", "<p><a href='https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page'>TLC Trip Record Data</a>, open data of New York City: every yellow taxi trip from June to October 2026. After cleaning {trips} trips, of which I used 500,000 a month.</p><p>Cleaning means: no trips of zero minutes, no 200 km/h, no taxi that stands with the meter on for a day.</p>"],
    ["How it works", "<p>First a plain table: the usual (median) time between every two zones, {pairs} pairs. The model then learns only the correction: at this hour, on this day, from this zone, is it faster or slower than usual?</p><p>This keeps the model small, and it cannot say something silly for a trip it knows well.</p><p>It gets only what you know before you get in: from, to, day and hour. The real length of the trip is known only at the end, so the model does not see it.</p>"],
    ["Results", "<table><tr><th></th><th>Average error</th><th>Within 5 min</th></tr><tr><td>Usual time of the same trip</td><td>{base_mae:1} min</td><td>{base_close}%</td></tr><tr><td>LightGBM</td><td>{mae:1} min</td><td>{close}%</td></tr></table><p>Trained on June to September, tested on October, the way it would be used.</p>"],
    ["Mistakes and limits", "<ul><li>On trips over 40 minutes, mostly to the airports, the average error is {long_mae:1} minutes.</li><li>The model does not know about rain, accidents or a closed street today.</li><li>A zone is a whole neighbourhood. A trip from one end of it is longer than from the other.</li><li>For {rare:1}% of trips there were too few examples between the two zones; there the time comes from the distance on the map, and the page says so.</li></ul>"],
  ],
},
ru: {
  title: "Время такси в Нью-Йорке", head: "Сколько ехать на такси?", close: "Закрыть", more: "Подробнее", tap: "Карта зон такси Нью-Йорка", tap_a: "Нажмите на карту: откуда?", tap_b: "Теперь: куда?", manhattan: "Манхэттен", city: "Весь город",
  days: "Пн Вт Ср Чт Пт Сб Вс", minutes: "{n} мин", range: "8 из 10 поездок: {low}–{high} мин · {km} км", rare: "Здесь такси редки, примерно: {low}–{high} мин · {km} км",
  line: "LightGBM, проверка на {test} поездках октября 2026: ошибка в среднем {mae:1} минуты (обычное время этой же поездки: {base_mae:1}).",
  notes: [
    ["Задача", "<p>«Когда мне выходить?» Из Верхнего Ист-Сайда в Мидтаун такси едет 7 минут в шесть утра и 18 минут в пять вечера.</p>"],
    ["Данные", "<p><a href='https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page'>TLC Trip Record Data</a>, открытые данные Нью-Йорка: все поездки жёлтых такси с июня по октябрь 2026. После очистки {trips} поездок, я взял по 500 000 на месяц.</p><p>Очистка — это без поездок в ноль минут, без 200 км/ч и без такси, которое сутки стоит со включённым счётчиком.</p>"],
    ["Как это работает", "<p>Сначала простая таблица: обычное (медианное) время между двумя зонами, {pairs} пар. Модель учит только поправку: в этот час, в этот день, из этой зоны быстрее или медленнее обычного?</p><p>Так модель остаётся маленькой и не скажет глупость про знакомую поездку.</p><p>Она получает только то, что известно до посадки: откуда, куда, день и час. Настоящая длина пути известна лишь в конце, поэтому модель её не видит.</p>"],
    ["Результаты", "<table><tr><th></th><th>Средняя ошибка</th><th>В пределах 5 мин</th></tr><tr><td>Обычное время этой поездки</td><td>{base_mae:1} мин</td><td>{base_close}%</td></tr><tr><td>LightGBM</td><td>{mae:1} мин</td><td>{close}%</td></tr></table><p>Училась на июне–сентябре, проверена на октябре, как и было бы в жизни.</p>"],
    ["Ошибки и границы", "<ul><li>В поездках дольше 40 минут, чаще в аэропорты, средняя ошибка {long_mae:1} минуты.</li><li>Модель не знает про дождь, аварию или перекрытую сегодня улицу.</li><li>Зона — это целый район. С одного края ехать дольше, чем с другого.</li><li>Для {rare:1}% поездок между зонами было мало примеров; там время берётся из расстояния на карте, и страница об этом говорит.</li></ul>"],
  ],
},
uz: {
  title: "Nyu-Yorkda taksi vaqti", head: "Taksida qancha yo'l?", close: "Yopish", more: "Batafsil ma'lumot", tap: "Nyu-York taksi hududlari xaritasi", tap_a: "Xaritani bosing: qayerdan?", tap_b: "Endi bosing: qayerga?", manhattan: "Manhetten", city: "Butun shahar",
  days: "Du Se Ch Pa Ju Sh Ya", minutes: "{n} daq", range: "10 safardan 8 tasi: {low}–{high} daqiqa · {km} km", rare: "Bu yerda taksi kam yuradi, taxminan: {low}–{high} daqiqa · {km} km",
  line: "LightGBM, 2026-yil oktabrdagi {test} ta safarda sinaldi: o'rtacha {mae:1} daqiqa adashadi (shu safarning odatdagi vaqti: {base_mae:1}).",
  notes: [
    ["Muammo", "<p>«Qachon chiqishim kerak?» Yuqori Ist-Sayddan Midtaungacha taksi ertalab oltida 7 daqiqa, kechki beshda 18 daqiqa yuradi.</p>"],
    ["Ma'lumot", "<p><a href='https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page'>TLC Trip Record Data</a>, Nyu-York shahrining ochiq ma'lumoti: 2026-yil iyundan oktabrgacha sariq taksilarning barcha safarlari. Tozalangach {trips} ta safar qoldi, har oydan 500 000 tasini oldim.</p><p>Tozalash degani: nol daqiqalik safar, 200 km/soat tezlik va hisoblagichi bir kun yoqilgan taksi yo'q.</p>"],
    ["Qanday ishlaydi", "<p>Avval oddiy jadval: har ikki hudud orasidagi odatdagi (mediana) vaqt, {pairs} ta juftlik. Model faqat tuzatishni o'rganadi: shu soatda, shu kuni, shu hududdan odatdagidan tezmi yoki sekinmi?</p><p>Shunda model kichik bo'ladi va yaxshi bilgan yo'liga bema'ni javob bermaydi.</p><p>U faqat mashinaga o'tirishdan oldin ma'lum narsani oladi: qayerdan, qayerga, kun va soat. Yo'lning aniq uzunligi oxirida bilinadi, shuning uchun model uni ko'rmaydi.</p>"],
    ["Natija", "<table><tr><th></th><th>O'rtacha xato</th><th>5 daqiqa ichida</th></tr><tr><td>Shu safarning odatdagi vaqti</td><td>{base_mae:1} daq</td><td>{base_close}%</td></tr><tr><td>LightGBM</td><td>{mae:1} daq</td><td>{close}%</td></tr></table><p>Iyun–sentabrda o'rgandi, oktabrda sinaldi, hayotda ham shunday ishlatiladi.</p>"],
    ["Xatolar va chegaralar", "<ul><li>40 daqiqadan uzun yo'lda, ko'pincha aeroportga, o'rtacha xato {long_mae:1} daqiqa.</li><li>Model bugungi yomg'ir, avariya yoki yopiq ko'chani bilmaydi.</li><li>Hudud — butun bir mahalla. Uning bir chetidan yo'l boshqasidan uzunroq.</li><li>{rare:1}% safarda ikki hudud orasida misol kam edi; u yerda vaqt xaritadagi masofadan olinadi va sahifa buni aytadi.</li></ul>"],
  ],
},
};
