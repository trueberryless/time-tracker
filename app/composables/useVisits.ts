export const VISIT_GAP_MS = 30 * 60 * 1000

const LAST_SEEN_KEY = 'time-tracker-last-seen'

export async function recordVisit(now = new Date()): Promise<void> {
  const profile = useProfile().value
  const key = `${LAST_SEEN_KEY}:${profile}`
  let lastSeen = 0
  try {
    lastSeen = Number(localStorage.getItem(key)) || 0
    localStorage.setItem(key, String(now.getTime()))
  } catch {}

  if (profile === TEST_PROFILE || now.getTime() - lastSeen < VISIT_GAP_MS) return
  if (!useTrackerUser().value.settings.recordVisits) return
  await commitChanges([{ collection: 'visit', rkey: nextTid(), value: { time: stamp(now) } }])
}
