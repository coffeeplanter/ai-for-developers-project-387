# Календарь звонков (продолжение)

[![hexlet-check](https://github.com/coffeeplanter/ai-for-developers-project-387/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/coffeeplanter/ai-for-developers-project-387/actions)

Сервис записи на звонок по мотивам [Cal.com](https://cal.com/): владелец публикует доступное время, гость выбирает свободный слот и записывается на звонок без регистрации.

Это репозиторий проекта-продолжения: рабочее приложение перенесено из первого проекта «Календарь звонков», а вокруг него автоматизируется процесс разработки в GitHub.

- Работающее приложение: <https://calendar-calls-rbr3.onrender.com>
- Первый проект: https://github.com/coffeeplanter/ai-for-developers-project-386
- Исходная спецификация: coffeeplanter/ai-for-developers-project-386#10
- Карта решений первого проекта: coffeeplanter/ai-for-developers-project-386#1
- Словарь (`GLOSSARY.md`) и решения (`docs/adr/`) перенесены в этот репозиторий; ADR ссылаются на тикеты-решения первого проекта.

Учебный проект Хекслета: https://ru.hexlet.io/programs/ai-for-developers
Как это должно работать: https://files.hexlet.app/a/2ipc5m

## Стек

- Backend: Node.js + TypeScript + Fastify
- Frontend: React + Vite + TypeScript
- Тесты: Vitest (unit), Playwright (браузерные сценарии); линтер: Oxlint; форматтер: oxfmt; поиск мёртвого кода: Knip
- Окружение: mise (инструменты, задачи, daemons), hk (git-хуки), GitHub Actions (CI и агент OpenCode)
- API-контракт Design First: TypeSpec → OpenAPI → сгенерированный SDK (`mise run spec`)
- Продакшен: единый процесс на Fastify (API + собранный фронтенд с SPA-фоллбэком), Docker-образ (multi-stage)

## Установка

Требуется [mise](https://mise.jdx.dev/).

```bash
git clone https://github.com/coffeeplanter/ai-for-developers-project-387.git
cd ai-for-developers-project-387
mise install      # инструменты: node, hk, pitchfork
mise run deps     # npm-зависимости и браузер Chromium для Playwright
mise run format   # нормализовать форматирование (после первого клона)
hk install        # git-хуки: pre-commit, pre-push
```

## Использование

```bash
mise run dev    # сервер http://localhost:3000, клиент http://localhost:5173
mise run check   # формат, линт, типы, тесты, knip, браузерные сценарии (Playwright)
mise run e2e     # точечный прогон браузерных сценариев
```

## Продакшен и Docker

```bash
docker build -t calendar-calls .
docker run --rm -p 8080:8080 -e PORT=8080 calendar-calls
```

Приложение стартует автоматически и слушает порт из переменной окружения `PORT` (по умолчанию 3000). Внутри контейнера один процесс: Fastify раздаёт API (`/api/*`) и собранный фронтенд из `client/dist`; клиентские маршруты (`/`, `/book`, `/admin`) обслуживаются SPA-фоллбэком на `index.html`, ответ API на несуществующие пути — JSON `{"message"}`.

## Деплой

Приложение опубликовано: <https://calendar-calls-rbr3.onrender.com> — веб-сервис [Render](https://render.com/), собираемый из Docker-образа репозитория и слушающий `PORT`.

Управление деплоем — через [MCP-сервер Render](https://render.com/docs/mcp-server). Проектный шаблон подключения — `opencode.json` в корне репозитория: remote-сервер `https://mcp.render.com/mcp`, авторизация OAuth в браузере при первом использовании. Секреты в репозитории не хранятся: при необходимости API-ключ передаётся переменной окружения `RENDER_API_KEY` и держится вне Git.

## Агент OpenCode в GitHub

Воркфлоу `.github/workflows/opencode.yml` вызывает агента [OpenCode](https://opencode.ai) из комментариев — работает на раннере GitHub Actions, как [документирует OpenCode](https://opencode.ai/docs/github/).

- **События**: `issue_comment` и `pull_request_review_comment` с `types: [created]` — агент отвечает в обсуждении issue или pull request и на комментарий к строке diff; редактирование уже существующего комментария новый прогон не запускает.
- **Команды вызова** (mentions): `/opencode` или `/oc` в комментарии. Пример: `/oc explain this issue`.
- **Кто может звать**: доверенные участники (`OWNER`/`MEMBER`/`COLLABORATOR`); комментарии ботов игнорируются, чтобы агент не отвечал на собственные сообщения, а недоверенные fork не получают доступ к секретам.
- **Модель**: `opencode/deepseek-v4.1-flash-free` — бесплатная версия модели, которую [Хекслет советует](https://help.hexlet.io/ai/opencode) для автоматических прогонов (без списаний с баланса, есть дневной лимит запросов). Ключ — в секрете `OPENCODE_API_KEY`: он нужен и для бесплатных моделей. Заголовки сессий генерирует тоже бесплатная модель — `small_model` в `opencode.json`.
- **Назначение**: разбор обращений и задач из issue (объяснить issue, оформить спецификацию скиллом `to-spec` и связанные тикеты скиллом `to-tickets`), правки кода по комментариям ревью. Скиллы из `.agents/skills/` и настройки трекера из `docs/agents/` лежат в репозитории, поэтому доступны и на свежем раннере.
- **Где смотреть результаты**: ответ приходит комментарием от приложения `opencode-agent`, прогоны и логи — на вкладке [Actions](https://github.com/coffeeplanter/ai-for-developers-project-387/actions/workflows/opencode.yml) (workflow `opencode`).

Авторизация — стандартный режим OpenCode: в репозиторий установлен [GitHub App opencode-agent](https://github.com/apps/opencode-agent), воркфлоу обменивает OIDC-токен на токен приложения (`id-token: write`) — этим токеном агент комментирует и работает с git. Права минимальны: `contents: read`, `id-token: write`, `issues: write` (через переменную `GH_TOKEN` скиллы публикуют спецификации и тикеты). Прогон ограничен `timeout-minutes: 30` и `concurrency` по номеру issue/PR — параллельные запуски в одном обсуждении выстраиваются в очередь (отмены нет: ответ агента — тоже комментарий, и с отменой успешный прогон помечался бы как отменённый). Выходить за пределы репозитория агенту запрещено: `"external_directory": "deny"` в `opencode.json` (на раннере некому подтвердить такое разрешение).

### Автотриаж новых обращений

Второй воркфлоу — `.github/workflows/opencode-triage.yml` — запускается событием `issues` (`types: [opened]`), инструкция агенту передаётся в `prompt` (у событий issues нет комментария с командой): агент запускает скилл `triage`, применяет метки из `docs/agents/triage-labels.md` и оставляет разбор с вопросами, если данных не хватает. Разбираются только обращения доверенных участников (`OWNER`/`MEMBER`/`COLLABORATOR`, не спам из внешней сети), не-ботов и без метки `ready-for-agent`: этой меткой скилл `to-tickets` помечает уже подготовленные тикеты — повторный разбор им не нужен, воркфлоу пропускает их. Тайм-аут задания — 15 минут, параллельные разборы одного обращения ограничены `concurrency` по номеру issue.

## Хранение данных

Типы встреч и бронирования хранятся in-memory в процессе сервера (ADR-0002). После перезапуска — локального контейнера или облачного сервиса — все данные сбрасываются к пустому состоянию. Бесплатный тариф Render засыпает после 15 минут без запросов, поэтому первый запрос после паузы отвечает дольше обычного.

## Ограничения

Реализованы витрина, типы встреч, календарь свободных слотов, бронирование с защитой от гонки и страница владельца. Данные не переживают перезапуск процесса (in-memory хранилище); синхронизация с внешними календарями и авторизация — вне скоупа проекта.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
