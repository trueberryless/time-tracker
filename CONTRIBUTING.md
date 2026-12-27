# Contributing

First off, thank you for considering contributing to `time-tracker.space`. It's people like you that make the open source community such a great place to learn, inspire, and create.

## Development

Requires Node 24+ and pnpm.

```bash
pnpm install
pnpm dev
```

### Preview the production build locally

```bash
pnpm build && pnpm preview
```

### Checks and tests

```bash
pnpm check:all
pnpm test:e2e
```

`check:all` runs formatting, lint, typecheck, knip and the unit and integration tests with coverage. `test:e2e` builds the app and runs the Playwright tests in Chromium; run `pnpm exec playwright install chromium` once first. CI runs the same checks on every pull request. See [tests/README.md](tests/README.md) for the layout, conventions and helpers.

## How data is stored

Every change is saved on the device first. Each profile has its own IndexedDB database, opened in [`app/utils/db.ts`](app/utils/db.ts): `guest`, `test` for the test mode, and one per account, named after its DID. Switching accounts never clears another profile, because the device can hold the only copy.

A change also goes into the `outbox` table. [`useSync.ts`](app/composables/useSync.ts) sends it to the account, at once when online and otherwise when the connection is back, and retries after failures. Projects, tasks, sessions, visits and settings go into the private `space.time-tracker.vault` space of the account. If the PDS has no spaces, or the account did not allow the private space, everything stays on the device until the person chooses to store it as public records. They can turn that off again, which deletes the public records. When the private space becomes available, the data moves there and the public records are deleted.

A sync first reads what the account has, then merges, then writes. The rules are plain functions in [`app/utils/merge.ts`](app/utils/merge.ts):

- Each row remembers the value both sides had after the last sync (`base`). Changes to different fields of a record are both kept. If both sides changed the same field, the newer `updatedAt` wins.
- A record that is missing in the account was deleted on another device, unless it was changed here since. A deletion loses against an edit made after it.
- If a project or task was deleted on one device while another one tracked time in it, it comes back together with that time.
- The settings record holds a random `storageId`. If it differs from the last sync, the storage was deleted and set up again, so missing records don't count as deletions and this device uploads its copy. Deleting all data on one device therefore does not delete the copy on another one.

Only one timer runs at a time. Starting a timer stops the running one. If two devices each started a timer while they could not sync, the one that started last keeps running, and the other session ends at the moment the newer one started.

A visit is recorded when the app is opened or used again after at least 30 minutes. It can be turned off in the settings.

## Publishing lexicons

The `space.time-tracker.*` record schemas are defined in [`shared/atproto/lexicons.ts`](shared/atproto/lexicons.ts) and published to the account that `_lexicon.time-tracker.space` points to. After changing them:

```bash
export AUTHORITY_IDENTITY=time-tracker.space
export AIRSPACE_APP_PASSWORD=<app password of that account>
pnpm lexicons:plan
pnpm lexicons:publish
```

`lexicons:plan` builds the JSON into `lexicons/` and shows what would be created or updated without writing anything; it does not need the app password. `lexicons:publish` writes the changes.

Thank you for contributing! ❤️
