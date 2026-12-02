# Spec Delta

## MODIFIED Requirements

### Requirement: Public starting page

Сайт SHALL показывать русскоязычное приложение Documents & Deadlines с персонажем, одной выбранной парой действий, текущей сессией и доступом к отдельному каталогу и истории. Рабочая ссылка на репозиторий SHALL сохраняться.

#### Scenario: Visitor opens the project
- **WHEN** посетитель открывает `https://eugenesasin.github.io/documents-and-deadlines/`
- **THEN** получает HTTP 200 и видит приложение с персонажем «Страж кофемашины», одной выбранной парой, кнопкой «Выбрать другое задание», доступом к истории и ссылкой на `https://github.com/EugeneSasin/documents-and-deadlines`.
