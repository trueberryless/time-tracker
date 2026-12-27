import { stamp } from '~/utils/records'
import { createStoreValues, type StoreValues } from '~/utils/user'

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const SESSION_FLOWS = ['smooth', 'good', 'good', 'neutral', 'smooth', 'disrupted'] as const

const PROJECTS = [
  {
    name: 'Garden',
    priority: 'medium',
    status: 'in progress',
    tasks: [
      { name: 'Build raised beds', priority: 'high', status: 'done' },
      { name: 'Water the plants', priority: 'medium', status: 'in progress' },
      { name: 'Plan next season', priority: 'low', status: 'backlog' },
    ],
  },
  {
    name: 'Portfolio website',
    priority: 'high',
    status: 'in review',
    tasks: [
      { name: 'Write the about page', priority: 'medium', status: 'done' },
      { name: 'Design the gallery', priority: 'high', status: 'in progress' },
      { name: 'Fix the contact form', priority: 'high', status: 'todo' },
    ],
  },
  {
    name: 'Learn Italian',
    priority: 'low',
    status: 'planned',
    tasks: [
      { name: 'Vocabulary', priority: 'low', status: 'in progress' },
      { name: 'Watch a film without subtitles', priority: 'low', status: 'backlog' },
    ],
  },
] as const

export function createTestValues(now = Date.now(), random = Math.random): StoreValues {
  const values = createStoreValues()
  const createdAt = stamp(new Date(now - 180 * DAY_MS))
  let count = 0

  for (const [projectIndex, { tasks, ...project }] of PROJECTS.entries()) {
    const projectId = `test-project-${projectIndex}`
    values.project[projectId] = { ...project, createdAt, order: projectIndex }
    for (const [taskIndex, task] of tasks.entries()) {
      const taskId = `test-task-${projectIndex}-${taskIndex}`
      values.task[taskId] = { ...task, createdAt, order: taskIndex, project: projectId }
      if (task.status === 'backlog') continue
      for (let index = 0; index < 8; index++) {
        const start = now - (index * 6 + 1 + random() * 4) * DAY_MS
        const end = start + (0.5 + random() * 3) * HOUR_MS
        values.session[`test-session-${count}`] = {
          createdAt: stamp(new Date(start)),
          end: stamp(new Date(end)),
          flow: SESSION_FLOWS[count % SESSION_FLOWS.length]!,
          start: stamp(new Date(start)),
          task: taskId,
        }
        count++
      }
    }
  }
  for (let index = 0; index < 60; index++) {
    values.visit[`test-visit-${index}`] = { time: stamp(new Date(now - random() * 900 * DAY_MS)) }
  }
  values.preferences.self = {
    lastExportedAt: stamp(new Date(now - 30 * DAY_MS)),
    updatedAt: createdAt,
    username: 'Robin',
  }

  return values
}
