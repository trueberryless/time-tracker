import { type DateRange, isInDateRange } from '~/utils/date-range'
import type { Project, Session, Task, User } from '~/utils/user'

export function getSessionDuration(session: Session, now = Date.now()): number {
  return Math.max(0, (session.end ? session.end.getTime() : now) - session.start.getTime())
}

export function isSessionInDateRange(session: Session, dateRange: DateRange): boolean {
  return isInDateRange(session.start, session.end, dateRange)
}

export function getAllSessions(user: User): Session[] {
  return user.projects.flatMap((project) => project.tasks.flatMap((task) => task.sessions))
}

export function getSessionContexts(user: User): SessionContext[] {
  return user.projects.flatMap((project) =>
    project.tasks.flatMap((task) => task.sessions.map((session) => ({ project, session, task }))),
  )
}

export function findSessionContext(user: User, sessionId: string): SessionContext | undefined {
  return getSessionContexts(user).find(({ session }) => session.id === sessionId)
}

export function findRunningSession(user: User): SessionContext | undefined {
  return getSessionContexts(user).find(({ session }) => !session.end)
}

export interface SessionContext {
  project: Project
  session: Session
  task: Task
}
