# Spec Delta

## MODIFIED Requirements

### Requirement: Public starting page

Сайт SHALL показывать русскоязычное приложение Documents & Deadlines с выбранным персонажем, одной выбранной парой действий, текущей сессией и доступом к отдельным страницам выбора персонажа, задания и истории. Рабочая ссылка на репозиторий SHALL сохраняться.

#### Scenario: Visitor opens the project
- **WHEN** посетитель открывает `https://eugenesasin.github.io/documents-and-deadlines/`
- **THEN** получает HTTP 200 и видит выбранного персонажа (при первом посещении — Стража кофемашины), одну выбранную пару, кнопки смены персонажа и задания, доступ к истории и ссылку на `https://github.com/EugeneSasin/documents-and-deadlines`.
