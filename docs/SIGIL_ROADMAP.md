# Project Sigil — Roadmap

> Pet-проект: URL shortener с аналитикой. Цель — переквалификация frontend → full stack.
> Кодовое имя: **Sigil** (от sigil — короткий магический знак, ссылающийся на что-то большее).
> Стек: Node.js, TypeScript, Fastify, PostgreSQL, Prisma, Redis, BullMQ, Next.js, Docker, GitHub Actions.

## Структура плана

5 фаз по неделе каждая (~20-25 часов в неделю):

1. **Фаза 1: MVP** — рабочий end-to-end сервис
2. **Фаза 2: Auth, кеширование, аналитика** — превращение MVP в продукт
3. **Фаза 3: Quality & Observability** — тесты, метрики, логирование
4. **Фаза 4: CI/CD & Infrastructure** — деплой одним push
5. **Фаза 5: Scale & системный дизайн** — что отличает middle от senior

## Принципы работы

- **Не пиши идеально с первого раза.** Работающий MVP лучше идеальной архитектуры, которая зависла на дне 3.
- **Веди дневник в README** — что узнал, какие принял решения и почему. Это твой "loom" для будущих интервью.
- **Conventional Commits** — `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`. Осмысленные PR-ы даже если ты сам автор и ревьюер.
- **Один важный коммит в день минимум** — лучше много мелких, чем один в неделю.
- **ADR (Architecture Decision Records)** — каждое нетривиальное решение фиксируй в `docs/adr/`. На собесах это золото.
- **README — главный артефакт.** В конце каждой фазы он должен выглядеть как у production-проекта.

---

# Фаза 1: MVP (Неделя 1)

**Цель:** работающий end-to-end сервис, который реально сокращает ссылки и редиректит.

## День 1 (пн): Подготовка окружения и monorepo

**Задачи:**
1. Установить pnpm (если ещё нет): `npm install -g pnpm`
2. Создать репозиторий на GitHub `sigil`, склонировать
3. Инициализировать pnpm workspace: `pnpm-workspace.yaml`, корневой `package.json`
4. Создать структуру:
   ```
   apps/
     api/         (Fastify)
     web/         (Next.js)
   packages/
     shared/      (общие типы, Zod-схемы)
   ```
5. Установить Turborepo, настроить `turbo.json` с pipeline `build`, `dev`, `lint`, `test`
6. Корневой TypeScript: `tsconfig.base.json` с `strict: true`, project references
7. ESLint + Prettier (одна конфигурация в корне)
8. Husky + lint-staged для pre-commit hooks
9. Первый коммит: `chore: initial monorepo setup`

**Почему так:**
- *Монорепо:* как frontend ты знаешь боль рассинхрона типов между API и UI. `packages/shared` решает это раз и навсегда — то же DTO и на бэке, и на фронте.
- *Turborepo:* кэширует результаты сборки/тестов, ускоряет CI в разы. На собесах часто спрашивают про опыт с монорепо.
- *pnpm:* быстрее npm/yarn, эффективнее по диску, отличная поддержка workspaces.

**Что почитать:**
- [Turborepo Handbook](https://turbo.build/repo/docs/handbook) — главы "Workspaces" и "Configuring Tasks"
- [pnpm Workspaces](https://pnpm.io/workspaces)
- ["Why I prefer pnpm over npm and yarn"](https://refine.dev/blog/pnpm-vs-npm-and-yarn/)

**Подводные камни:**
- Не пытайся настроить всё идеально с первого раза
- TypeScript project references поначалу путают — не углубляйся, потом разберёшься

**Чек-поинт:** `pnpm install` отрабатывает, `pnpm turbo run lint` проходит.

---

## День 2 (вт): Fastify скелет + Docker Compose

**Задачи:**
1. В `apps/api`: установить `fastify`, `@fastify/sensible`, `zod`, `pino-pretty` (dev)
2. Создать `src/server.ts` — фабрика приложения (`buildApp()` без `listen()` — упростит тесты)
3. `src/index.ts` — точка входа, зовёт `buildApp().listen()`
4. Структура папок:
   ```
   src/
     modules/
       links/
         links.routes.ts
         links.service.ts
         links.repository.ts
         links.schema.ts      (Zod-схемы)
     plugins/                  (Fastify plugins)
     config/                   (env, типизированный config)
     server.ts
     index.ts
   ```
5. Тестовый роут `GET /health` → `{ status: 'ok' }`
6. Конфиг через env: `dotenv` + Zod-схема для валидации env-переменных. Приложение не должно стартовать с кривыми env.
7. `docker-compose.yml` с `postgres:16-alpine` и `redis:7-alpine`, проброс портов, volumes

**Почему так:**
- *Fastify, а не Express:* Express в режиме поддержки. Fastify быстрее, с нативной поддержкой схем, TypeScript-first, плагинная архитектура. На собесах "почему Fastify" — отличный ответ.
- *`buildApp()` отдельно от `listen()`:* для интеграционных тестов `app.inject()` — в разы быстрее реального HTTP-сервера.
- *Валидация env через Zod:* самый недооценённый паттерн. Приложение не запустится с кривыми env — это лучше, чем падать в рантайме на третьем запросе.

**Что почитать:**
- [Fastify Getting Started](https://fastify.dev/docs/latest/Guides/Getting-Started/) — целиком
- [Fastify Plugins guide](https://fastify.dev/docs/latest/Guides/Plugins-Guide/) — ключевая концепция, не пропускай
- ["The Twelve-Factor App"](https://12factor.net/config) — глава III про конфиг через env

**Подводные камни:**
- Fastify-плагины инкапсулированы. Если хочешь "пробросить" декоратор наружу — оборачивай через `fastify-plugin` (`fp()`).
- Не используй `app.get()` в `index.ts` прямо — заворачивай роуты в плагины.

**Чек-поинт:** `docker compose up` поднимает postgres+redis, `pnpm dev` запускает сервер, `curl localhost:3000/health` возвращает JSON.

---

## День 3 (ср): Prisma + схема БД + первая миграция

**Задачи:**
1. Установить `prisma` и `@prisma/client` в `apps/api`
2. `pnpm prisma init` — создаст `prisma/schema.prisma`
3. Минимальная схема для Фазы 1:
   ```prisma
   model User {
     id        String   @id @default(cuid())
     email     String   @unique
     createdAt DateTime @default(now())
     links     Link[]
   }
   
   model Link {
     id          String   @id @default(cuid())
     shortCode   String   @unique
     originalUrl String
     userId      String?
     user        User?    @relation(fields: [userId], references: [id])
     createdAt   DateTime @default(now())
     clicks      Click[]
     
     @@index([shortCode])
     @@index([userId])
   }
   
   model Click {
     id        String   @id @default(cuid())
     linkId    String
     link      Link     @relation(fields: [linkId], references: [id], onDelete: Cascade)
     createdAt DateTime @default(now())
     
     @@index([linkId, createdAt])
   }
   ```
4. `pnpm prisma migrate dev --name init`
5. `src/lib/prisma.ts` — singleton PrismaClient (в dev с hot-reload без этого создашь сотни коннекшенов)
6. Освоить Prisma Studio: `pnpm prisma studio`
7. Поэкспериментировать: создать несколько записей, сделать запросы

**Почему так:**
- *cuid, а не autoincrement int:* короче и предсказуемее, не утекает количество записей ("у вас сегодня создано всего 50 ссылок"), генерируется на клиенте без обращения к БД.
- *Индексы прямо сейчас:* `GET /:shortCode` — самый горячий путь. Без индекса БД делает full table scan. На 1000 ссылках норм, на миллионе — катастрофа. Привыкай думать об индексах при проектировании.
- *Composite index `[linkId, createdAt]`:* для будущих запросов "клики по ссылке X за период". Думай вперёд.

**Что почитать:**
- [Prisma Data Model](https://www.prisma.io/docs/orm/prisma-schema/data-model/models)
- [Prisma Relations](https://www.prisma.io/docs/orm/prisma-schema/data-model/relations) — критично
- [Prisma в dev с hot-reload](https://www.prisma.io/docs/orm/more/help-and-troubleshooting/help-articles/nextjs-prisma-client-dev-practices)
- Глава 3 из *DDIA* Kleppmann — про B-tree индексы (если есть час)

**Подводные камни:**
- Не выноси `PrismaClient` в каждый файл — один singleton.
- `migrate dev` для локалки, `migrate deploy` для прода (только применяет файлы миграций, не изменяет схему).

**Чек-поинт:** миграция применена, через Prisma Studio видишь таблицы.

---

## День 4 (чт): Бизнес-логика — создание короткой ссылки

**Задачи:**
1. В `packages/shared` создать Zod-схему `CreateLinkInput`:
   ```typescript
   export const createLinkSchema = z.object({
     originalUrl: z.string().url().max(2048),
     customAlias: z.string().min(3).max(20).regex(/^[a-zA-Z0-9-_]+$/).optional()
   });
   ```
2. `LinksRepository` — тонкий слой над Prisma (`create`, `findByShortCode`, `findByUserId`)
3. `LinksService` — бизнес-логика:
   - Генерация короткого кода (`nanoid` с алфавитом `nolookalikes`)
   - Обработка коллизий (до 3 попыток)
   - Валидация URL (нельзя сокращать свой же домен — защита от рекурсии)
4. `LinksController` (роуты): `POST /api/links`
5. Регистрация роутов как Fastify-плагина
6. Глобальный error handler: Zod-ошибки → 400, Prisma `P2002` → 409
7. Проверь через curl/Postman

**Почему так:**
- *Обработка коллизий:* случайная генерация — не гарантия уникальности. На малых длинах (5-6 символов) коллизии будут. Покажи, что думаешь про это.
- *Альтернативный подход для размышления:* `bigserial` в БД + кодирование ID в base62. Гарантия уникальности, но "выдаёт" количество ссылок. Типичный tradeoff-вопрос на собесе.

**Что почитать:**
- [Fastify Validation and Serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/)
- [fastify-type-provider-zod](https://github.com/turkerdev/fastify-type-provider-zod)
- [Nanoid Collision Calculator](https://zelark.github.io/nano-id-cc/) — поиграйся
- Поищи "URL shortener system design" (Gaurav Sen, ByteByteGo) на YouTube

**Подводные камни:**
- Не возвращай `userId` и другие чувствительные поля. Отдельная Zod-схема `LinkResponse`, явный маппинг. Привыкай к DTO.
- `z.string().url()` пропустит `javascript:alert(1)`. Нужен whitelist протоколов (`http`, `https`).

**Чек-поинт:** `POST /api/links { originalUrl: "https://google.com" }` возвращает `{ shortCode: "aB3xK9p" }`. Дубль alias → 409. Невалидный URL → 400.

---

## День 5 (пт): Редирект, базовый учёт кликов, error handling

**Задачи:**
1. Роут `GET /:shortCode`:
   - Найти ссылку
   - Не нашли → 404 с HTML-страницей (не JSON — это редирект)
   - Нашли → создать запись в `Click` (синхронно, пока без очереди)
   - 302 redirect на `originalUrl`
2. Учесть query string: `/:shortCode?utm_source=...` — пробросить в редирект
3. Endpoint `GET /api/links/:id/stats` — пока count кликов
4. Graceful shutdown (`SIGTERM`/`SIGINT` → `app.close()` → отключение Prisma)
5. Pino: структурированные логи (info/warn/error)
6. Полноценный README с инструкцией запуска

**Почему так:**
- *302, а не 301:* 301 кэшируется навсегда. Поменяешь `originalUrl` — старый кэш ломает пользователей. 302 — временный, не кэшируется агрессивно. Решение всех крупных шортенеров.
- *Graceful shutdown:* в Docker/k8s контейнер получает SIGTERM перед убийством. Если не закрываешь соединения с БД — зомби-транзакции, забитый пул. Сеньорская тема для собесов.

**Что почитать:**
- [HTTP Redirects (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections) — 301 vs 302 vs 307/308
- [Graceful Shutdown in Node.js](https://blog.heroku.com/best-practices-nodejs-errors)
- [Pino docs](https://github.com/pinojs/pino) — основы

**Подводные камни:**
- Синхронный `Click.create()` — узкое место. Сознательный долг до Фазы 2. Запиши в README раздел "Known limitations".
- В production-логах НЕ пиши полные URL пользователей на уровне info — это потенциальная утечка PII (приватные ссылки). Только debug.

**Чек-поинт:** создал ссылку → перешёл по короткой → редирект работает → счётчик растёт.

---

## День 6 (сб): Next.js фронт — форма и список

**Задачи:**
1. `apps/web`: Next.js 15 с App Router (`pnpm create next-app`)
2. Tailwind CSS + shadcn/ui (или что комфортно)
3. Главная страница: форма создания ссылки
4. **Использовать `packages/shared`** — тот же Zod-схему! Момент истины монорепо.
5. React Hook Form + Zod resolver — type-safe форма
6. Server Actions или клиентский fetch — на твой выбор (рекомендую Server Actions — заодно потрогаешь)
7. Страница `/links` — список ссылок (пока без auth, фильтруем всё)
8. Минимальные UI-стили — это не frontend showcase

**Почему так:**
- *Server Actions:* как senior frontend ты знаешь fetch/SWR/React Query. Server Actions — новая парадигма, на собесах могут спросить мнение/опыт.
- *Тот же Zod на бэке и фронте:* единственный источник правды, типобезопасность end-to-end.

**Что почитать:**
- [Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)
- [shadcn/ui](https://ui.shadcn.com/docs)

**Чек-поинт:** форма работает, на `/links` виден список со счётчиками.

---

## День 7 (вс): Тесты + рефлексия + полировка

**Задачи:**
1. Vitest в `apps/api`
2. Unit-тесты `LinksService`:
   - Создание — happy path
   - Обработка коллизии (мок repository: первый раз "существует", второй — "нет")
   - Валидация невалидного URL
3. Integration-тест через `app.inject()`:
   - `POST /api/links` → проверь статус и форму ответа
   - Тестовая БД или транзакции с rollback
4. `pnpm test` в корне через Turborepo
5. **Первый ADR**: `docs/adr/0001-monorepo.md` — почему монорепо, альтернативы, tradeoffs
6. Запиши в README: что освоил за неделю, сложности, планы на Фазу 2
7. Зачистить TODO, причесать код, осмысленная история коммитов

**Почему так:**
- *ADR:* стандарт индустрии. На собесе "расскажи про архитектурное решение" — достаёшь ADR из README. Беспроигрышно.

**Что почитать:**
- [Vitest Getting Started](https://vitest.dev/guide/)
- [adr.github.io](https://adr.github.io/) — шаблоны (Майкл Найгард)

**Чек-поинт фазы:** `pnpm test` зелёный, README понятный, ADR на месте, всё на GitHub. Друг должен разобраться, как запустить.

---

# Фаза 2: Auth, кеширование, аналитика (Неделя 2)

**Цель:** превратить MVP в подобие продукта.

## День 8 (пн): Регистрация и логин с JWT

**Задачи:**
1. Расширить `User` в Prisma: `passwordHash`, `name`
2. Эндпоинты `POST /api/auth/register`, `POST /api/auth/login`
3. bcrypt для хэширования паролей (cost factor 12)
4. JWT с двумя токенами:
   - **Access token** — короткий (15 минут), в Authorization header
   - **Refresh token** — длинный (7-30 дней), в **httpOnly cookie** (защита от XSS)
5. `RefreshToken` модель в БД для возможности отзыва (revoke)
6. Endpoint `POST /api/auth/refresh` — обмен refresh на новый access
7. Endpoint `POST /api/auth/logout` — инвалидация refresh
8. Auth middleware (Fastify hook) — проверка JWT, прокидывание `request.user`

**Почему так:**
- *Два токена:* access короткий — если утёк, ущерб ограничен. Refresh httpOnly — JavaScript к нему не имеет доступа, защита от XSS.
- *Refresh в БД:* возможность отозвать сессию. Чисто stateless JWT не позволяет logout без token blacklist.
- *bcrypt cost 12:* индустриальный стандарт. Меньше — небезопасно, больше — медленно.

**Что почитать:**
- [JWT Best Practices (RFC 8725)](https://datatracker.ietf.org/doc/html/rfc8725) — обзорно
- ["The Copenhagen Book — Auth"](https://thecopenhagenbook.com/) — отличный современный гайд
- ["Stop using JWT for sessions"](http://cryto.net/~joepie91/blog/2016/06/13/stop-using-jwt-for-sessions/) — критический взгляд для баланса

**Подводные камни:**
- Никогда не клади чувствительные данные в JWT payload — он base64, не зашифрован.
- Не путай auth (кто ты) и authz (что тебе можно). Сейчас делаешь только auth.

**Чек-поинт:** регистрация → логин → получаешь токены → защищённый endpoint проверяет JWT.

---

## День 9 (вт): OAuth через Google

**Задачи:**
1. Зарегистрировать OAuth-приложение в Google Cloud Console
2. Установить `@fastify/oauth2` (или попробуй современный lucia-auth для эксперимента)
3. Эндпоинты:
   - `GET /api/auth/google` — редирект на Google
   - `GET /api/auth/google/callback` — обработка ответа
4. Найти пользователя по email или создать нового
5. Привязать к существующему JWT-flow (выдать те же access+refresh)
6. На фронте — кнопка "Login with Google"

**Почему так:**
- *OAuth 2.0:* must-have для современных продуктов. Понимание flow (authorization code, implicit, PKCE) — частый вопрос на собесах.
- *Связывание аккаунтов:* реальная проблема — что если пользователь зарегистрировался по email, а потом логинится через Google с тем же email? Подумай над политикой.

**Что почитать:**
- [OAuth 2.0 Simplified](https://www.oauth.com/) — Aaron Parecki, лучший учебник
- [Google OAuth Docs](https://developers.google.com/identity/protocols/oauth2)
- [Lucia Auth](https://lucia-auth.com/) — посмотри, как современный подход выглядит

**Чек-поинт:** "Login with Google" работает, создаёт пользователя если нет, логинит если есть.

---

## День 10 (ср): Redis-кеш горячих ссылок

**Задачи:**
1. Установить `ioredis`, подключение через config (Redis URL из env)
2. Сервис-обёртка `CacheService` (get/set/del/getOrSet)
3. Cache-aside паттерн в `LinksService.findByShortCode`:
   - Сначала Redis
   - Cache miss → БД → положить в Redis с TTL (например, 1 час)
4. **Invalidation:** при обновлении/удалении ссылки — `cache.del(shortCode)`
5. Метрики: счётчик `cache_hits` и `cache_misses` (пока в Pino-логах, в Фазе 3 — в Prometheus)
6. Подумать: что класть — целиком объект Link или только originalUrl? Tradeoffs?

**Почему так:**
- *Cache-aside:* самый распространённый паттерн, понятный, легко рассуждать. Альтернативы (write-through, write-behind) — следующий уровень.
- *Cache invalidation = одна из двух сложных задач CS.* Реальная боль — что делать, когда сервис обновил БД, но кэш не успел обновиться. Подумай над этим.

**Что почитать:**
- [Redis Cache Strategies](https://redis.io/learn/howtos/solutions/caching-architecture/cache-aside) — официальный гайд
- ["There are only two hard things in CS"](https://martinfowler.com/bliki/TwoHardThings.html) — Фаулер
- [ioredis docs](https://github.com/redis/ioredis)

**Подводные камни:**
- TTL — баланс между свежестью и нагрузкой на БД. Начни с 1 часа.
- Не клади в Redis то, что часто меняется — толку мало, инвалидация замучает.

**Чек-поинт:** редирект работает через кэш, логи показывают hit/miss, инвалидация при апдейте работает.

---

## День 11 (чт): Rate limiting

**Задачи:**
1. Установить `@fastify/rate-limit` (или реализуй сам через Redis для опыта)
2. Если делаешь сам — алгоритм **sliding window** через Redis sorted sets
3. Разные лимиты:
   - Анонимные: 10 ссылок в час по IP
   - Авторизованные: 100 ссылок в час по userId
   - Редирект `GET /:shortCode` — отдельно, мягче (он же должен быть быстрый)
4. Ответ при превышении: 429 + заголовок `Retry-After`
5. На фронте — обработка 429 с понятным сообщением пользователю

**Почему так:**
- *Sliding window:* точнее token bucket для большинства случаев, не имеет проблемы "пачки на границе окна".
- *Через Redis, а не in-memory:* при горизонтальном масштабировании in-memory не работает. Знание этого нюанса = плюс на собесе.

**Что почитать:**
- [Cloudflare: How we built rate limiting](https://blog.cloudflare.com/counting-things-a-lot-of-different-things/) — отличная статья
- [Системный дизайн rate limiter](https://systemdesign.one/rate-limiting-system-design/)
- [Sliding window with Redis](https://redis.com/glossary/rate-limiting/)

**Подводные камни:**
- IP-based лимиты обходятся прокси/VPN — это норм для пет-проекта, но осознавай.
- Помни про X-Forwarded-For заголовок, если за прокси.

**Чек-поинт:** превысил лимит → 429, после паузы → снова можно.

---

## День 12 (пт): BullMQ — асинхронная обработка кликов

**Задачи:**
1. Установить `bullmq`
2. Очередь `click-events`, producer в роуте редиректа
3. Worker (отдельный процесс): читает события, парсит User-Agent (`ua-parser-js`), определяет страну по IP (MaxMind GeoLite2 — бесплатная база)
4. Расширить `Click` модель: `userAgent`, `device`, `os`, `country`, `referer`
5. Worker запускается командой `pnpm worker` (отдельный entrypoint)
6. Подумать: что если worker упал и не успел обработать события? **Persistence** через Redis уже встроен, но изучи `attempts` и `backoff` в BullMQ.
7. UI BullMQ (опционально): `bull-board` для дебага очередей

**Почему так:**
- *Зачем очередь:* редирект должен быть мгновенным, а парсинг UA + geoip + запись в БД — это 50-200мс. Очередь decouple-ит это.
- *Async-обработка:* фундаментальный паттерн distributed systems. На собесах с тебя будут это спрашивать в "design a notification system", "design a payment processor" и т.д.

**Что почитать:**
- [BullMQ Docs](https://docs.bullmq.io/) — особенно "Queues" и "Workers"
- ["Patterns of Distributed Systems" — Async Request-Reply](https://martinfowler.com/articles/patterns-of-distributed-systems/)
- [MaxMind GeoLite2 setup](https://dev.maxmind.com/geoip/geolite2-free-geolocation-data)

**Подводные камни:**
- Worker — отдельный процесс. В Docker Compose добавь новый сервис.
- Не блокируй event loop в worker — если делаешь тяжёлое (CPU), выноси в отдельный пул.

**Чек-поинт:** редирект остался быстрым, в БД появляются обогащённые Click-записи с geo/UA.

---

## День 13 (сб): Аналитика на фронте + полнотекстовый поиск

**Задачи:**
1. Endpoints для аналитики:
   - `GET /api/links/:id/analytics` — клики по дням за период
   - `GET /api/links/:id/analytics/countries` — топ стран
   - `GET /api/links/:id/analytics/devices` — распределение по девайсам
2. Дашборд на фронте:
   - График кликов по дням (Recharts или Tremor)
   - Топ-10 стран (таблица или карта через `react-simple-maps`)
   - Pie chart по девайсам
3. Полнотекстовый поиск по своим ссылкам:
   - Postgres `tsvector` + `tsquery`
   - GIN-индекс на `to_tsvector('english', originalUrl)`
   - Endpoint `GET /api/links?search=...`
   - На фронте — поле поиска с дебаунсом

**Почему так:**
- *Postgres FTS:* мощный, бесплатный, не требует отдельного сервиса (как Elasticsearch/Meilisearch). На небольших объёмах хватает за глаза.
- *GIN-индекс:* для полнотекстового поиска. Без него запросы будут адски медленные.
- *Дашборд:* визуальный результат недели — будет что показать на собесе.

**Что почитать:**
- [PostgreSQL Full Text Search](https://www.postgresql.org/docs/current/textsearch.html) — глава 12, обзорно
- [Tremor](https://www.tremor.so/) — react-библиотека для дашбордов
- ["Database Indexes Explained"](https://use-the-index-luke.com/) — лучший ресурс по индексам в целом

**Чек-поинт:** дашборд показывает реальные данные, поиск работает.

---

## День 14 (вс): Тесты для нового функционала + ADR

**Задачи:**
1. Тесты auth-flow:
   - Регистрация → логин → защищённый endpoint
   - Refresh token rotation
   - Невалидный/expired токен → 401
2. Тесты cache:
   - Cache miss → hit
   - Инвалидация при апдейте
3. Тест rate limit (моки времени через Vitest fake timers)
4. ADR 0002: "Почему JWT, а не сессии"
5. ADR 0003: "Cache-aside vs write-through"
6. Обновить README: новые фичи, скриншоты дашборда

**Чек-поинт фазы:** auth работает, кэш работает, rate limit работает, очередь обрабатывает события, дашборд показывает аналитику, тесты зелёные.

---

# Фаза 3: Quality & Observability (Неделя 3)

**Цель:** проект должен выглядеть как production. Самая ценная неделя для собеседований.

## День 15 (пн): OpenAPI/Swagger + типизация API

**Задачи:**
1. Установить `@fastify/swagger` и `@fastify/swagger-ui`
2. Описать схемы всех эндпоинтов (Fastify автоматически генерит из Zod/JSON Schema)
3. Доступ к Swagger UI на `/docs` (только в dev!)
4. Генерация TypeScript-клиента из OpenAPI спеки для фронта (опционально, но круто): `openapi-typescript`
5. Documenation comments для каждого эндпоинта

**Почему так:**
- *OpenAPI:* индустриальный стандарт. Альтернативы — GraphQL, tRPC. Можно поговорить на собесе про выбор.
- *Type-safe client:* убирает целый класс багов "поменяли API, забыли поправить фронт".

**Что почитать:**
- [Fastify Swagger](https://github.com/fastify/fastify-swagger)
- [OpenAPI Specification](https://swagger.io/specification/)

**Чек-поинт:** `/docs` показывает интерактивную доку, можно тестить эндпоинты прямо там.

---

## День 16 (вт): Structured logging + correlation IDs

**Задачи:**
1. Полная настройка Pino:
   - JSON в production, pretty в dev
   - Уровни: trace/debug/info/warn/error/fatal
   - Серилизаторы для req/res/err
2. Correlation ID middleware:
   - Прочитать `X-Request-Id` из заголовков или сгенерировать UUID
   - Добавить в child logger
   - Прокинуть через AsyncLocalStorage во все слои (сервисы, repos)
3. Логировать каждый запрос: метод, путь, статус, latency, requestId
4. Worker тоже использует correlation ID (пробрасываешь через job data)
5. Sanitize sensitive fields (passwords, tokens) — Pino redact

**Почему так:**
- *Structured logs:* в production логи парсятся машинами (Datadog, Loki, ELK). Plain text — нечитаем для них.
- *Correlation ID:* единственный способ проследить запрос через все микросервисы/очереди. Маст-хэв.
- *AsyncLocalStorage:* современный node-способ передавать контекст без явного протаскивания через параметры.

**Что почитать:**
- [Pino best practices](https://github.com/pinojs/pino/blob/master/docs/help.md)
- [Node AsyncLocalStorage](https://nodejs.org/api/async_context.html)
- ["The Twelve-Factor App" Logs](https://12factor.net/logs)

**Чек-поинт:** грепнул логи по requestId — видишь полный путь от HTTP до worker.

---

## День 17 (ср): Prometheus метрики

**Задачи:**
1. Установить `prom-client`
2. Метрики:
   - `http_request_duration_seconds` (histogram, по route+method+status)
   - `http_requests_total` (counter)
   - `cache_hits_total`, `cache_misses_total`
   - `queue_depth` (gauge, по очереди)
   - `db_query_duration_seconds`
3. Endpoint `/metrics` — формат Prometheus
4. Default Node.js metrics (eventLoop lag, memory) — включить
5. Worker — отдельный `/metrics` на другом порту

**Почему так:**
- *RED-метрики (Rate, Errors, Duration):* минимальный набор observability для любого сервиса.
- *Histogram, не average:* для latency average врёт. Нужны percentiles (p50, p95, p99).

**Что почитать:**
- [Prometheus Naming Conventions](https://prometheus.io/docs/practices/naming/)
- ["Monitoring distributed systems"](https://sre.google/sre-book/monitoring-distributed-systems/) — Google SRE book, глава 6
- [RED method](https://www.weave.works/blog/the-red-method-key-metrics-for-microservices-architecture/)

**Чек-поинт:** `/metrics` отдаёт правильный формат, метрики обновляются.

---

## День 18 (чт): Grafana дашборд + Sentry

**Задачи:**
1. В `docker-compose.yml` добавить Prometheus и Grafana
2. Конфиг Prometheus: scrape API и Worker
3. Provisioning Grafana — дашборд в виде JSON в репо (важно: чтобы воспроизводился)
4. Дашборд:
   - HTTP requests rate
   - Latency percentiles (p50/p95/p99)
   - Error rate
   - Cache hit rate
   - Queue depth
   - Node.js memory + eventLoop lag
5. Sentry интеграция:
   - `@sentry/node` в API и worker
   - `@sentry/nextjs` во фронте
   - Source maps upload в CI (отметим в Фазе 4)
6. Sentry releases tagging

**Почему так:**
- *Grafana provisioning:* "у меня дашборд на компе" — не работает в команде. JSON в репо — воспроизводимо.
- *Sentry vs логи:* разные инструменты. Логи — для исследования. Sentry — для алертов и группировки ошибок.

**Что почитать:**
- [Grafana Provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- [Sentry Node.js](https://docs.sentry.io/platforms/node/)

**Чек-поинт:** Grafana на `localhost:3030` показывает живые метрики, Sentry ловит тестовую ошибку.

---

## День 19 (пт): Health checks + graceful shutdown v2

**Задачи:**
1. `GET /health` — liveness (приложение живо)
2. `GET /ready` — readiness (готово принимать запросы — БД доступна, Redis доступен)
3. Различай "не готов сейчас" (503) и "сломан" (500)
4. Graceful shutdown v2:
   - SIGTERM → readiness probe начинает возвращать 503 (Load Balancer перестаёт слать)
   - Wait period (5 секунд) — пусть inflight запросы завершатся
   - `app.close()` — Fastify ждёт inflight
   - Закрытие Prisma, Redis, BullMQ connections
   - Timeout escape (force exit через 30 секунд если что-то завесло)
5. Worker тоже graceful — дочитать текущий job, не брать новые

**Почему так:**
- *Liveness vs readiness:* Kubernetes/Docker используют разные probes. Перепутать = боль в проде (k8s рестартанёт под, который просто не готов).
- *Pre-stop delay:* Load Balancer не моментально замечает, что под выводится. Без задержки потеряешь запросы.

**Что почитать:**
- [Kubernetes Probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
- ["Graceful shutdown in Kubernetes is not always trivial"](https://learnk8s.io/graceful-shutdown)

**Чек-поинт:** `docker compose down` ничего не теряет, логи показывают чистое завершение.

---

## День 20 (сб): Integration-тесты через testcontainers

**Задачи:**
1. Установить `@testcontainers/postgresql` и `@testcontainers/redis`
2. Глобальный setup для тестов: поднимает реальный Postgres + Redis в Docker контейнерах
3. Applies миграции на тестовую БД
4. Чистка между тестами: `TRUNCATE` всех таблиц или транзакции с rollback
5. Переписать минимум 5 интеграционных тестов с реальными зависимостями
6. CI должен запускать всё это (увидим в Фазе 4)

**Почему так:**
- *Testcontainers:* убирают вечный спор "моки vs реальная БД". Тесты с реальной БД ловят больше багов, ценнее.
- *На собесе слово "testcontainers" — markup твоего уровня.* Большинство фронтендеров и middle-бэков этого не знают.

**Что почитать:**
- [Testcontainers Node.js](https://node.testcontainers.org/)
- ["Test Containers - the future of testing"](https://www.testcontainers.org/) — общая идея

**Чек-поинт:** `pnpm test:integration` поднимает контейнеры, тесты бегут, контейнеры убиваются.

---

## День 21 (вс): E2E тесты + полировка

**Задачи:**
1. Playwright в `apps/web/e2e/`
2. Сценарии:
   - Регистрация → создание ссылки → переход → видишь свой клик
   - Login with Google (через тестовый аккаунт)
   - Rate limit срабатывает после 10 запросов
3. Playwright тесты в CI — поднимают весь стек через docker-compose
4. Coverage badge в README (через codecov или вручную)
5. ADR 0004: "Observability stack"
6. Обновить README — теперь это серьёзный проект

**Что почитать:**
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)

**Чек-поинт фазы:** Swagger ✓, structured logs ✓, Prometheus+Grafana ✓, Sentry ✓, health checks ✓, integration tests ✓, e2e tests ✓.

---

# Фаза 4: CI/CD & Infrastructure (Неделя 4)

**Цель:** один `git push` → автоматический деплой в продакшен.

## День 22 (пн): Multi-stage Dockerfile

**Задачи:**
1. Dockerfile для API:
   - Stage 1 (builder): полные deps, копируем код, билдим
   - Stage 2 (runtime): только production deps, скопированный билд, non-root user
   - Использовать `node:22-alpine` (маленький)
   - HEALTHCHECK на `/health`
2. Dockerfile для Worker (часто можно тот же)
3. Dockerfile для Web (Next.js standalone output)
4. `.dockerignore` (важно!)
5. `docker compose build` локально — всё работает
6. Замерь размер образов: должны быть < 200MB

**Почему так:**
- *Multi-stage:* runtime образ не должен содержать build tools. Меньше surface attack, меньше размер.
- *Non-root user:* security best practice. Если в контейнер пролезли — без рута меньше вреда.

**Что почитать:**
- [Docker Best Practices for Node.js](https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md)
- [10 Docker antipatterns](https://codefresh.io/blog/docker-anti-patterns/)

**Чек-поинт:** `docker build` ≤ 200MB, образ запускается, healthcheck зелёный.

---

## День 23 (вт): GitHub Actions — CI

**Задачи:**
1. `.github/workflows/ci.yml`:
   - Trigger: pull_request на main
   - Jobs:
     - `lint`: ESLint, Prettier check, TypeScript check
     - `test-unit`: Vitest
     - `test-integration`: с testcontainers (postgres/redis сервисами)
     - `build`: pnpm build всех приложений
   - Matrix по Node.js версиям (20, 22)
2. pnpm cache, Turborepo remote cache (опционально, через Vercel)
3. Codecov upload coverage
4. Branch protection на main: PR обязателен, CI должен пройти

**Почему так:**
- *Matrix testing:* проверяешь поддержку нескольких версий — это сразу заметно профессионально.
- *Branch protection:* привычка дисциплины. Не push --force в main.

**Что почитать:**
- [GitHub Actions Docs](https://docs.github.com/en/actions)
- [Turborepo Remote Caching](https://turbo.build/repo/docs/core-concepts/remote-caching)

**Чек-поинт:** создал PR — все checks бегут, зелёные.

---

## День 24 (ср): GitHub Actions — CD

**Задачи:**
1. `.github/workflows/deploy.yml`:
   - Trigger: push в main
   - Build Docker images
   - Push в GitHub Container Registry (GHCR)
   - Tag: `latest` и `sha-<commit>`
   - Deploy шаг (пока заглушка)
2. Secrets management:
   - GitHub Secrets для prod-credentials
   - Никогда не коммить .env
   - `.env.example` для документации необходимых переменных

**Почему так:**
- *Tagged images:* `sha-<commit>` позволяет откатиться на любую версию. Только `latest` — антипаттерн.
- *GHCR:* бесплатно, интеграция нативная с GitHub.

**Что почитать:**
- [GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)
- [12-factor: Build, release, run](https://12factor.net/build-release-run)

**Чек-поинт:** push в main → образ появился в GHCR.

---

## День 25 (чт): Деплой на Fly.io

**Задачи:**
1. Установить `flyctl`, аутентифицироваться
2. `fly launch` для API, Worker, Web (3 приложения)
3. `fly postgres create` — managed PostgreSQL
4. `fly redis create` (Upstash) — managed Redis
5. `fly.toml` для каждого приложения (правила деплоя, health checks, scaling)
6. Setting secrets: `fly secrets set DATABASE_URL=...`
7. Первый ручной деплой: `fly deploy`
8. Проверить production URL — всё работает

**Почему Fly.io:** бесплатный tier, поддерживает Docker, отлично работает с Postgres+Redis, понятный CLI. Альтернативы — Railway, Render.

**Что почитать:**
- [Fly.io Getting Started](https://fly.io/docs/getting-started/)
- [Fly Postgres](https://fly.io/docs/postgres/)

**Чек-поинт:** Sigil доступен на публичном URL.

---

## День 26 (пт): Автоматический деплой через GitHub Actions

**Задачи:**
1. Установить `flyctl-action` в workflow
2. После push в main: build images → push GHCR → `fly deploy`
3. Migrations runner — `fly ssh console -C "npx prisma migrate deploy"` шагом до деплоя
4. Source maps upload в Sentry на этапе CI
5. Slack/Discord уведомление о деплое (опционально)
6. Rollback стратегия: `fly releases` + `fly deploy --image <previous-sha>`

**Почему так:**
- *Миграции до деплоя:* если миграция упала, не катим новый код. Иначе новый код встретит старую схему = боль.
- *Source maps в Sentry:* без них стек-трейсы из бандлера нечитаемы.

**Что почитать:**
- [Sentry Source Maps](https://docs.sentry.io/platforms/javascript/sourcemaps/)
- [Fly GitHub Actions](https://fly.io/docs/launch/continuous-deployment-with-github-actions/)

**Чек-поинт:** push в main → автоматический деплой → сайт обновился.

---

## День 27 (сб): Staging environment + blue-green basics

**Задачи:**
1. Отдельное Fly-приложение `sigil-staging`
2. Deploy туда из ветки `develop`
3. Staging БД (отдельная, можно ту же managed-instance с другой схемой)
4. Окружения в Sentry: `production`, `staging`, `development`
5. Fly machines: понять, как настроены rolling deploys (default) — почитать про blue-green
6. Bonus: настрой preview environments для каждого PR (если время)

**Почему так:**
- *Staging:* возможность проверить деплой перед prod. Stop the line if staging broken.
- *Blue-green:* zero-downtime деплой. Концептуально важно знать для собесов.

**Что почитать:**
- [Martin Fowler — Blue-Green Deployment](https://martinfowler.com/bliki/BlueGreenDeployment.html)
- [Fly Machine deployments](https://fly.io/docs/launch/deploy/)

**Чек-поинт:** push в `develop` → staging, push в `main` → production.

---

## День 28 (вс): IaC (Terraform) + рефлексия

**Задачи:**
1. Установить Terraform
2. `infra/main.tf`:
   - Fly apps (через fly provider)
   - Fly secrets
   - DNS-записи (если есть свой домен)
3. `terraform plan` → `terraform apply`
4. State backend (Terraform Cloud бесплатно, или S3)
5. ADR 0005: "CI/CD стратегия"
6. ADR 0006: "Окружения и blue-green"
7. README — деплой-инструкция для нового разработчика

**Почему Terraform:** infrastructure as code, воспроизводимо, ревьюится через PR. Стандарт индустрии.

**Что почитать:**
- [Terraform Getting Started](https://developer.hashicorp.com/terraform/tutorials)
- [Terraform Fly Provider](https://registry.terraform.io/providers/fly-apps/fly/latest/docs)

**Чек-поинт фазы:** новый разработчик может развернуть весь Sigil с нуля по README за 30 минут.

---

# Фаза 5: Scale & системный дизайн (Неделя 5)

**Цель:** сделать то, что отличает middle от senior — думать про масштаб.

## День 29 (пн): ClickHouse для аналитики

**Задачи:**
1. Добавить ClickHouse в docker-compose
2. Таблица `clicks` в ClickHouse — partitioned by month, ordered by `(linkId, createdAt)`
3. Worker — записывать в ClickHouse параллельно с Postgres (или вообще только в ClickHouse, а Postgres — для счётчика?)
4. Переписать analytics endpoints на запросы к ClickHouse
5. Сравни: запрос `count + group by day` на 1M записей в Postgres vs ClickHouse — будь готов офигеть

**Почему так:**
- *ClickHouse:* колоночная OLAP-СУБД. На time-series данных и агрегациях быстрее Postgres в 100-1000 раз.
- *Postgres + ClickHouse:* классический паттерн "OLTP + OLAP". Postgres для транзакций, ClickHouse для аналитики.

**Что почитать:**
- [ClickHouse Quickstart](https://clickhouse.com/docs/en/quick-start)
- ["Why ClickHouse is so fast"](https://clickhouse.com/docs/en/concepts/why-clickhouse-is-so-fast)

**Чек-поинт:** аналитический эндпоинт на 1M кликов отрабатывает <100ms.

---

## День 30 (вт): Load testing

**Задачи:**
1. Установить k6
2. Сценарии:
   - "Создание ссылок": 100 RPS, 5 минут
   - "Редирект популярной ссылки": 1000 RPS — выявит cache performance
   - "Mixed workload": 70% редиректов, 20% создание, 10% аналитика
3. Запуск против локальной среды → staging → (опционально) production (только с разрешения себя)
4. Анализ результатов: где узкие места? Что говорит Grafana?
5. Найди и оптимизируй хотя бы 2 bottleneck'а

**Почему так:**
- *Load testing навыки:* очень редкие у фронтендеров, ценные. "Я проводил нагрузочное тестирование своего проекта" — wow-эффект.
- *Реальные цифры в портфолио:* "X RPS на одной машине, p99=Y" — конкретика, которая запоминается.

**Что почитать:**
- [k6 Documentation](https://k6.io/docs/)
- ["Performance Testing Patterns"](https://k6.io/docs/test-types/introduction/) — типы тестов (smoke, load, stress, spike)

**Чек-поинт:** есть отчёт с цифрами в README. Видно "до" и "после" оптимизации.

---

## День 31 (ср): Оптимизация БД — индексы, EXPLAIN

**Задачи:**
1. Включить slow query log в Postgres (через `pg_stat_statements`)
2. Найти топ-10 самых медленных запросов
3. По каждому — `EXPLAIN ANALYZE`, понять план запроса
4. Добавить недостающие индексы (composite, partial, BRIN — изучи варианты)
5. Connection pooling: настрой `pgbouncer` или используй Prisma's built-in pool
6. Замерь до/после через k6

**Почему так:**
- *EXPLAIN ANALYZE:* must-have навык. На собесах часто дают SQL и просят оптимизировать.
- *Connection pooling:* PostgreSQL — heavy connections. Без пула под нагрузкой кончатся коннекшены.

**Что почитать:**
- [Use The Index, Luke](https://use-the-index-luke.com/) — лучший ресурс по SQL-перформансу
- ["Postgres Performance Tuning"](https://wiki.postgresql.org/wiki/Performance_Optimization)
- [Understanding EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)

**Чек-поинт:** p99 latency запросов снизилась минимум в 2 раза.

---

## День 32 (чт): Read replicas + database scaling

**Задачи:**
1. Концептуально: настрой read replica в Fly Postgres (или хотя бы изучи как)
2. В Prisma — separate read/write client (`prisma` для writes, `prismaReadReplica` для reads)
3. Аналитические endpoints — на read replica
4. Подумай про **replication lag** — что если запросил сразу после записи?
5. (Опционально) Изучи partitioning, sharding концептуально

**Почему так:**
- *Read replicas:* первый шаг масштабирования БД. На собесах "как ты масштабируешь Postgres" — должен ответить.
- *Replication lag:* реальная проблема. Eventually consistent reads = надо думать про UX.

**Что почитать:**
- *DDIA* Kleppmann, глава 5 — целиком про репликацию
- [Fly Postgres replicas](https://fly.io/docs/postgres/high-availability-and-global-replication/)

**Чек-поинт:** ADR 0007 про database scaling strategy.

---

## День 33 (пт): API ключи + webhooks

**Задачи:**
1. Модель `ApiKey`: token (хэшированный!), userId, name, scopes, lastUsedAt, expiresAt
2. Endpoints для управления: создание (показывается один раз!), список (без токенов), revoke
3. Auth middleware принимает либо JWT, либо API key (header `Authorization: Bearer sgl_...`)
4. Rate limit для API keys — выше, чем для UI
5. Webhooks: пользователь регистрирует URL, мы шлём POST при событиях:
   - Ссылка достигла N кликов
   - Ссылка получила первый клик
   - Daily summary
6. Retry policy для webhooks (exponential backoff)
7. Подписи HMAC для верификации сервером пользователя (как Stripe делает)

**Почему так:**
- *API keys + JWT:* пользователи разные. UI юзеры — JWT, программный доступ — API keys. Stripe, GitHub, Twilio — все так делают.
- *Webhooks:* фундаментальный pattern. Если ты их понимаешь и можешь объяснить retry/signing/idempotency — это +1 уровень.

**Что почитать:**
- ["Webhook Best Practices"](https://stripe.com/docs/webhooks#best-practices) — Stripe
- ["Designing Webhooks"](https://www.svix.com/resources/guides/) — Svix

**Чек-поинт:** через `curl` с API ключом можно создать ссылку, при N кликах падает webhook на твой ngrok.

---

## День 34 (сб): Custom domain + защита от абуза

**Задачи:**
1. Поддержка custom domains: пользователь добавляет `links.example.com` → CNAME на твой домен → его ссылки работают на его домене
2. Хранение domain settings в БД, dispatch по `Host` header
3. Защита:
   - Подозрительные URL (фишинг) — интеграция с Google Safe Browsing API
   - Лимит на количество ссылок per user
   - Капча для анонимных создателей (hCaptcha)
4. Soft delete для ссылок (флаг `deletedAt`, не физическое удаление — на случай abuse claim)

**Почему так:**
- *Custom domains:* фича всех серьёзных шортенеров. Технически интересно — multi-tenancy через Host header.
- *Анти-абуз:* реальная боль шортенеров. Покажи, что думаешь про это.

**Что почитать:**
- [Google Safe Browsing API](https://developers.google.com/safe-browsing)
- ["Multi-tenancy approaches"](https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/saas-architecture-fundamentals.html)

**Чек-поинт:** ссылка работает на `links.example.com/abc`, попытка сократить фишинг → заблокирована.

---

## День 35 (вс): Финальная полировка + portfolio prep

**Задачи:**
1. **README уровня production:**
   - Hero-секция с описанием и скриншотом
   - Tech stack badges
   - Архитектурная диаграмма (можешь сделать в Excalidraw или Mermaid)
   - Local setup за 5 команд
   - Deployment guide
   - Метрики из load tests
2. **Видео-демо** (5-10 минут):
   - Краткое описание проекта
   - Tour по фичам
   - Tour по архитектуре (показать диаграмму и логи в Grafana)
3. **Готовый "пост" для LinkedIn/Twitter** — анонс проекта
4. **Подготовь "elevator pitch"** для собеседований — 2 минуты про проект:
   - Что это и зачем сделал
   - Главные технические челленджи
   - Какой опыт получил
5. ADR 0008: "Scale strategy"
6. Финальный коммит, тег `v1.0.0`, GitHub Release

**Чек-поинт всего проекта:**
- ✅ Работающий production сервис
- ✅ ~30-50 ADR/документов
- ✅ 70%+ coverage
- ✅ CI/CD pipeline
- ✅ Observability stack
- ✅ Load test report
- ✅ 5 фаз пройдено, ты — full stack

---

# Что после Sigil

К этому моменту ты на голову выше большинства middle full stack. Что дальше:

1. **Применять на собеседованиях** — Sigil будет твоей главной картой
2. **Открыть для пользователей** — выложи в open source, набери первых юзеров
3. **Следующий проект** — что-то контрастное (real-time коллаборация или Uptime monitor из изначального плана). С готовым опытом он пойдёт в 3 раза быстрее.
4. **Углубление:** возьми одну тему (распределённые системы / observability / database internals) и копай вглубь через книги

# Принципы на всё путешествие

1. **Не сравнивай себя с собой неделю назад** — сравнивай с собой месяц назад. Прогресс видно только в большом окне.
2. **Каждый день — один новый термин, который ты можешь объяснить.** К концу 35 дней — словарь сеньорского лексикона.
3. **Когда совсем тяжело — открой README, посмотри что сделано.** Это лучшая мотивация.
4. **Не оптимизируй раньше времени** (закон Кнута). Сначала работает → потом красиво → потом быстро.
5. **Документируй провалы тоже.** "Пытался настроить X, не получилось, вернулся к Y" — это тоже опыт.

Удачи, future full stack!
