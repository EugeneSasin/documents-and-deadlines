# site-publication Specification

## Purpose

Обеспечить доступ к Documents & Deadlines через публичный адрес GitHub Pages и воспроизводимую публикацию изменений сайта из основного репозитория проекта.

## Requirements

### Requirement: Public starting page

Сайт SHALL показывать русскоязычную стартовую страницу с названием Documents & Deadlines, объяснением, что проект создаётся заново, и рабочей ссылкой на репозиторий.

#### Scenario: Visitor opens the project
- **WHEN** посетитель открывает `https://eugenesasin.github.io/documents-and-deadlines/`
- **THEN** получает HTTP 200 и видит название, описание текущего состояния проекта и ссылку на `https://github.com/EugeneSasin/documents-and-deadlines`.

### Requirement: Usable presentation

Страница SHALL корректно загружать стили по адресу проекта, сохранять читаемость на экранах шириной от 320 px и обеспечивать видимый клавиатурный фокус ссылок.

#### Scenario: Project subpath and small viewport
- **WHEN** страница открыта по пути `/documents-and-deadlines/` при ширине окна 320 px
- **THEN** стили загружаются, основной текст и ссылки доступны без горизонтальной прокрутки.

#### Scenario: Keyboard navigation
- **WHEN** посетитель перемещается по ссылкам клавишей Tab
- **THEN** активная ссылка имеет видимый индикатор фокуса и открывается клавишей Enter.

### Requirement: Automatic and manual publication

Репозиторий SHALL публиковать актуальное содержимое сайта через GitHub Actions при push в `main` и при ручном запуске workflow для `main`.

#### Scenario: Update on the main branch
- **WHEN** в `main` отправлен коммит с изменением стартовой страницы
- **THEN** workflow успешно публикует сайт, и публичный адрес отдаёт содержимое этого коммита.

#### Scenario: Manual publication
- **WHEN** владелец вручную запускает workflow публикации для `main`
- **THEN** workflow публикует содержимое сайта из `main` по тому же адресу.

### Requirement: Restricted publication content

Публикуемый артефакт SHALL содержать только файлы сайта из `public/`, исключая Git, OpenSpec и локальные инструменты.

#### Scenario: Published artifact contents
- **WHEN** workflow собирает артефакт для GitHub Pages
- **THEN** в нём находятся `index.html` и `styles.css`, а каталоги `.git/`, `.agents/`, `.tools/` и `openspec/` отсутствуют.
