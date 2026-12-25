# Contributing

Read the [development checklist](AGENTS.md), run the [README checks](README.md#development)
and include a synthetic regression case with each change. Describe new
permissions, compatibility and the verified ZIP digest in the pull request.
Keep test accounts, generated archives and credentials out of Git.

## Creator checklist

1. Use **Use this template** for a fresh repository. For an official project
   choose a public, non-fork repository named `Aides-Project/comp-<id>`.
   Match the short ID in `component/component.json`. Keep applicable license
   notices and the pinned workflows. A copied name alone grants no access.
2. Set **About → Description** on GitHub. Write one English sentence about
   what someone can do, such as “Condense meeting notes into action items.”
   Describe the current scope and mention pending availability where relevant.
   Skip badges, versions, keywords and unsupported claims. Keep an accurate
   existing description even when the manifest uses different wording.
3. Start with the [pinned checkout](README.md#development). Replace the
   Writing Skill, manifest, `test/writing.test.mjs`, `test/fixtures/edit.json`
   and sample documentation together. Remove the template-only
   `test/creator.test.mjs`. Keep only the examples you need.
   Remove each unused folder under `examples/` with its matching test.
   The pairs are `host` / `host.test.mjs`, `oauth` / `oauth.test.mjs`,
   `apple` / `apple.test.mjs` and `locales` / `localization.test.mjs`.
   Keep `test/tools.mjs` while any test imports it. Update links in
   `DEVELOPMENT.md` or remove unused instructions.
4. For a scratch runtime run `node "$AIDES_COMPONENT_CLI" init draft my-example`
   in an unused location. Replace its starter and review the manifest before
   moving the contents of `draft/` to `component/`. For each connector add
   synthetic positive and negative cases in `test/fixtures/contracts*.json`.
   Run `node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json`
   for each fixture, substituting the filename.
5. Complete the nine README sections below. The root `CHANGELOG.md` starts
   with an empty `## Unreleased`. Add only your own changes. Keep docs and
   all tests outside `component/`. Inspect and verify the final ZIP, install
   it in a disposable debug workspace, then check bindings and removal.

### Create and verify a project with the shared CLI

Use a reviewed checkout that lists `create` and `publication` in
`node "$AIDES_COMPONENT_CLI" --help`. If your pin predates these commands,
keep its package checks and use a separate reviewed tools checkout for the
new commands until all three workflow references move together.

From a clean template checkout, this alternative creates a local directory.
Choose an unused path. Review the generated files using the checklist above.

~~~sh
node "$AIDES_COMPONENT_CLI" create ../comp-minute-notes minute-notes --template "$PWD" --description "Condense meeting notes into action items."
cd ../comp-minute-notes
node "$AIDES_COMPONENT_CLI" publication check
~~~

When the actual repository exists, use the GitHub CLI to read back its
public About and verify
the owner and repository numeric IDs against the intended repository.
Substitute the real owner and repository below. Retain the values with the
registration request. If Description is blank, fill it in GitHub and repeat
the check. With separate approval to edit repository metadata, the CLI can
fill a blank value with `--apply`. Never put that write permission in CI.

~~~sh
node "$AIDES_COMPONENT_CLI" publication about Aides-Project/comp-minute-notes
~~~

## Write for users

Maintain the English `README.md` with these level-two headings in order.
The marketplace reads the first six sections from the signed version's
source commit. The last three stay on GitHub.

| Heading | What to include |
| --- | --- |
| Overview | Audience, purpose and limits |
| Features | Actual actions and results |
| Getting started | Shortest path in Aides |
| Examples | A concrete request and what to expect |
| Requirements | Aides, devices, accounts and services, or none |
| Permissions | What needs access and why, or none |
| Development | How to build and test from source |
| Contributing | Review process and links |
| License | Applicable license and notices |

Optional translations such as `README.zh-Hans.md` use stable heading IDs,
for example `## 使用入门 {#getting-started}`. In table order these are
`overview`, `features`, `getting-started`, `examples`, `requirements`,
`permissions`, `development`, `contributing` and `license`. Use ordinary
Markdown and safe relative links. Avoid HTML, MDX, scripts and install links.
Keep each document within 256 KiB. Missing translations fall back to English.

## Prepare a release

Keep English notes in `CHANGELOG.md` and optional translated notes in
files such as `CHANGELOG.zh-Hans.md`. Use one heading per version, newest
first. Move changes from Unreleased to the manifest version before tagging.
The following is a format example only.

~~~markdown
# Changelog

## Unreleased

## 1.2.0

### Added

- Group action items by owner.

### Upgrade

- Choose a destination in the Area before saving your first list.
~~~

Use only relevant categories from Added, Improved, Fixed, Changed, Removed,
Security and Upgrade. Explain migrations, permission changes and any action
users must take. Omit dates, download links, install buttons and the minimum
Aides version supplied by the catalog. Run the ordinary publication check
during development and the version check before requesting a tag.

~~~sh
node "$AIDES_COMPONENT_CLI" publication check
version=$(node -p "require('./component/component.json').version")
node "$AIDES_COMPONENT_CLI" publication check --version "$version"
~~~

Use **Actions → Checks → Run workflow** to repeat validation without
publishing. Manual checks cannot replace the required push run.
Protect `main` from force pushes and deletion. Protect `v*` tags against
updates and deletion. Review bypass rights and confirm successful push CI
on the exact main commit. Create the matching `vX.Y.Z` tag only after release
approval. Never move a tag to refresh documentation.

- **Official repositories** run read-only tag validation. Discovery proposes
  candidates for review. A candidate, pending registration or tag cannot enable
  installation. After central approval and public verification of the signed
  catalog, the central publisher can create a GitHub Release for display
  and subscriptions. The existing tag supplies its commit and version notes.
  Upload no ZIP or checksum. Check the registry digest, marketplace entry,
  changelog and Release link independently. A display failure can be retried
  without reissuing the package.
- **Independent repositories** keep their own release workflow. With explicit
  approval it verifies the draft ZIP and checksum before publication. Check
  both assets and the source commit. Production Aides installs exclusively from
  the official signed catalog. Use local archives only for isolated development.
