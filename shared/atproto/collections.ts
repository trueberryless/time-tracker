import { defineCollections, defineSpace, scopesFor } from 'airspace'

import { lexicons } from './lexicons'

export const collections = defineCollections(lexicons)

const vault = defineSpace(lexicons.vault, {
  collections: {
    preferences: collections.preferences,
    project: collections.project,
    session: collections.session,
    task: collections.task,
    visit: collections.visit,
  },
})

export const spaces = { vault }

export const scopes = scopesFor({
  collections,
  spaces,
  manage: ['create', 'update', 'delete'],
})

export const baseScopes = scopesFor({ collections })

export function hasVaultScope(granted: string | undefined): boolean {
  return Boolean(granted?.split(/\s+/).some((scope) => scope.startsWith(`space:${lexicons.vault.nsid}`)))
}
