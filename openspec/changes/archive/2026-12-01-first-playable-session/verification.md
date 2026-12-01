# Verification

Дата: 1 декабря 2026 года. Изменение: `first-playable-session`.

## Environment

- Windows, Node.js 24.23.0, npm 11.21.3; зависимости закреплены в `package-lock.json`.
- Локальный Chromium for Testing 159 через Playwright; база — настоящая IndexedDB браузера, отдельные тестовые профили.
- Дополнительно unit/integration среда Vitest/jsdom/fake-indexeddb.

## Local results

| Проверка | Результат |
| --- | --- |
| Чистая установка `npm ci --offline` из загруженного npm-кеша | Успех |
| `npm run typecheck` | Успех |
| `npm run test:run` | 47 тестов, 8 файлов, успех |
| `npm run build` | Успех, Vite 8.4.0, `dist/` |
| `npm run test:e2e` | 9 сценариев Chromium, успех |
| actionlint для `.github/workflows/deploy.yml` | Успех |
| `openspec validate first-playable-session --strict` | Успех |
| Документированный `npm run dev`, URL `/documents-and-deadlines/` | HTTP 200 |

Начальные проверки отсутствующих модулей зафиксированы до реализации в `.tools/tdd-*-red.log`. Согласованные правила затем прошли unit/integration и браузерные проверки. Локальные инструменты и логи не входят в Git или Pages-артефакт.

## Review and fixes

Независимое ревью кода `9f527cc..df168ec` обнаружило одну Important-ошибку: после неудачной записи броска событие возвращения во вкладку заменяло ошибку сохранения результатом фонового согласования. Неподтверждённый бросок оставался, но кнопка повтора исчезала.

Ошибка воспроизведена падающим регрессионным тестом. Исправление: возвращение во вкладку обновляет часы; согласование истечения выполняет общий effect, не стирающий незавершённую операцию. Повтор приоритетно сохраняет подготовленный бросок. Добавлены unit-регрессия и E2E с реальным отказом IndexedDB (`QuotaExceededError`), возвращением во вкладку и успешным сохранением того же d20 с полной длительностью.

Других Critical/Important/Minor замечаний рецензент не сообщил. Браузеры кроме Chromium и реальная работа скринридеров отдельно не проверялись.

Дополнительная регрессия воспроизвела исчезновение повтора после ошибки броска, появления сессии из другой вкладки и её отмены. Ошибка неподтверждённого броска теперь сохраняет доступный путь восстановления независимо от последней операции: пока попытка не записана, сообщение и повтор доступны. Новый тест прошёл путь RED → GREEN; итоговый unit/integration набор — 47 проверок.

## Scenario evidence

Сценарии перечислены по заголовкам delta-спецификаций; исходники тестов находятся в `src/` и `e2e/session.spec.ts`.

| Спецификация и сценарий | Свидетельство |
| --- | --- |
| task-check: First visit | catalog.test.ts, App.test.tsx: персонаж и характеристики |
| task-check: Review both outcomes | App.test.tsx: обе полные пары до броска; снимки браузера |
| task-check: Preset attention check | catalog.test.ts; E2E равенство и 3 минуты |
| task-check: Preset will check | catalog.test.ts; E2E пара на волю и 5 минут |
| task-check: Equality is failure | game.test.ts: d20=10; E2E равенство |
| task-check: First successful roll | game.test.ts: d20=11; E2E рабочая сессия |
| task-check: Die boundaries | game.test.ts: 1/20 и отклонение невалидных значений |
| task-check: Explain the selected outcome | App.test.tsx и E2E: видна арифметика 11+10=21 / 10+10=20 |
| timed-session: Work timer | E2E: автоматический таймер 10 минут |
| timed-session: Procrastination timer | E2E: 3 и 5 минут по соответствующим парам |
| timed-session: Roll while active | useGameSession.test.tsx, App.test.tsx: блокировка броска |
| timed-session: Repeated start | hook-тест двойного вызова и E2E двойного нажатия |
| timed-session: Concurrent tabs | sessionRepository.test.ts: два экземпляра; E2E две вкладки |
| timed-session: Reload during session | E2E: после 2 минут и reload остаётся 8 минут |
| timed-session: Background tab | E2E управляемое продвижение времени с пропуском тиков; hook-тест возвращения во вкладку |
| timed-session: Visible timer expires | E2E: окончание 3-минутной сессии, новый бросок доступен |
| timed-session: Reopen after deadline | E2E: reload после срока 5-минутной сессии; hook/repository tests |
| timed-session: Cancel active session | App.test.tsx, E2E: отмена, статус в истории, новый бросок |
| timed-session: Cancel after deadline | session.test.ts и sessionRepository.test.ts: completed на точной границе |
| timed-session: Repeated terminal action | session/repository tests: идемпотентность, поздняя отмена старой сессии не затрагивает новую |
| session-history: History from the start | App.test.tsx, E2E: Идёт до окончания |
| session-history: Update the original record | repository tests, E2E: одна запись после завершения/отмены |
| session-history: Browser restart | E2E: закрытие Chromium и повторный запуск с тем же постоянным профилем |
| session-history: Separate browser | E2E: новый отдельный профиль имеет пустую историю |
| session-history: Future catalogue update | repository test: снимки не меняются при изменении исходных объектов |
| session-history: No sessions yet | App.test.tsx и E2E: пустая история и возврат к заданиям |
| session-history: Different outcomes and statuses | HistoryList.test.tsx; сортировка проверена репозиторием |
| session-history: Failed session start | repository rollback, hook-test, E2E отказ IndexedDB без запуска таймера |
| session-history: Delayed save retry | repository/hook tests и E2E: тот же d20, новая полная длительность |
| session-history: Failed cancellation | repository/hook tests: активное состояние сохраняется, повтор доступен |
| session-history: Failed completion | hook-test: ошибка видна и новый бросок заблокирован; ActiveSession.test.tsx: ноль вместо отрицательного остатка |
| session-history: Failed history read | repository/hook tests: ошибка отличается от пустой истории, база не сбрасывается |
| site-publication: Visitor opens the project | App/E2E и полный набор 9 сценариев по публичному адресу, успех |
| site-publication: Project subpath and small viewport | E2E: 320/1280 px, нет горизонтальной прокрутки и ошибок ресурсов |
| site-publication: Keyboard navigation | E2E: ArrowRight, Tab, Enter, Space и видимый focus outline |
| site-publication: Return to the application | E2E: reload по основному пути, восстановление данных |
| site-publication: Published artifact contents | Скачаны артефакты 15479382748 и окончательный 15480470372: только index.html и два файла assets; все три публичных файла побайтно совпали с соответствующим артефактом, HTTP 200 |

Снимки 320/1280 px игры и истории сохранены в игнорируемом `.tools/qa/` и визуально просмотрены; переполнения или обрезанных основных действий не обнаружено.

## CI and publication

- Pull request: https://github.com/EugeneSasin/documents-and-deadlines/pull/1
- Предварительный CI для `df168ec`: https://github.com/EugeneSasin/documents-and-deadlines/actions/runs/46630493798 — success; upload/deploy Pages в pull request пропущены.
- CI после исправления для `607cdf8`: https://github.com/EugeneSasin/documents-and-deadlines/actions/runs/46631098750 — success; все проверки на Linux прошли, публикация в PR пропущена.
- Автоматическая публикация `607cdf8` из main: https://github.com/EugeneSasin/documents-and-deadlines/actions/runs/46631385701 — success; upload/deploy успешны.
- Ручной запуск для `607cdf8`: https://github.com/EugeneSasin/documents-and-deadlines/actions/runs/46631655187 — success; upload/deploy успешны.
- Проверка публичного приложения: `PLAYWRIGHT_BASE_URL=https://eugenesasin.github.io/documents-and-deadlines/`, все 9 сценариев успешны.
- Первоначальная проверка ресурсов и артефакта: три файла `index.html`, `assets/index-oaLREjiT.css`, `assets/index-BL5yiym3.js` отвечают HTTP 200 и побайтно совпадают со скачанным Pages-артефактом 15479382748.
- Окончательный код игры `88e36fe1656fe9b912e5d0af1d4cb16be1dcf57b`: https://github.com/EugeneSasin/documents-and-deadlines/actions/runs/46632209882 — success, включая 47 unit/integration тестов, 9 браузерных сценариев и deploy.
- Окончательный Pages-артефакт `15480470372` содержит только `index.html`, `assets/index-oaLREjiT.css`, `assets/index-DVAqKP3J.js`. Каждый публичный файл ответил HTTP 200 и побайтно совпал со скачанным артефактом. Исходники, зависимости разработки и инструменты отсутствуют.
- После окончательной публикации полный набор 9 E2E-сценариев ещё раз успешно выполнен по публичному адресу, включая настоящий перезапуск браузера, IndexedDB, повтор неудавшейся записи, две вкладки, клавиатуру и оба размера окна.

Сценарии четырёх спецификаций сопоставлены с проверками: 37 сценариев. Все 18 задач выполнены. Пользователь принял игровую версию 1 декабря 2026 года. Требования синхронизированы с четырьмя основными спецификациями, изменение сохранено в архиве `2026-12-01-first-playable-session`.
