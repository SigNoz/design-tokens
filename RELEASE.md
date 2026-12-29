# Release

This repo releases `@signozhq/design-tokens` with `shiplog`, the SigNoz changelog tool. It builds `CHANGELOG.md`, the GitHub release notes and the next version from one YAML file per pull request. The shared workflows in `SigNoz/primus.workflows` run it.

## How a release works

1. Open a PR with your change. The PR title must follow [Conventional Commits](#pr-titles).
2. If users can see the change, add a changelog entry to the PR. See [Changelog entries](#changelog-entries).
3. Merge the PR into `main`. The merge does not release anything.
4. When `main` has enough changes for a release, go to Actions → prereleaser → Run workflow. Leave the version empty.
5. The workflow opens a release PR with the title `chore(release): vX.Y.Z`. The PR writes the new section of `CHANGELOG.md`, deletes the entry files and sets the version in `package.json`.
6. Read the notes in the release PR. To change a note, edit its entry file in a PR on `main`. The release PR rebuilds when that PR merges.
7. Approve and merge the release PR. The package is then published. See [After the release PR merges](#after-the-release-pr-merges).

Each entry that merges into `main` rebuilds the open release PR. The ruleset on `main` dismisses the approvals of a PR when its branch changes, so approve the release PR again after a rebuild.

Do not edit the `version` field or `CHANGELOG.md` by hand.

## Changelog entries

A changelog entry is a small YAML file in `.shiplog/`. It holds the note that users read in `CHANGELOG.md` and in the GitHub release.

A PR needs an entry when its title starts with `feat`, `fix`, `perf` or `revert`, or when the title marks a breaking change with `!`. A PR whose title starts with `chore`, `ci`, `test`, `docs`, `refactor`, `style` or `build` needs no entry, but can add one. The `changelog` check on the PR enforces this rule.

To add an entry:

1. Copy `.shiplog/TEMPLATE.yaml` to a new file in `.shiplog/`, such as `.shiplog/tooltip-danger-tokens.yaml`.
2. Fill in the fields. The comments in the template explain each one.
3. Commit the file in the same PR as the change.

Example:

```yaml
change_type: feature
component: tooltip
note: New `tooltip-danger-*` tokens for a tooltip that reports an error.
```

`component` is the token group, the same as the scope of the PR title. Leave `prs` empty. The release PR fills in the PR that added the entry file.

If a `feat` or `fix` PR changes nothing that users can see, add the `skip-changelog` label to it. The check then passes without an entry.

The check does not run on PRs from forks or from Dependabot. If a fork PR needs a note, a maintainer adds the entry in a follow-up PR and sets `prs` to the fork PR, such as `prs: ["#123"]`.

## PR titles

PRs are squash merged, so the PR title becomes the commit message on `main`. Use the token group as the scope:

```
feat(tooltip): add danger tokens
```

To mark a breaking change, add a `!` after the scope, and add an entry with `change_type: breaking`:

```
feat(card)!: remove the legacy card tokens
```

The title type decides whether a PR needs an entry. The entries decide the version and the changelog section.

## Versioning

`shiplog` picks the next version from the pending entries:

| Highest pending entry                 | Bump  | Example         |
| ------------------------------------- | ----- | --------------- |
| `fix`, `improvement` or `deprecation` | patch | `2.8.0 → 2.8.1` |
| `feature`                             | minor | `2.8.0 → 2.9.0` |
| `breaking`                            | major | `2.8.0 → 3.0.0` |

A renamed or removed token is a breaking change, and so is a changed export.

To release a higher version, type it in the `version` field when you run the prereleaser, such as `v3.0.0`. A version below the one that the entries need is refused.

## After the release PR merges

The [`release`](./.github/workflows/release.yml) workflow runs on each push to `main`. When the commit message starts with `chore(release): v`, the workflow does these steps in order:

1. It makes sure that `package.json` holds the version in the commit message, and that the tag `vX.Y.Z` does not exist.
2. It builds the package and publishes it to npm, with provenance.
3. It creates a draft GitHub release with the notes of the version.
4. It publishes the draft release. GitHub then creates the tag `vX.Y.Z` at the release commit.

The workflow holds no npm token. npm accepts the publish because the package has a trusted publisher, which names this repository and the file `release.yml`. Do not rename that file or move the publish to another workflow.

## Dry run of a release

A dry run builds and packs the package of a branch, and publishes nothing. Use it on the release PR before you merge.

1. Go to Actions → release → Run workflow.
2. Select the branch `changelog/release`. This is the branch of the release PR.
3. Keep `mode` at `release-dry-run` and run the workflow.

## Pitfalls

### A second release PR

The prereleaser stops when a release PR is open. Merge or close the open release PR first.

### An entry merges while you merge the release PR

If an entry merges after the last rebuild and before the merge of the release PR, its code ships but its note does not. The `draft` job prints a warning that names the file. The entry stays pending and goes into the next release.

### The `release` workflow fails

Open the failed run and select Re-run failed jobs. A failed publish leaves no draft and no tag. A version that is already on npm is skipped, so a rerun goes on to the draft and the tag.

The prereleaser does not start a new release while the newest version in `CHANGELOG.md` has no tag. If a rerun cannot fix the release, undo it:

1. Revert the release PR commit in a new PR, and add the `skip-changelog` label to it. The revert removes the `CHANGELOG.md` section, resets `package.json` and restores the entries.
2. Fix the problem in a PR on `main`.
3. Run the prereleaser again.

### A PR that edits `CHANGELOG.md`

The `changelog` check fails a PR that edits `CHANGELOG.md` by hand, whatever its title. Only the release PR writes it. A PR that must touch it, such as a revert of a release, needs the `skip-changelog` label.
