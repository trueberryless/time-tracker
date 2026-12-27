import { defineLexicons, field, record, space } from 'airspace/lexicon'

export const PROJECT_STATUSES = ['planned', 'in progress', 'in review', 'completed', 'on hold', 'canceled'] as const
export const TASK_STATUSES = ['backlog', 'todo', 'in progress', 'done', 'canceled'] as const
export const PRIORITIES = ['low', 'medium', 'high'] as const
export const FLOWS = ['smooth', 'good', 'neutral', 'disrupted'] as const
export const EXPORT_REMINDERS = ['daily', 'weekly', 'monthly'] as const
export const MAX_NAME_LENGTH = 500
export const MAX_DESCRIPTION_LENGTH = 10_000
export const MAX_USERNAME_LENGTH = 200
export const MAX_PICTURE_LENGTH = 100_000

export const lexicons = defineLexicons('space.time-tracker', {
  project: record(
    {
      name: field.text({ max: MAX_NAME_LENGTH }),
      description: field.text({ max: MAX_DESCRIPTION_LENGTH }).optional(),
      status: field.enum(PROJECT_STATUSES),
      priority: field.enum(PRIORITIES),
      order: field.number().optional().describe('Position among the projects, lowest first.'),
      archivedAt: field.datetime().optional().describe('When the project was archived; absent while it is active.'),
      createdAt: field.datetime(),
      updatedAt: field.datetime().optional(),
    },
    { key: 'any', description: 'A project that groups tasks.' },
  ),

  task: record(
    {
      project: field.text({ max: 512 }).describe('Record key (rkey) of the project this task belongs to.'),
      name: field.text({ max: MAX_NAME_LENGTH }),
      description: field.text({ max: MAX_DESCRIPTION_LENGTH }).optional(),
      status: field.enum(TASK_STATUSES),
      priority: field.enum(PRIORITIES),
      order: field.number().optional().describe('Position within its project, lowest first.'),
      createdAt: field.datetime(),
      updatedAt: field.datetime().optional(),
    },
    { key: 'any', description: 'A task of a project.' },
  ),

  session: record(
    {
      task: field.text({ max: 512 }).describe('Record key (rkey) of the task this session belongs to.'),
      description: field.text({ max: MAX_DESCRIPTION_LENGTH }).optional(),
      flow: field.enum(FLOWS).describe('How well the work went.'),
      start: field.datetime(),
      end: field.datetime().optional().describe('When the session ended; absent while the timer is running.'),
      createdAt: field.datetime(),
      updatedAt: field.datetime().optional(),
    },
    { key: 'any', description: 'A stretch of time spent on a task.' },
  ),

  visit: {
    key: 'any',
    description: 'One visit of the app, shown in the visits chart.',
    time: field.datetime(),
  },

  preferences: {
    key: 'self',
    description: 'Settings of the account that follow it to every device.',
    username: field.text({ max: MAX_USERNAME_LENGTH }).optional().describe('Name shown in the app.'),
    picture: field.text({ max: MAX_PICTURE_LENGTH }).optional().describe('Profile picture as a small data URL.'),
    accent: field.text({ max: 9 }).optional().describe('Hex accent color, e.g. #3b82f6.'),
    locale: field.text({ max: 16 }).optional().describe('Language of the interface, e.g. de.'),
    recordVisits: field.boolean().optional().describe('Whether visits are recorded for the visits chart.'),
    exportReminder: field.enum(EXPORT_REMINDERS).optional().describe('How often to be reminded of an export.'),
    lastExportedAt: field.datetime().optional(),
    archiveStopSessions: field.boolean().optional(),
    archiveProjectStatusRetirement: field.boolean().optional(),
    archiveTaskStatusRetirement: field.boolean().optional(),
    projectStatusKickoff: field.boolean().optional(),
    projectStatusRetirement: field.boolean().optional(),
    taskStatusKickoff: field.boolean().optional(),
    taskStatusRetirement: field.boolean().optional(),
    storageId: field
      .text({ max: 64 })
      .optional()
      .describe('Random identifier of this storage; changes when the data is deleted and set up again.'),
    updatedAt: field.datetime(),
  },

  vault: space(['project', 'task', 'session', 'visit', 'preferences'], {
    key: 'self',
    title: 'Time Tracker',
    description: 'Private projects, tasks, sessions, visits and settings.',
  }),
})
