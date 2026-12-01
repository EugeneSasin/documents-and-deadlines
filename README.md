# Documents & Deadlines

Работа или немного прокрастинации без чувства вины? Выберите готовую пару действий и доверьте решение d20.

**Сайт:** https://eugenesasin.github.io/documents-and-deadlines/

## Первая игровая версия

- Человек «Страж кофемашины»: воля 10, внимание 10.
- «Разобрать входящие письма»: внимание, сложность 20, работа 10 минут / «Посмотреть короткое видео» 3 минуты.
- «Начать отложенную задачу»: воля, сложность 20, работа 10 минут / «Полистать развлекательную ленту» 5 минут.
- Строго `d20 + характеристика > сложность` означает работу. Равенство и меньший результат выбирают прокрастинацию. Дополнительных критических правил нет.
- Таймер запускается автоматически и восстанавливается после перезагрузки. Во время сессии новый бросок недоступен; отменить её можно без штрафа.
- История хранит исходный бросок и состояния «Идёт», «Завершена», «Отменена».

## Данные и ограничения

Записи хранятся в IndexedDB текущего браузерного профиля. На телефоне и компьютере будут отдельные данные. Очистка данных сайта может удалить историю. **Экспорт/импорт и резервное копирование пока не реализованы** и запланированы отдельным изменением. Аккаунтов, отправки истории на сервер и синхронизации нет.

При закрытой странице таймер определяется по сохранённому сроку и согласуется при следующем открытии. Фоновых уведомлений и открытия приложения без интернета пока нет. Изменение системного времени устройства влияет на остаток.

## Разработка

Нужны Node.js **24.23.0** (версия закреплена в `.node-version`) и npm **11.21.3**. На текущей машине они установлены локально; для этой PowerShell-сессии можно включить их в PATH:

```powershell
$env:Path = "$PWD\.tools\node\node-v24.23.0-win-x64;$env:Path"
```

На другой машине установите соответствующую версию Node.js с npm из официального дистрибутива.

```powershell
npm ci
npm run dev
```

Открыть http://127.0.0.1:5173/documents-and-deadlines/. Остановка: `Ctrl+C`.

Проверки:

```powershell
npm run typecheck
npm run test:run
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run preview` запускает собранный сайт по адресу http://127.0.0.1:4173/documents-and-deadlines/. Playwright автоматически запускает этот сервер для E2E. В текущей среде агента Chromium установлен в `.tools/browsers/`; для его использования задайте `$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.tools\browsers"`. Обычная установка Playwright на другой машине этого не требует.

Стек: React, TypeScript, Vite, CSS Modules, IndexedDB/Dexie.js. Правила в `src/domain/`, каталог в `src/game/`, хранилище в `src/data/`, интерфейс в `src/app/` и `src/components/`.

## Публикация

GitHub Pages использует **Settings → Pages → Source → GitHub Actions**. Push в `main` или ручной запуск **Deploy to GitHub Pages** для `main` выполняет установку зависимостей, проверку типов, unit/integration тесты, сборку и браузерные проверки. Только после их успеха публикуется `dist/`. Исходники и локальные инструменты в артефакт не входят.

Pull request также запускает проверки, но не публикует сайт. Относительные пути сборки настроены на `/documents-and-deadlines/`. Разделы игры и истории используют один URL.

## OpenSpec

Используется OpenSpec **2.2.0**, на этой машине CLI расположен в игнорируемом `.tools/openspec/`. [Установка на другой машине](https://openspec.dev/docs/installation).

```powershell
$env:OPENSPEC_TELEMETRY = '0'
$openspecCli = '.\.tools\openspec\openspec.exe'
& $openspecCli list
& $openspecCli list --specs
& $openspecCli validate --all --strict
```

После обычной установки CLI вместо `& $openspecCli` можно использовать `openspec`. Цикл изменения: предложение (`openspec-propose`) → проверка proposal/specs/design/tasks → реализация (`openspec-apply-change`) → проверки → архивирование (`openspec-archive-change`).

Завершённые циклы: [bootstrap-github-pages](openspec/changes/archive/2026-11-30-bootstrap-github-pages/proposal.md) и [first-playable-session](openspec/changes/archive/2026-12-01-first-playable-session/proposal.md). [Результаты проверки игровой версии](openspec/changes/archive/2026-12-01-first-playable-session/verification.md) сохранены в архиве. Актуальные требования находятся в `openspec/specs/`, общий контекст — в `openspec/config.yaml`.
