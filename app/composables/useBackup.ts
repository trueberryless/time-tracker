import type { Change } from '~/composables/useStore'
import type { ImportMode } from '~/utils/backup'

export function useBackup() {
  const values = useStoreValues()
  const { save } = usePreferences()

  async function exportJson(): Promise<void> {
    const backup = createBackup(values.value)
    downloadFile(JSON.stringify(backup, null, 2), `time-tracker-${stamp().slice(0, 10)}.json`, 'application/json')
    await save({ lastExportedAt: stamp() })
  }

  function exportCsv(dateRange: DateRange): void {
    downloadFile(convertToCsv(useTrackerUser().value, dateRange), getCsvFilename(dateRange), 'text/csv')
  }

  async function importJson(file: File, mode: ImportMode): Promise<StoreValues | null> {
    const imported = parseBackup(await file.text())
    if (imported) await commitChanges(planImport(values.value, imported, mode) as Change[])
    return imported
  }

  return { exportCsv, exportJson, importJson }
}
