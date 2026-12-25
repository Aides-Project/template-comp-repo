import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cli, project } from './tools.mjs'

const example = new URL('../examples/oauth/', import.meta.url)
const tools = join(dirname(cli), '..')
const fromTools = path => import(pathToFileURL(join(tools, path)))
const fixtures = join(tools, 'conformance/oauth')
const payload = join(fixtures, 'payload.json')
const source = join(fixtures, 'source.json')
const read = path => JSON.parse(readFileSync(path))

test('The demo reads only on an explicit View action and shows just the title', () => {
  const page = read(new URL('component/views/panel.json', example))
  assert.deepEqual(page.dataSources, [])
  assert.equal(page.actions.length, 1)
  const [action] = page.actions
  assert.equal(action.operation, 'items')
  assert.deepEqual(action.input, {})
  assert.ok(page.layout.some(n => n.type === 'binding'))
  assert.ok(page.layout.some(n => n.type === 'button' && n.action === action.id))
  const result = page.layout.find(n => n.type === 'result' && n.action === action.id)
  assert.deepEqual(result.fields, ['title'])
})

test('The standalone archive has a scoped service read and bilingual View', t => {
  const {run} = project(t, example)
  const info = run(['inspect'])
  assert.equal(info.manifest.minAidesVersion, '0.8.0')
  assert.deepEqual(info.hostRequirements, {service: 1})
  assert.deepEqual(info.hostOperations, [{
    connector: 'demo', operation: 'items', adapter: 'host', version: 1,
    capability: 'service', action: 'read', profile: {id: 'oauth.demo'}
  }])
  assert.deepEqual(info.capabilities, [{
    connector: 'demo', operation: 'items', adapter: 'host', effects: ['read', 'outbound'],
    availability: ['view'], resources: ['resource'], connection: 'demo', destination: 'https://api.example.com'
  }])
  assert.deepEqual(run(['validate']).files.sort(), [
    'component.json', 'connector/demo.json', 'locales/en.json', 'locales/zh-Hans.json', 'views/panel.json'
  ])
  const {locales} = run(['locales'])
  for (const language of ['en', 'zh-Hans']) assert.deepEqual(locales.coverage[language].missing, [])
  assert.deepEqual(locales.unused, [])
  const contracts = run(['test', 'component', 'contracts.json'])
  assert.equal(contracts.cases, 10)
  const archive = join('dist', run(['package']).filename)
  assert.equal(run(['verify', archive, archive + '.sha256']).sha256, contracts.sha256)
})

test('OAuth tooling matches the external registration and rejects a fork or wider access', t => {
  const {dir, run} = project(t, example)
  const archive = join('dist', run(['package']).filename)
  for (const target of ['component', archive]) {
    assert.deepEqual(run(['oauth', payload, target, source]).matches, ['demo'])
  }
  const fork = read(source)
  fork.repositoryID += 1
  writeFileSync(join(dir, 'fork.json'), JSON.stringify(fork))
  assert.equal(run(['oauth', payload, archive, 'fork.json'], 1).field, 'source')
  const path = join(dir, 'component/connector/demo.json')
  const connector = read(path)
  connector.operations[0].availability.push('agent')
  writeFileSync(path, JSON.stringify(connector))
  assert.equal(run(['package'], 1).ok, false)
})

test('The package cannot override registration, target a reserved API or request sensitive fields', t => {
  const {dir, run} = project(t, example)
  const path = join(dir, 'component/connector/demo.json')
  const original = read(path)
  function reject(change, field) {
    const connector = structuredClone(original)
    change(connector.connections[0], connector.operations[0])
    writeFileSync(path, JSON.stringify(connector))
    assert.equal(run(['package'], 1).field, 'connector/demo.json#/' + field)
  }
  reject(connection => connection.origin = 'https://api.github.com', 'connections/0/origin')
  reject((_, op) => op.execution.profile.clientID = 'override', 'operations/0/execution/profile')
  reject((_, op) => {
    op.output.properties.access_token = {type: 'string'}
    op.output.required.push('access_token')
  }, 'operations/0/output')
})

test('The CLI rejects reserved issuers and IDs and checks the ZIP origin and projection', t => {
  const {dir, run} = project(t, example)
  const archive = join('dist', run(['package']).filename)
  function reject(change, field) {
    const snapshot = read(payload)
    change(snapshot.profiles[0])
    writeFileSync(join(dir, 'altered.json'), JSON.stringify(snapshot))
    assert.equal(run(['oauth', 'altered.json', archive, source], 1).field, field)
  }
  reject(profile => {
    profile.issuer = 'https://accounts.google.com'
    for (const key of ['authorizationURL', 'tokenURL', 'revocationURL']) {
      profile[key] = profile.issuer + new URL(profile[key]).pathname
    }
  }, 'payload/profiles/0/issuer')
  reject(profile => Object.assign(profile, {
    id: 'github', entry: 'github', declaration: 'github', callbackPath: '/oauth/github'
  }), 'payload/profiles/0/id')
  reject(profile => profile.origin = 'https://other.example.com', 'profile/entry')
  reject(profile => profile.read.fields.push('summary'), 'profile/read')
})

test('The SDK permits the View as the only caller', async () => {
  const {eligible} = await fromTools('sdk/testing/eligibility.mts')
  const connector = read(new URL('component/connector/demo.json', example))
  for (const {caller} of read(new URL('contracts.json', example))) {
    assert.equal(eligible(connector.operations[0], caller), caller === 'view')
  }
})

test('The offline host rejects reserved profiles, missing grants and late replies', async t => {
  const {mockOAuthRead} = await fromTools('sdk/testing/index.mts')
  if (mockOAuthRead === undefined) return t.skip('The selected SDK predates mockOAuthRead.')
  const connector = read(new URL('component/connector/demo.json', example))
  const cases = read(new URL('contracts.json', example))
  const [profile] = read(payload).profiles
  let active = false
  const fixture = {
    entry: profile.entry, origin: profile.origin, operation: profile.read.operation,
    projection: {title: 'Sample'}, active: () => active
  }
  const reserved = structuredClone(connector)
  reserved.connections[0].id = reserved.operations[0].connection = 'githubapp'
  reserved.operations[0].execution.profile.id = 'oauth.githubapp'
  assert.throws(() => mockOAuthRead(reserved, {...fixture, entry: 'githubapp'}), /fixture/)

  const {read: invoke, calls} = mockOAuthRead(connector, fixture)
  assert.throws(() => invoke('view', {}), /denied/)
  active = true
  for (const {caller, input, output} of cases) {
    if (!output) assert.throws(() => invoke(caller, input), /denied/)
  }
  assert.deepEqual(calls, [])
  assert.deepEqual(invoke('view', {}), {title: 'Sample'})
  active = false
  assert.throws(() => invoke('view', {}), /denied/)
  assert.deepEqual(calls, ['items'])

  let checks = 0
  const late = mockOAuthRead(connector, {...fixture, active: () => ++checks === 1})
  assert.throws(() => late.read('view', {}), /denied/)
  assert.deepEqual(late.calls, ['items'])
})

test('The isolated catalog signs the exact demo ZIP and rejects a stale registration', async t => {
  const {dir, run} = project(t, example)
  const pkg = run(['package'])
  const archive = join('dist', pkg.filename)
  const verified = run(['verify', archive, archive + '.sha256'])
  execFileSync(process.execPath, [
    join(tools, 'registry/oauth-mirror.mts'), payload, source, archive, 'mirror', '--series'
  ], {cwd: dir})
  const load = file => readFileSync(join(dir, 'mirror', file))
  const keys = JSON.parse(load('keys.json'))
  const {verify, packagePath} = await fromTools('registry/verify.mts')
  const {verifyOAuth} = await fromTools('registry/oauth.mts')
  const [entry] = verify(load('v2/index.json'), keys, undefined, Date.now(), 2).payload.entries
  assert.equal(entry.digest, verified.sha256)
  assert.deepEqual(load(packagePath(entry)), readFileSync(join(dir, archive)))
  const snapshots = [1, 2, 3, 4, 5].map(i => load('oauth/v1/snapshots/' + i + '.json'))
  const profiles = snapshots.map((file, i) => verifyOAuth(file, keys, snapshots[i - 1]).payload.profiles[0])
  const [original, renamed, reduced, withdrawn, restored] = profiles
  assert.notEqual(renamed.name, original.name)
  assert.notEqual(reduced.scopes.read, original.scopes.read)
  assert.equal(withdrawn.status, 'withdrawn')
  assert.deepEqual(restored, {...original, revision: 5})
  assert.throws(() => verifyOAuth(snapshots[0], {}), /unknown key/)
  assert.throws(() => verifyOAuth(snapshots[0], keys, snapshots[3]), /rollback/)
})
