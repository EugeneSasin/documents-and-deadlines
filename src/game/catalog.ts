import type { Character, TaskPair } from '../domain/game';

export const character: Readonly<Character> = Object.freeze({
  name: 'Страж кофемашины', race: 'Человек', will: 10, attention: 10,
});

export const taskPairs: readonly Readonly<TaskPair>[] = Object.freeze([
  Object.freeze({
    id: 'finish-small-task', workAction: 'Закрыть мелкую задачу, которую давно откладываешь',
    procrastinationAction: 'Посмотреть мемы', attribute: 'will' as const,
    difficulty: 16, workDurationMs: 300_000, procrastinationDurationMs: 180_000,
  }),
  Object.freeze({
    id: 'reply-unpleasant-message', workAction: 'Ответить на неприятное письмо или сообщение в чате',
    procrastinationAction: 'Полистать развлекательную ленту', attribute: 'will' as const,
    difficulty: 18, workDurationMs: 900_000, procrastinationDurationMs: 300_000,
  }),
  Object.freeze({
    id: 'draft-complex-document', workAction: 'Начать черновик сложного документа',
    procrastinationAction: 'Посмотреть короткое видео', attribute: 'will' as const,
    difficulty: 20, workDurationMs: 1_500_000, procrastinationDurationMs: 300_000,
  }),
  Object.freeze({
    id: 'remind-colleague', workAction: 'Напомнить коллеге о просроченной договорённости',
    procrastinationAction: 'Посидеть в чате', attribute: 'will' as const,
    difficulty: 20, workDurationMs: 300_000, procrastinationDurationMs: 180_000,
  }),
  Object.freeze({
    id: 'clear-routine-backlog', workAction: 'Разобрать накопившуюся рутинную работу',
    procrastinationAction: 'Поиграть в простую браузерную или мобильную игру', attribute: 'will' as const,
    difficulty: 22, workDurationMs: 1_500_000, procrastinationDurationMs: 300_000,
  }),
  Object.freeze({
    id: 'proofread-short-text', workAction: 'Проверить короткий текст на опечатки',
    procrastinationAction: 'Послушать любимую песню или посмотреть клип', attribute: 'attention' as const,
    difficulty: 16, workDurationMs: 300_000, procrastinationDurationMs: 180_000,
  }),
  Object.freeze({
    id: 'study-work-instructions', workAction: 'Изучить рабочую инструкцию',
    procrastinationAction: 'Выпить кофе', attribute: 'attention' as const,
    difficulty: 18, workDurationMs: 900_000, procrastinationDurationMs: 300_000,
  }),
  Object.freeze({
    id: 'plan-task-steps', workAction: 'Составить пошаговый план задачи',
    procrastinationAction: 'Порисовать каракули', attribute: 'attention' as const,
    difficulty: 20, workDurationMs: 900_000, procrastinationDurationMs: 300_000,
  }),
  Object.freeze({
    id: 'compare-spreadsheets', workAction: 'Сверить данные в двух таблицах',
    procrastinationAction: 'Посмотреть галерею с фотографиями', attribute: 'attention' as const,
    difficulty: 20, workDurationMs: 1_500_000, procrastinationDurationMs: 300_000,
  }),
  Object.freeze({
    id: 'prepare-report-section', workAction: 'Подготовить раздел в отчете',
    procrastinationAction: 'Почитать развлекательную статью', attribute: 'attention' as const,
    difficulty: 22, workDurationMs: 1_500_000, procrastinationDurationMs: 300_000,
  }),
]);
