# Documents & Deadlines

Проект создаётся заново. Первый шаг — стартовая страница и автоматическая публикация на GitHub Pages. Стек и функции будущего приложения пока не выбраны.

**Сайт:** https://eugenesasin.github.io/documents-and-deadlines/

**Репозиторий:** https://github.com/EugeneSasin/documents-and-deadlines

## Локальный просмотр

Из корня проекта (нужен Python 3):

```powershell
python -m http.server 8081 --bind 127.0.0.1 --directory public
```

Открыть http://127.0.0.1:8081/. Остановка: `Ctrl+C`.

Сайт находится в `public/`. Сборка и установка зависимостей не нужны.

## Публикация

В GitHub: **Settings → Pages → Build and deployment → Source → GitHub Actions**.

Push в `main` автоматически запускает `.github/workflows/deploy.yml`. Для ручной публикации: **Actions → Deploy to GitHub Pages → Run workflow**, ветка `main`.

На Pages загружается только `public/`, а не весь репозиторий. Относительные ссылки работают в подкаталоге `/documents-and-deadlines/`. Статус публикации виден во вкладке Actions и в environment `github-pages`.

## Разработка через OpenSpec

Используется OpenSpec **2.2.0**. На этой машине CLI установлен локально в игнорируемую папку `.tools/openspec/`; глобальный PATH не изменён. Установка на другой машине: [официальная инструкция](https://openspec.dev/docs/installation). Используйте ту же версию для воспроизводимого процесса.

Команды для текущего Windows-окружения:

```powershell
$env:OPENSPEC_TELEMETRY = '0'
$openspecCli = '.\.tools\openspec\openspec.exe'
& $openspecCli --version
& $openspecCli list
& $openspecCli list --specs
& $openspecCli validate --all --strict
```

После обычной установки CLI вместо `& $openspecCli` можно использовать `openspec`.

Цикл изменения:

1. Описать желаемое поведение. В Codex выбрать skill `openspec-propose` или написать `$openspec-propose <описание изменения>`.
2. Проверить `proposal.md` (зачем), `specs/` (требования и сценарии), `design.md` (решение), `tasks.md` (план). При необходимости исправить их до реализации.
3. Дать команду на реализацию через `openspec-apply-change`.
4. Проверить результат по сценариям спецификации и запустить строгую проверку OpenSpec.
5. После завершения архивировать изменение через `openspec-archive-change`. Его документы сохранятся в `openspec/changes/archive/`, а действующие требования — в `openspec/specs/`.

Контекст проекта хранится в `openspec/config.yaml`, проектные skills Codex — в `.agents/skills/`.

Первый завершённый цикл: [bootstrap-github-pages](openspec/changes/archive/2026-11-30-bootstrap-github-pages/proposal.md). Рядом сохранены [спецификация изменения](openspec/changes/archive/2026-11-30-bootstrap-github-pages/specs/site-publication/spec.md), [техническое решение](openspec/changes/archive/2026-11-30-bootstrap-github-pages/design.md), [выполненные задачи](openspec/changes/archive/2026-11-30-bootstrap-github-pages/tasks.md) и [результаты проверок](openspec/changes/archive/2026-11-30-bootstrap-github-pages/verification.md). Действующие требования находятся в [openspec/specs/site-publication/spec.md](openspec/specs/site-publication/spec.md).
