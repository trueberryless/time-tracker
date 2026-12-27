import type { CalendarEvent } from '~/utils/calendar-view'
import { getChartColor } from '~/utils/dashboard-charts'
import type { User } from '~/utils/user'

export function getCalendarEvents(user: User, options: CalendarEventOptions = {}): CalendarEvent[] {
  const { taskId } = options

  return user.projects.flatMap((project, projectIndex) =>
    project.tasks
      .filter((task) => !taskId || task.id === taskId)
      .flatMap((task) =>
        task.sessions.map((session) => ({
          color: getChartColor(projectIndex),
          end: session.end,
          flow: session.flow,
          id: session.id,
          isReadOnly: Boolean(project.archivedAt),
          projectName: project.name,
          start: session.start,
          taskId: task.id,
          taskName: task.name,
        })),
      ),
  )
}

export interface CalendarEventOptions {
  taskId?: string
}
