# Translation checks

Which translations a native or fluent speaker has checked. The app and the [translations page](https://time-tracker.space/translations), which credits everyone who checked something, read them from here. A file counts as checked while every string in it is covered by a check.

There is one file per language, so checks of different languages never touch the same file: `ui/<code>.json` covers the interface, `i18n/<code>.json`.

Each file is a list, one entry per person who checked it:

```json
[
  {
    "github": "octocat",
    "did": "did:plc:abc123",
    "name": "Mona",
    "fluency": "native",
    "date": "2026-09-24",
    "commit": "0bcb481969f0739050b6437de538a3526bbe3351",
    "issue": 42,
    "strings": {
      "todo.title": "1wigknn",
      "todo.add": "17s8xhd"
    }
  }
]
```

`did` is the reviewer's ATproto DID, resolved from the handle in the review issue, and links their credit to their Bluesky profile. `name` is the name the reviewer asked to be credited with. With a blank name, the credits show only the GitHub username unless the reviewer opts in to using their public GitHub display name. When that lookup succeeds, the workflow stores `githubName` with `showGithubName: true`. Rerunning approval for the same issue leaves its verification entry unchanged. `did`, `name`, `githubName` and `showGithubName` are optional, `fluency` is `native` or `fluent`, and `commit` is the commit the translation was reviewed at.

`strings` has a fingerprint for every string the person approved: a short hash of the English text and the translation (`stringFingerprint` in [`shared/translations.ts`](../../../shared/translations.ts)). A string is covered when any check has a fingerprint matching its current English text and translation. When English changes, a new string is added or a translation is edited, its fingerprint no longer matches, so only that string needs another look. The review page then offers just the new and changed strings, and approving them adds their fingerprints to the reviewer's entry. When the same person checks the file again, their fingerprints are merged into their existing entry.

The app doesn't load these files directly. At build time, the [`translation-status`](../../../modules/translation-status.ts) Nuxt module turns them into a small summary (who checked each file and how many strings are pending), and only the review page loads the full file it needs.

These files are written by the [Translation review](../../../.github/workflows/translation-review.yaml) workflow when a maintainer approves a review issue. See [Checking translations](../../../CONTRIBUTING.md#checking-translations).
