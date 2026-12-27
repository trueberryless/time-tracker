export function useSpacesSupport() {
  const supported = useState<boolean | null>('time-tracker-pds-spaces', () => null)

  async function ensure(): Promise<boolean> {
    if (supported.value !== null) return supported.value
    supported.value = await requireAirspace().vault.supported()
    return supported.value
  }

  return { ensure, supported }
}
