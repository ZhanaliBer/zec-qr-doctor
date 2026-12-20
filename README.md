# Zlink

[Открыть Zlink](https://zec-qr-doctor.vercel.app/) · [GitHub Pages](https://zhanaliber.github.io/zec-qr-doctor/)

Zcash Build Weekend · Developer Tools & Infrastructure

**Create** создаёт платёжную ссылку и QR по адресу Sapling основной сети Zcash (zs1), сумме в ZEC и необязательному текстовому memo. **Inspect** разбирает ссылку и показывает её поля. Поддерживается один получатель и текст до 512 байт. Любой, у кого есть ссылка или QR, может прочитать memo. Приложение не отправляет деньги.

### Запуск Zlink

Откройте `index.html` в браузере. Это автономная версия с Preact в режиме совместимости с React. Исходники React, TypeScript и Vite находятся в `zlink/`. Для разработки нужны Node.js 22.12+ и npm.

```sh
cd zlink
npm install
npm run dev
```

Проверки исходников — `npm test`, `npm run lint`, `npm run build`. Для браузерных тестов запустите локальный сервер, затем в другом терминале из `zlink/` выполните `npx playwright install chromium` и `npm run e2e`. Адреса из тестов предназначены только для проверки формата. Не отправляйте на них средства.

Сборка Vite попадает в `zlink/dist/`. Изменения исходников автоматически не обновляют статическую главную страницу. Уведомления о лицензиях Zlink находятся в `zlink/THIRD_PARTY.txt`.

## QR Doctor

[Открыть на Vercel](https://zec-qr-doctor.vercel.app/qr-doctor.html) · [GitHub Pages](https://zhanaliber.github.io/zec-qr-doctor/qr-doctor.html)

Инструмент для трека Developer Tools & Infrastructure. Загружает PNG, JPEG или WebP с одним QR или принимает платёжную ссылку Zcash ZIP‑321 текстом. Показывает сеть, сумму, адрес, предупреждения и подсказки по исправлению. Не подключается к кошельку, не отправляет деньги и не сохраняет данные. Анализ выполняется в браузере, изображения не передаются серверу.

### Запуск

Откройте qr-doctor.html в современном браузере. Сайт не требует установки, сборки или бэкенда. Кнопки примеров показывают корректный запрос, несовпадение сети и лишнюю точность суммы. Образец взят из спецификации, не переводите на этот адрес средства.

Для ShieldPay используйте Testnet QR, чтобы проверить настоящий формат запроса. Demo QR ShieldPay содержит веб-ссылку на checkout: инструмент объяснит разницу и не откроет её автоматически.

### Проверка

Выполните `node check.mjs` с Node.js 22 или новее. Правила и образцы: https://zips.z.cash/zip-0321

### Границы прототипа

ZEC для одного получателя. Mainnet и Testnet. Для Sapling и Unified проверяется контрольная сумма, но состав Unified-адреса не проверяется; для прозрачных адресов проверяются сеть по префиксу и форма строки, не Base58Check. Проверка не устанавливает владельца адреса, не подтверждает оплату и не обещает совместимость со всеми кошельками. Не меняйте реквизиты наугад.

Для декодирования QR используется jsQR 1.4.0 (Apache-2.0), встроенный для офлайн-работы. См. THIRD_PARTY.txt.

### Аккаунты

Форма входа на Vercel доступна по email и паролю. Регистрация требует подтверждения почты. Встроенный почтовый сервис Supabase пока доставляет письма только разрешённым членам команды; для публичной регистрации нужен отдельный SMTP.

Без входа сканирование QR работает как прежде. Проект Supabase используется только для Auth; запросы и картинки QR не передаются в базу. Интерфейс входа проверяется командой node check-auth.mjs. Не добавляйте сюда соединение PostgreSQL, секретные ключи или пароли.

Кнопка **Try Demo Account** открывает отдельную анонимную сессию Supabase без почты и пароля. Демо сохраняется в текущей вкладке и не заменяет личную сессию. Не предоставляйте анонимным аккаунтам доступ к истории или платёжным данным. Для публичного использования проверьте лимиты анонимного входа и настройте защиту от ботов.

### ShieldPay

On Vercel, select **Connect ShieldPay**, sign in there or launch Demo, then select **Check QR in QR Doctor** on one invoice. The two tabs exchange only the selected QR content. No account credentials, session tokens or invoice history are shared. A Demo checkout is not a Zcash payment request. Testnet requires a currently payable invoice.

Run the handoff checks with `node check-shieldpay.mjs`.
