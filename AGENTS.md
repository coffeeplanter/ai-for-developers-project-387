# AGENTS.md

«Запись на звонок» — учебный сервис бронирования времени по мотивам Cal.com. Владелец публикует типы встреч и свободные слоты, гость без регистрации записывается на звонок. Приложение перенесено из первого проекта «Календарь звонков» и работает целиком; этот репозиторий — продолжение, в котором вокруг приложения автоматизируется процесс разработки в GitHub.

## Исходный проект

Приложение перенесено из репозитория первого проекта: https://github.com/coffeeplanter/ai-for-developers-project-386

- Исходная спецификация: coffeeplanter/ai-for-developers-project-386#10
- Карта решений первого проекта: coffeeplanter/ai-for-developers-project-386#1
- Словарь (`GLOSSARY.md`) и решения (`docs/adr/`) перенесены в этот репозиторий; в ADR сохранены ссылки на тикеты-решения первого проекта.

## Структура

- `server/` — бекенд: Fastify + TypeScript, порт 3000
- `client/` — фронтенд: React + Vite + TypeScript, порт 5173, `/api` проксируется на сервер
- `e2e/` — браузерные сценарии Playwright: поднимают настоящий сервер и собранный клиент через webServer-ы из `playwright.config.ts`
- `mise.toml` — инструменты (node, gh, hk, pitchfork), задачи и daemons
- `hk.pkl` — git-хуки и набор проверок
- `.agents/skills/` — скиллы; состав зафиксирован в `skills-lock.json`, обновление через `npx skills update`
- `spec/` — API-контракт Design First: TypeSpec (`main.tsp`) + `tspconfig.yaml`; из него генерируются OpenAPI (`spec/tsp-output/`) и клиентский SDK (`client/src/api/`)

## Команды

Всё через mise; версии зафиксированы в `mise.toml`, `mise.lock` и `package-lock.json`.

- `mise install` — установить инструменты (node, gh, hk, pitchfork)
- `mise run deps` — установить npm-зависимости и браузер Chromium для Playwright
- `mise run dev` — поднять dev-серверы; остановка `mise daemons stop`
- `mise run check` — все проверки (формат, линт, типы, тесты, knip, браузерные сценарии)
- `mise run e2e` — точечный прогон браузерных сценариев (Playwright)
- `mise run format` — автоформатирование oxfmt
- `mise run spec` — перегенерировать OpenAPI и клиентский SDK из TypeSpec-контракта
- `hk install` — поставить git-хуки (pre-commit, pre-push)

## Проверки

`mise run check` последовательно: oxfmt --check → oxlint → tsc --noEmit (server, client и e2e-конфиг) → vitest (server и client) → knip → Playwright (браузерные сценарии: поднимает API-сервер и собранный клиент на тестовых портах 3999/4170, нужен локально установленный Chromium из `mise run deps`). CI (`.github/workflows/check.yml`) запускает ту же команду на каждый push, а перед ней повторяет генерацию контракта и требует отсутствия изменений. Хуки (`hk install`) гоняют быстрый набор на pre-commit и полный на pre-push.

## Генерируемые артефакты

- `spec/tsp-output/` — OpenAPI, генерируется из `spec/main.tsp` (`tsp compile spec/main.tsp`)
- `client/src/api/` — клиентский SDK, генерируется из OpenAPI (`openapi-ts`)

Оба пути коммитятся и не правятся руками — включая форматирование (они исключены из oxfmt/oxlint через `.prettierignore`/`.oxlintrc.json`). Правильный цикл изменений: правка `spec/main.tsp` → `mise run spec` → коммит контракта и артефактов вместе. Фронтенд обращается к API только через сгенерированный SDK. CI повторяет `mise run spec` и падает, если появились изменения, — так фиксируется дрейф между контрактом и артефактами.

## Agent skills

Скиллы лежат в `.agents/skills/`. В OpenCode они не появляются как команды со слэшем: вызывайте скилл просьбой по имени («Запусти скилл wayfinder») или ссылкой на файл `@.agents/skills/<имя>/SKILL.md`.

### Issue tracker

Задачи живут в GitHub Issues этого репозитория, работа через `gh` CLI. Подробности: `docs/agents/issue-tracker.md`.

### Triage labels

Метки по умолчанию: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Подробности: `docs/agents/triage-labels.md`.

### Domain docs

Single-context: словарь в `GLOSSARY.md` в корне, решения в `docs/adr/`. Подробности: `docs/agents/domain.md`.

## Правила

- Коммиты по Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`
- Заголовки PR тоже следуют Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`
- Коммит реализации ссылается на закрываемый тикет: `feat: add booking form (#15)` — GitHub превращает номер в ссылку
- Перед коммитом `mise run check` должен быть зелёным
- Не коммитить `node_modules/`, `dist/`, файлы окружения (см. `.gitignore`)
