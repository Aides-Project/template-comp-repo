# Writing

## Overview

Writing is a sample Aides component for people who want clearer prose.
Its **Edit prose** Skill works on a paragraph you supply in Chat. Review the
result before using it. The Skill cannot edit a file in place.

## Features

- Rephrase a paragraph while preserving the language, meaning and tone.
- Keep quotes, names and numbers intact.
- Describe the main edits, or follow your requested output format.
- Ask for the paragraph if you left it out.

## Getting started

1. Use a disposable Aides debug workspace with the Writing example installed.
2. Add Writing to an Area and enable **Edit prose**.
3. Select the Skill in a Chat in that Area, paste a paragraph and ask for an edit.

## Examples

Try “Tighten this sentence. In the month of May we sent 23 surveys.”

One possible result is “In May we sent 23 surveys.” Check that the edit keeps
the month and count. Ask for just the revised sentence to omit the explanation.

## Requirements

Use Aides 0.5.0 or later with a configured Chat model. This template is a
development example. It has no official catalog listing or separate account.

## Permissions

The Skill needs no file, script or network grants. The selected Chat model
receives the text you send. Use synthetic text when testing.

## Development

Create a repository with **Use this template**. Clone it and follow the
[creator checklist](CONTRIBUTING.md#creator-checklist) before submitting it
for review. Choose one stable ID. An official project with ID
`minute-notes` uses `comp-minute-notes` as the repository name. Set
**About → Description** to one English sentence describing the action and its
object. Read it back from GitHub and keep any accurate human-written description.

Use Node.js 24.12 or later. Check out the exact revision shared by Checks, Release and
Component release showcase. Run these commands from the repository root.

~~~sh
git clone https://github.com/Aides-Project/components.git .aides-tools
git -C .aides-tools checkout --detach "$(awk -F@ '/uses: Aides-Project/{print $2}' .github/workflows/check.yml)"
export AIDES_COMPONENT_CLI="$PWD/.aides-tools/cli/index.mts"
node "$AIDES_COMPONENT_CLI" inspect
node "$AIDES_COMPONENT_CLI" locales
node "$AIDES_COMPONENT_CLI" validate
node "$AIDES_COMPONENT_CLI" test
node --test 'test/**/*.test.{js,mjs,cjs,ts,mts,cts}'
node "$AIDES_COMPONENT_CLI" package
node "$AIDES_COMPONENT_CLI" verify dist/*.zip dist/*.sha256
~~~

The starter produces `dist/writing-1.0.0.zip`. Verify the
[synthetic example](test/fixtures/edit.json) and test installation in an
isolated workspace. Only files under `component/` enter the ZIP.
See the [public specification](https://github.com/Aides-Project/components/tree/62a415fbe88026cf3556d43ffaf778fe7aac7020/specifications/v1)
and the [optional examples](DEVELOPMENT.md) for Views, Widgets, host
operations, OAuth and Apple services. The [reading list example](DEVELOPMENT.md#try-native-chat-cards)
uses a separate package to demonstrate a read-only count and a change that
requires review. It needs chat-aware tools and a compatible debug host.
The [grouped sources guide · 多来源示例](examples/groups/README.md)
uses the same pinned tools to check a public search and a separate project read.

## Contributing

Follow the [contribution and release guide](CONTRIBUTING.md) and
[development checklist](AGENTS.md). Keep this README and the
[changelog](CHANGELOG.md) in the repository root. New copies start with
an empty Unreleased section. Never publish the Writing example.

## License

[MIT](LICENSE). Retain the copyright and permission notice in copies.
