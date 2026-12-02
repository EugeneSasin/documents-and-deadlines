# site-publication Specification

## Purpose

Обеспечить доступ к Documents & Deadlines через публичный адрес GitHub Pages и воспроизводимую публикацию изменений сайта из основного репозитория проекта.

## Requirements

### Requirement: Public starting page

Сайт SHALL показывать русскоязычное приложение Documents & Deadlines с выбранным персонажем, одной выбранной парой действий, текущей сессией и доступом к отдельным страницам выбора персонажа, задания и истории. Рабочая ссылка на репозиторий SHALL сохраняться.

#### Scenario: Visitor opens the project
- **WHEN** посетитель открывает `https://eugenesasin.github.io/documents-and-deadlines/`
- **THEN** получает HTTP 200 и видит выбранного персонажа (при первом посещении — Стража кофемашины), одну выбранную пару, кнопки смены персонажа и задания, доступ к истории и ссылку на `https://github.com/EugeneSasin/documents-and-deadlines`.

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

### Requirement: Automatic and manual publication

Репозиторий SHALL публиковать актуальное содержимое сайта через GitHub Actions при push в `main` и при ручном запуске workflow для `main`.

#### Scenario: Update on the main branch
- **WHEN** в `main` отправлен коммит с изменением стартовой страницы
- **THEN** workflow успешно публикует сайт, и публичный адрес отдаёт содержимое этого коммита.

#### Scenario: Manual publication
- **WHEN** владелец вручную запускает workflow публикации для `main`
- **THEN** workflow публикует содержимое сайта из `main` по тому же адресу.

### Requirement: Restricted publication content

Публикуемый артефакт SHALL содержать только готовое статическое приложение из `dist/`, исключая Git, OpenSpec, исходники приложения, зависимости разработки и локальные инструменты.

#### Scenario: Published artifact contents
- **WHEN** workflow собирает артефакт для GitHub Pages
- **THEN** в нём находятся `index.html` и используемые сборкой статические ресурсы, а каталоги `.git/`, `.agents/`, `.tools/`, `openspec/`, `src/` и `node_modules/` отсутствуют.
