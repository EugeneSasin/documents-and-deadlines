# Spec Delta

## MODIFIED Requirements

### Requirement: Public starting page

Сайт SHALL показывать русскоязычное приложение Documents & Deadlines с персонажем, готовыми заданиями, текущей сессией и доступом к истории. Рабочая ссылка на репозиторий SHALL сохраняться.

#### Scenario: Visitor opens the project
- **WHEN** посетитель открывает `https://eugenesasin.github.io/documents-and-deadlines/`
- **THEN** получает HTTP 200 и видит приложение с персонажем «Страж кофемашины», каталогом заданий, доступом к истории и ссылкой на `https://github.com/EugeneSasin/documents-and-deadlines`.

### Requirement: Usable presentation

Приложение SHALL корректно загружать стили и скрипты по адресу проекта, сохранять читаемость на экранах шириной от 320 px и обеспечивать управление основными действиями с клавиатуры с видимым фокусом. Таймер SHALL не требовать ежесекундного озвучивания скринридером.

#### Scenario: Project subpath and small viewport
- **WHEN** приложение открыто по пути `/documents-and-deadlines/` при ширине окна 320 px
- **THEN** стили и скрипты загружаются, текст и все основные действия доступны без горизонтальной прокрутки.

#### Scenario: Keyboard navigation
- **WHEN** посетитель перемещается по ссылкам и элементам управления клавишей Tab
- **THEN** активный элемент имеет видимый фокус, а выбор задания, бросок, отмена и переход к истории выполняются стандартными клавишами соответствующих элементов управления.

#### Scenario: Return to the application
- **WHEN** игрок обновляет страницу по основному адресу приложения
- **THEN** приложение загружается с восстановленными локальными данными без ошибки маршрута.

### Requirement: Restricted publication content

Публикуемый артефакт SHALL содержать только готовое статическое приложение из `dist/`, исключая Git, OpenSpec, исходники приложения, зависимости разработки и локальные инструменты.

#### Scenario: Published artifact contents
- **WHEN** workflow собирает артефакт для GitHub Pages
- **THEN** в нём находятся `index.html` и используемые сборкой статические ресурсы, а каталоги `.git/`, `.agents/`, `.tools/`, `openspec/`, `src/` и `node_modules/` отсутствуют.
