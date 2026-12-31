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

`check:all` runs formatting, lint, typecheck, knip, `pnpm i18n:check`, `pnpm translations:check` and the unit and integration tests with coverage. `test:e2e` builds the app and runs the Playwright tests in Chromium; run `pnpm exec playwright install chromium` once first. CI runs the same checks on every pull request. See [tests/README.md](tests/README.md) for the layout, conventions and helpers.

## Translating the interface

UI strings live in [`i18n/en.json`](i18n/en.json) (the source) with one file per language beside it, such as [`i18n/de.json`](i18n/de.json). To add a language, copy `en.json`, translate the values, and register the locale in [`app/utils/i18n.ts`](app/utils/i18n.ts) with its text direction.

Messages with a count use the language's [CLDR plural categories](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html), separated by `|` in the order zero, one, two, few, many, other, keeping only the categories the language has. English has two forms (`{count} card | {count} cards`), Russian four, Arabic six and Japanese one. A message that reads the same for every count can have a single form. `pnpm i18n:check` verifies the number of forms and that every language has the same keys as `en.json`.

## Checking translations

Most translations were first drafted with AI. They are usually close, but only a native or fluent speaker can tell whether they sound natural. The app is honest about this: languages that nobody has checked yet show a small notice that links to [time-tracker.space/translations](https://time-tracker.space/translations).

### For translators

Open the [review page](https://time-tracker.space/translations/review), pick your language and which part of the interface to review (such as Settings), and read it string by string next to English. Fix anything that sounds wrong right there. Each section has to stay on screen for a moment before you can confirm it, and once every section is confirmed you can approve the file. The Approve button opens a prefilled [🌐 Translation review](https://github.com/trueberryless/time-tracker/issues/new?template=2_translation_check.yaml) issue, and Only send my changes opens a [✏️ Translation fix](https://github.com/trueberryless/time-tracker/issues/new?template=3_translation_fix.yaml) issue that suggests your fixes without approving the file. Your progress is saved in the browser, so you can take breaks. If someone has checked the file before, the review page opens on only the strings that are new or changed since then, and you can still switch to the whole file.

[time-tracker.space/translations](https://time-tracker.space/translations) shows which languages have been checked and credits everyone who checked them. `pnpm i18n:check` already makes sure no language is missing a key, so a complete file can still be an unchecked AI draft.

### For maintainers

- The review page writes a JSON block into the issue with the language, the file, the commit it was reviewed at, the changed strings and, for an approval, the reviewer's fluency. GitHub issue forms can only prefill text fields, which is why this is a JSON text field and not dropdowns.
- To approve a review, add the `translation-approved` label to the issue. The [Translation review](.github/workflows/translation-review.yaml) workflow validates it (keys exist in English, placeholders and plural forms match, nothing changed on `main` since the review) and applies the changes in place, without reformatting the file. For an approval it also adds an entry (GitHub username, optional name, fluency, date, the reviewed commit, the issue number and a fingerprint for every approved string) to [`app/data/verifications`](app/data/verifications/README.md). If something is wrong, the workflow comments on the issue instead. Fix issues without a JSON block have to be applied by hand.
- All approved reviews of a language collect in the same `translations/<code>` pull request, which lists every check, credits each translator as co-author and closes all their issues. Each review gets a comment with a before/after table of its changes. Reviews of different languages never touch the same files, so these pull requests don't conflict.
- When a checked file changes later, only the strings whose English text or translation changed, and new strings, need another review. The app shows the file as "New or changed" instead of "Checked" until someone approves them, and earlier reviewers keep their credit. See [`app/data/verifications`](app/data/verifications/README.md) for how the fingerprints work.
- `pnpm translations:check` makes sure every file in `app/data/verifications` belongs to an existing translation and is well formed.

## How data is stored

Every change is saved on the device first. Each profile has its own IndexedDB database, opened in [`app/utils/db.ts`](app/utils/db.ts): `guest`, `test` for the test mode, and one per account, named after its DID. Switching accounts never clears another profile, because the device can hold the only copy.

A change also goes into the `outbox` table. [`useSync.ts`](app/composables/useSync.ts) sends it to the account, at once when online and otherwise when the connection is back, and retries after failures. Projects, tasks, sessions, visits and settings go into the private `space.time-tracker.vault` space of the account. If the PDS has no spaces, or the account did not allow the private space, everything stays on the device until the person chooses to store it as public records. They can turn that off again, which deletes the public records. When the private space becomes available, the data moves there and the public records are deleted.

A full sync reads everything the account has, then merges, then writes. It runs when the app is opened, comes back to the foreground or goes online again, after a failure, and otherwise at most every five minutes. In between, a change only reads the records it touches, their task and project, and the settings. It still does a full sync if it starts a timer, deletes a task or project, sends more than ten changes, or finds that one of those records was deleted elsewhere. Changes made on another device while the app stays in the foreground can therefore take five minutes to show up.

The rules are plain functions in [`app/utils/merge.ts`](app/utils/merge.ts):

- Each row remembers the value both sides had after the last sync (`base`). Changes to different fields of a record are both kept. If both sides changed the same field, the newer `updatedAt` wins.
- A record that is missing in the account was deleted on another device, unless it was changed here since. A deletion loses against an edit made after it.
- If a project or task was deleted on one device while another one tracked time in it, it comes back together with that time.
- The settings record holds a random `storageId`. If it differs from the last sync, the storage was deleted and set up again, so missing records don't count as deletions and this device uploads its copy. Deleting all data on one device therefore does not delete the copy on another one.

Only one timer runs at a time. Starting a timer stops the running one. If two devices each started a timer while they could not sync, the one that started last keeps running, and the other session ends at the moment the newer one started.

A visit is recorded when the app is opened or used again after at least 30 minutes. It can be turned off in the settings.

## Settings

Settings follow the account. The display name, profile picture, accent color, language, export reminder, visits and automations live in one `space.time-tracker.preferences` record (record key `self`), which syncs like every other record. The profile picture is a small data URL inside that record and not a blob, because blobs in a space can currently be read through the public `sync.getBlob` endpoint ([atproto#5435](https://github.com/bluesky-social/atproto/issues/5435)).

Theme, calendar view and single-key shortcuts depend on the device, so they are never synced. The settings page marks them with "This device".

The two automations that suggest finished projects and tasks never change anything on their own. They show a notice on the dashboard that has to be confirmed.

## Updates

The service worker serves the app shell from its cache, so the installed app opens at once and works offline. A reload goes to the network first and shows the latest deploy, unless the network takes longer than four seconds to answer, in which case the cached shell loads instead. [`service-worker.client.ts`](app/plugins/service-worker.client.ts) checks for a new version when the app comes back to the foreground, goes online and every 30 minutes. A new version installs in the background and takes over at the next page change, or while the app is in the background and nobody is typing or has a dialog open. Mark a form or anything else that only lives in memory with `data-draft` and the app won't reload under it. Mark work that must not be cut off, such as deleting all data, with `data-working`, which also postpones the switch at a page change. There is no update prompt.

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
