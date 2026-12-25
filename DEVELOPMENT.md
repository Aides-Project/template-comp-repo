# Adapt the examples

Follow the [creator checklist](README.md#development) first. Use its pinned
checkout and run commands from the project root. Keep synthetic examples
and their tests outside the runtime package.

## Component languages

Native presentation 4 requires Aides 0.8.0. Keep complete English source messages in
`component/locales/en.json`. Add a canonical language file such as `fr.json`
with the same keys. Missing translations use English. Keep IDs, option values,
paths, operation inputs, and approval details unchanged. Check coverage with
`node .aides-tools/cli/index.mts locales component` with the pinned checkout.


### Try a View and Widget

From a disposable copy with the pinned checkout, run

~~~sh
node .aides-tools/cli/index.mts add component view overview
node .aides-tools/cli/index.mts add component widget summary
cp examples/locales/zh-Hans.json component/locales/
node .aides-tools/cli/index.mts locales component
node .aides-tools/cli/index.mts preview component views/overview.json normal - zh-Hans
node .aides-tools/cli/index.mts preview component widgets/summary.json empty - en
~~~

The generated English file matches [the example](examples/locales/en.json).
The [optional translation](examples/locales/zh-Hans.json) can be partial.
Set AIDES_DESKTOP to an isolated debug executable for offline previews.
The tests use AIDES_COMPONENT_CLI from the [README setup](README.md#development) to repeat generation
and archive verification in a temporary directory.

## Contract checks

Start with the smallest entry. Native presentation 4 and host v1 operations require Aides 0.8.0 or later. Keep dataset versions separate. Consult the caller matrix in the pinned specification. Declare every script read and proposed mutation. Test missing grants, changed records, offline service and revoked access before testing a successful action. Compare both languages and empty, denied and error states. Use the inspected ZIP and checksum in a temporary debug workspace before requesting review.

Use a disposable debug AidesServer and the [isolated developer flow](https://github.com/Aides-Project/components/blob/1e0dbc31301348e69835eaa5a08df7d876e994f8/docs/development.md#reproduce-an-isolated-installation) for ZIP checks. Production uses only the official signed catalog.

### Try a host v1 operation

The [standalone example](examples/host/component/connector/files.json) asks for
read access to a selected directory. The synthetic handle selects one
file. An authorized read produces its handle, name, size, media type, kind
and SHA-256 digest. It does not transfer file contents.
These commands check the declarations offline. They leave the Writing Skill unchanged.

~~~sh
node "$AIDES_COMPONENT_CLI" inspect examples/host/component
node "$AIDES_COMPONENT_CLI" test examples/host/component examples/host/contracts.json
node "$AIDES_COMPONENT_CLI" package examples/host/component dist/host
node "$AIDES_COMPONENT_CLI" verify dist/host/*.zip dist/host/*.sha256
~~~

Expect one file.read operation in hostOperations, one directory resource and
twelve contract cases. Only a View or local Agent with access on the host
can read the file. A real handle must come from a separately authorized
list operation under the same caller, binding and device. This read-only
example does not issue handles. The cases reject other callers, paths,
transfer requests and unexpected output. A valid
contract grants no access. Before using a real handler, match its exact input,
output and profile on the target host. Exercise the live grants and receipts
in isolation. Keep fixtures outside component/. Put your own declarations
under component/connector/, link them in component/component.json and add
test/fixtures/contracts.json for the shared workflow. Replace the starter
tests and remove unused examples when creating your own package.

Keep schemaVersion 1 and set minAidesVersion to at least 0.8.0 for host
operations. Use execution.version 1. The client and server must both advertise
`file` version 1 in `hostCapabilities` for this example. Check every capability
in the installation’s `hostRequirements` and request an upgrade if any are
missing or incompatible. Access still requires a separate grant.
Read the pinned schemas/v1/host.json
and sdk/typescript/index.d.ts before choosing effects, callers and resources.
Official packages with host operations require the current signed catalog.
Preserve older compatible releases for clients that cannot use the new version.

### Choose how to connect

Start with the action, its caller and the resource it needs. If an action
works offline, leave out the connection. For an external service, check the
target host before adding a connector.

| Need | Component author's next step |
| --- | --- |
| One fixed read from an explicit View button | Use the [standard OAuth demo](#try-a-standard-oauth-read) only for a compatible public desktop client with loopback PKCE, one read scope and fixed scalar results. A compatible host can accept a newly reviewed, separately signed profile. |
| A reserved provider, device flow, dynamic registration, Picker, Agent access or writes | Use the dedicated host adapter if available. Its registration, approval scope and distribution environment belong to the host. A new adapter or static client change requires host review and a new build. |
| An existing restricted token, internal connection or app password | Use only the supported native account flow for that service. Keep credentials, login codes and callbacks out of components, tests, logs and model input. |
| A device service | Follow the [Apple example](#try-an-apple-service-offline). Check the chosen device, service availability, signed app eligibility and local system access separately. |

Keep reserved IDs and provider domains out of standard profiles, including
subdomains of the issuer and API. For example, neither `oauth.github` nor
`oauth.githubapp` can provide GitHub access. An older validator may accept
an unfamiliar name. It grants no authority. Never substitute generic HTTP,
a user-supplied client ID or another provider for an unavailable adapter.

Preserve existing bindings. A GitHub App connection requires its own user
approval, installation and selected repositories. Keep authorized PR and
comment operations available independently of Checks for a fine-grained
PAT. Likewise, retain restricted Cloudflare tokens independently of OAuth.
Keep Gmail and Drive human and Agent connections separate for each product.
Never send manual mail reads to an Agent or reuse a Picker from another
connection. Outlook and OneDrive also require independent grants.

When a service is disabled or awaiting approval, explain its availability.
For supported services, direct the user to **Settings → Accounts**. Bind the
selected connection, purpose and resource to the installation and Area.
Respect pause, revocation and a change of account. On a paired device,
complete only the initiating session and leave credentials with the
workspace host. Test missing permissions, an empty resource list, partial
results, network loss and late responses. Check receipts before retrying a
write with an unknown outcome. Report local disconnect and provider-side
revocation separately.

### Try a standard OAuth read

[The optional demo](examples/oauth/component) has a single native View. Its
**Read title** button sends an empty input to the host operation `items`.
Only the projected `title` string reaches the View. Opening the page or
switching languages makes no request. Delete `examples/oauth/` and
`test/oauth.test.mjs` together if you only need the Writing Skill.

Run these offline checks from the repository root after the [README setup](README.md#development).
The pinned tools supply the synthetic service profile and independent source
record. Both stay outside the component ZIP.

~~~sh
demo=examples/oauth/component
fixtures="$(dirname "$AIDES_COMPONENT_CLI")/../conformance/oauth"
node "$AIDES_COMPONENT_CLI" inspect "$demo"
node "$AIDES_COMPONENT_CLI" validate "$demo"
node "$AIDES_COMPONENT_CLI" locales "$demo"
node "$AIDES_COMPONENT_CLI" test "$demo" examples/oauth/contracts.json
node "$AIDES_COMPONENT_CLI" oauth "$fixtures/payload.json" "$demo" "$fixtures/source.json"
node "$AIDES_COMPONENT_CLI" package "$demo" dist/oauth
zip=dist/oauth/demo-1.0.0.zip
node "$AIDES_COMPONENT_CLI" verify "$zip" "$zip.sha256"
node "$AIDES_COMPONENT_CLI" oauth "$fixtures/payload.json" "$zip" "$fixtures/source.json"
node --test test/oauth.test.mjs
~~~

Expect one `oauth.demo` match and ten contract cases. The offline command
checks structure and source agreement only. The [template tests](test/oauth.test.mjs)
also sign the actual ZIP and five profile revisions with a temporary key.
They verify the digest and reject an unknown key and a rollback.

Use `OAuthServiceConnector` and `OAuthServiceOperation` from the checked-out
`sdk/typescript/index.d.ts` for authoring. The test SDK checks caller
eligibility offline. Newer revisions exporting `mockOAuthRead` from
`sdk/testing/index.mts` also simulate an independent projection and a live
grant check before dispatch and delivery. Earlier tools without
this helper explicitly skip that test. To exercise it against a
reviewed tools checkout, set `AIDES_COMPONENT_CLI` to that checkout's absolute
`cli/index.mts` and repeat the block above. Check the test results for a
skip. Both SDK and fixtures come from the selected checkout. Keep workflow
pins unchanged until the reviewed revision is publicly available.

For an end-to-end test, use the
[isolated signed mirror](https://github.com/Aides-Project/components/blob/1e0dbc31301348e69835eaa5a08df7d876e994f8/registry/README.md#exercise-the-oauth-mirror-offline)
with the verified ZIP, a disposable workspace and a simulated provider.
The demo has no live registration. A local import or fork cannot inherit a
trusted installation's access.

Aides 0.8.0 is the format minimum. Both ends also need compatible OAuth
support. Stop if the service is unavailable. Never request a token by hand.
Install from the isolated catalog, connect a test account, bind the
`service` resource to `demo` in one Area and grant the read. Try the button
before granting, after granting and after revocation. Only the middle
attempt should return a title. Check English, Simplified Chinese and the
English fallback. For a new service, follow the
[OAuth profile review](https://github.com/Aides-Project/components/blob/1e0dbc31301348e69835eaa5a08df7d876e994f8/specifications/oauth/v1/README.md)
before adapting the connector.

### Try an Apple service offline

The [lookup example](examples/apple/component) has a single **Look up**
button. Only a click sends `text` to the selected Mac. Enter one word or
phrase of up to 256 UTF-16 units. The View omits `offset` to look up the
whole selection. A selection tool can supply a zero-based UTF-16 offset
inside the original text to detect a term. Never send surrounding text.

The reply contains `source` (always `system`), `term`, `found`, `definition`
and `truncated`. The View labels the first system match and indicates
whether the definition was shortened. A miss returns an empty definition.
Check enabled dictionaries on the selected Mac. Keep the result as plain
text. Do not store or forward system definitions.

~~~sh
demo=examples/apple/component
node "$AIDES_COMPONENT_CLI" inspect "$demo"
node "$AIDES_COMPONENT_CLI" validate "$demo"
node "$AIDES_COMPONENT_CLI" locales "$demo"
node "$AIDES_COMPONENT_CLI" test "$demo" examples/apple/contracts.json
node "$AIDES_COMPONENT_CLI" package "$demo" dist/apple
zip=dist/apple/lookup-example-1.0.1.zip
node "$AIDES_COMPONENT_CLI" verify "$zip" "$zip.sha256"
node --test test/apple.test.mjs
~~~

Expect `hostRequirements` of `{"apple":1}`, one View-only read, 20 cases
and complete English and Simplified Chinese messages. The offline checks
need no device grant. With a compatible debug server and runner, set
`AIDES_DEBUG_SERVER` to the absolute executable path and run
`node .aides-tools/cli/isolated.mts "$zip"` to check installation,
negotiation and removal in a disposable workspace. This command never
looks up a term or requests system access.

Use `.aides-tools/specifications/v1/apple-routes.json` to choose a profile,
operation ID, action and exact effects. Read the Apple service section in
`.aides-tools/docs/development.md` before adapting the example.
Set `minAidesVersion` to at least `0.8.1` for Apple services. Verify the
client and server both support version 1 of `apple`. A specific Mac also
needs the selected service, its own binding and any required system access.

Test the live flow separately with synthetic data. Pick the source and
target in the host. Try the View before granting, after granting, while the
target is offline and after revocation. Changing the language or opening
the page must leave the term unsent. A failed lookup must never send the
term to a cloud service or try another device. Remove `examples/apple/`
and `test/apple.test.mjs` together when unused.
