import type { PreferencesValue } from '~/utils/records'

export function usePreferences() {
  const values = useStoreValues()
  const preferences = computed<Partial<PreferencesValue>>(() => values.value.preferences[PREFERENCES_RKEY] ?? {})

  async function save(patch: Partial<Omit<PreferencesValue, 'updatedAt'>>): Promise<void> {
    await commitChanges([
      {
        collection: 'preferences',
        rkey: PREFERENCES_RKEY,
        value: touch({ ...preferences.value, ...patch }) as PreferencesValue,
      },
    ])
  }

  return { preferences, save }
}
