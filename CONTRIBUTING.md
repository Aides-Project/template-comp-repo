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
   `oauth-v2` / `oauth-v2.test.mjs`, `sync` / `sync.test.mjs`,
   `groups` / `groups.test.mjs`, `apple` / `apple.test.mjs`,
   `chat` / `chat.test.mjs` and
   `locales` / `localization.test.mjs`. The CLI creator omits those examples.
   When adapting the reading list, copy only its runtime files, keep your
   own manifest ID, and move the contract cases to `test/fixtures/contracts.json`.
   Replace the generated Skill test with checks for your pages and callers.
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
6. Verify that the same reviewed public tools commit supplies the shared
   workflows in `check.yml`, `release.yml` and `showcase.yml`. For official
   projects follow the [showcase checklist](#verify-official-release-records).
   Independent projects leave the official job disabled by its owner guard.

### Create and verify a project with the shared CLI

Use a reviewed checkout that lists `create` and `publication` in
`node "$AIDES_COMPONENT_CLI" --help`. If your pin predates these commands,
keep its package checks and use a separate reviewed tools checkout for the
new commands until all four workflow references move together.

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

## Grouped services

For dedicated service profiles, start with **Grouped sources** in the
reviewed tools’ `specifications/v1/README.md`. Give each source its own
connector, native View, grants and tests. Leave unselected sources off.
Require stable Aides 0.8.3 or later. Check `serviceGroups: 1` and
`ecosystemServices: 2` on both peers alongside the executable capability.
If either marker is missing from `inspect`, stop before installation.
Test only synthetic data until a host, source, publisher and use have
been reviewed. Never send display-only results to a model or another
source. Keep the current compatible installation and disabled operations
on an unsupported upgrade.

### 多来源组件

采用专用服务时，先读已复核工具中 `specifications/v1/README.md` 的
**Grouped sources**。每个来源单独设置连接器、原生页面、授权和测试。
保留用户关闭的来源。最低版本为稳定版 Aides 0.8.3。客户端与服务端
都要支持实际执行能力、`serviceGroups: 1` 和 `ecosystemServices: 2`。
若 `inspect` 缺任一标记，停止安装。宿主、来源、发行方和用途通过审核
前仅用合成数据。仅限展示的结果不得交给模型或其他来源。升级不兼容
时保留现有可用版本和此前关闭的操作。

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
  catalog, the central workflow can create a GitHub Release for display
  and subscriptions. The existing tag supplies its commit and version notes.
  Upload no ZIP or checksum. Check the registry digest, marketplace entry,
  changelog and Release link independently. A display failure can be retried
  without reissuing the package.
- **Independent repositories** keep their own release workflow. With explicit
  approval it verifies the draft ZIP and checksum before publication. Check
  both assets and the source commit. Production Aides installs exclusively from
  the official signed catalog. Use local archives only for isolated development.

## Verify official release records

The **Component release showcase** workflow runs on protected `main` in
public, non-fork `Aides-Project/comp-<id>` repositories. The template itself
is excluded. Restrict the `component-showcase` environment to protected
`main`. The only job calls the reviewed central workflow with a short-lived
repository token. Give it no signing keys, publisher credentials or component
scripts. Keep pull requests and tag pushes out of this workflow.

The shared CLI sets the UTC minute for each ID. When copying the template
on GitHub, run this command and replace only the first field of the cron
expression in `.github/workflows/showcase.yml` with its output.

~~~sh
node -p "Buffer.from(require('./component/component.json').id).reduce((h,b) => (Math.imul(h,31)+b) >>> 0,0) % 60"
~~~

The job is scheduled to check eligible versions every twelve hours.
GitHub [disables scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
after 60 days of inactivity in a public repository. Check the workflow
status and re-enable it in Actions when resuming maintenance.

A registration alone cannot create a record. The central workflow verifies
the repository identity, published signed catalog evidence, package digest
and existing protected tag. It reads version notes from that commit.
When registration changes, review the central workflow revision and update
all four references together.

1. For a retry, select **Actions → Component release showcase → Run workflow**
   on `main`. Leave **apply** unchecked for a preview. Enter one stable
   **version** such as `1.2.0` without the leading `v`, or leave it blank
   to reconcile all verified versions.
2. Check the `showcase-report.json` artifact. Investigate missing evidence or
   conflicts. Preserve hand-written records and drafts. Never create a tag
   or Release manually to fix a failed check.
3. With authorization, repeat the same selection with **apply** checked.
   A run can change up to 100 records. Preview again to confirm no remaining
   changes. Verify Latest, the tag commit, empty asset list and marketplace
   history. A failed reconciliation can be retried independently of signing.
