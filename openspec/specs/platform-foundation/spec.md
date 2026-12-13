# Platform Foundation Specification

## Purpose

Описывает доступные диагностические интерфейсы, передачу HTTP-запросов между приложениями и действующие проверки сборки.

## Requirements

### Requirement: Диагностика API

Запущенный API SHALL предоставлять проверку процесса и ответ на диагностическое событие Socket.IO.

#### Scenario: Доступность HTTP

- **GIVEN** процесс API принимает запросы
- **WHEN** клиент вызывает `GET /health`
- **THEN** ответ содержит `{"status":"ok"}`.

#### Scenario: Проверка соединения

- **GIVEN** диагностический клиент подключён к Socket.IO
- **WHEN** он отправляет `ping` с данными
- **THEN** сервер отвечает событием `pong` с теми же данными.

### Requirement: Контракт web и API

Web MUST использовать клиент Orval из `@packages/api` с подключённым через `initApiTransport` транспортом Axios для операций авторизации и пространств. Прокси Next.js SHALL передавать запросы в NestJS.

#### Scenario: Запрос из браузера

- **GIVEN** клиент вызывает операцию `/auth` или `/workspaces` либо вложенный маршрут
- **WHEN** транспорт отправляет запрос с credentials через `/api`
- **THEN** middleware передаёт путь без префикса `/api` и исходные параметры запроса настроенному API.

#### Scenario: Защита приглашения в Sentry

- **GIVEN** включён сбор диагностики web
- **WHEN** браузер записывает URL приглашения или прокси регистрирует ошибку либо транзакцию для `preview` или `accept`
- **THEN** фрагмент приглашения скрыт в обрабатываемом URL, тело запроса исключено из события прокси.

### Requirement: Проверки основной ветки

GitHub Actions SHALL запускать проверки монорепозитория при push в `main` и для pull request в `main`.

#### Scenario: Проверки изменений

- **GIVEN** открыт PR с базовой веткой `main`
- **WHEN** запускается CI
- **THEN** выполняются `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` и отдельное задание `pnpm --filter api test:workspaces` с PostgreSQL 17.
