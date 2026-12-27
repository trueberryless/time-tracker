export const DATA_DELETED_KEY = 'time-tracker-data-deleted'

export function useDeleteAllData() {
  const running = useState('time-tracker-deleting', () => false)

  async function deleteAll(): Promise<void> {
    if (running.value) return
    running.value = true
    try {
      const did = useAuthUser().value?.did
      if (!did) {
        await deleteDb(GUEST_PROFILE)
        await reloadStore()
        return
      }

      await deleteAccountData()
      await deleteDb(did)
      writeSessionValue(DATA_DELETED_KEY, '1')
      await signOut()
    } finally {
      running.value = false
    }
  }

  return { deleteAll, running }
}

async function deleteAccountData() {
  const { vault } = requireAirspace()
  if ((await vault.supported()) && useVaultAccess().value !== 'missing' && (await vault.manage.exists())) {
    await retryOnRateLimit(() => vault.manage.delete())
  }
  await deleteRemoteRecords('public')
}
