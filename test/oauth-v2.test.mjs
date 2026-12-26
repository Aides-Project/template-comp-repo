import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { test } from 'node:test'
import { cli, project } from './tools.mjs'

const template = fileURLToPath(new URL('../', import.meta.url))
const example = join(template, 'examples/oauth-v2')
const tools = join(dirname(cli), '..')
const fixtures = join(tools, 'conformance/oauth')
const payload = join(fixtures, 'v2/payload.json')
const source = join(fixtures, 'source.json')
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const checked = {skip: existsSync(payload) ? false : 'Select reviewed tools with conformance/oauth/v2.'}

test('The optional table requires explicit View actions for reading and editing', () => {
  const page = read(join(example, 'component/views/panel.json'))
  const {operations} = read(join(example, 'component/connector/demo.json'))
  assert.deepEqual(page.dataSources, [])
  assert.deepEqual(page.actions.map(a => [a.operation, a.input]), [
    ['items', {limit: 10}], ['rename', {id: '$state.item', title: '$state.title'}]
  ])
  assert.deepEqual(operations.map(op => [op.id, op.effects, op.availability]), [
    ['items', ['read', 'outbound'], ['view']], ['rename', ['update', 'outbound'], ['view']]
  ])
  for (const op of operations) {
    assert.deepEqual(op.execution.profile, {id: 'oauth.v2.demo'})
    assert.deepEqual(op.resources, ['service'])
  }
})

test('A generated project keeps the starter unprivileged until explicit replacement', checked, t => {
  const {dir, run} = project(t, example)
  const root = join(dir, 'comp-demo')
  const runtime = join(root, 'component')
  const manifest = read(join(dir, 'component/component.json'))
  run(['create', root, 'demo', '--template', template, '--description', manifest.description])
  assert.deepEqual(run(['inspect', runtime]).capabilities, [])
  assert.ok(!existsSync(join(root, 'examples')))
  renameSync(runtime, join(dir, 'original'))
  cpSync(join(dir, 'component'), runtime, {recursive: true})
  const inspected = run(['inspect', runtime])
  assert.deepEqual(inspected.hostRequirements, {service: 1, ecosystemServices: 2})
  assert.deepEqual(run(['validate', runtime]).files.sort(), [
    'component.json', 'connector/demo.json', 'locales/en.json', 'locales/zh-Hans.json', 'views/panel.json'
  ])
  const {locales} = run(['locales', runtime])
  assert.deepEqual(locales.unused, [])
  for (const language of ['en', 'zh-Hans']) assert.deepEqual(locales.coverage[language].missing, [])
  const {cases, sha256} = run(['test', runtime, 'contracts.json'])
  assert.equal(cases, 19)
  const zip = join('dist', run(['package', runtime, 'dist']).filename)
  assert.equal(run(['verify', zip, zip + '.sha256']).sha256, sha256)
  assert.equal(run(['package', runtime, 'repeat']).sha256, sha256)
  for (const target of [runtime, zip]) {
    assert.deepEqual(run(['oauth', payload, target, source]).matches, ['demo'])
    assert.equal(run(['oauth', join(fixtures, 'payload.json'), target, source], 1).code, 'oauth')
  }
  writeFileSync(join(runtime, 'component.json'), JSON.stringify({...manifest, minAidesVersion: '0.8.2'}))
  assert.equal(run(['package', runtime], 1).code, 'version')
})

test('A table cannot inherit a fork, alter a signed route or select extra uses', checked, async t => {
  const {dir, run} = project(t, example)
  const archive = join('dist', run(['package']).filename)
  const fork = {...read(source), repositoryID: read(source).repositoryID + 1}
  writeFileSync(join(dir, 'fork.json'), JSON.stringify(fork))
  assert.equal(run(['oauth', payload, archive, 'fork.json'], 1).field, 'source')
  const {parseOAuthSnapshot} = await import(pathToFileURL(join(tools, 'sdk/testing/index.mts')))
  const snapshot = parseOAuthSnapshot(readFileSync(payload, 'utf8'))
  assert.deepEqual(snapshot.profiles[0].actions.map(a => [a.operation, a.uses]), [
    ['items', ['display', 'localModel']], ['rename', ['display']]
  ])
  for (const patch of [{uses: []}, {uses: ['unknown']}, {method: 'DELETE'}, {headers: {}}]) {
    const altered = structuredClone(snapshot)
    Object.assign(altered.profiles[0].actions[0], patch)
    assert.throws(() => parseOAuthSnapshot(JSON.stringify(altered)), {code: 'oauth'})
  }
  const path = join(dir, 'component/connector/demo.json')
  const original = read(path)
  for (const patch of [{uses: ['cloudModel']}, {path: '/other'}, {clientID: 'replacement'}]) {
    const connector = structuredClone(original)
    Object.assign(connector.operations[0].execution.profile, patch)
    writeFileSync(path, JSON.stringify(connector))
    assert.match(run(['package'], 1).field, /execution\/profile/)
  }
  original.operations[1].availability.push('agent')
  writeFileSync(path, JSON.stringify(original))
  assert.equal(run(['oauth', payload, 'component', source], 1).code, 'oauth')
})

test('A signed offline v2 mirror can withdraw the table and rejects rollback', checked, async t => {
  const {dir, run} = project(t, example)
  const zip = join('dist', run(['package']).filename)
  execFileSync(process.execPath, [
    join(tools, 'registry/oauth-mirror.mts'), payload, source, zip, 'mirror', '--series'
  ], {cwd: dir})
  const {verifyOAuth} = await import(pathToFileURL(join(tools, 'registry/oauth.mts')))
  const keys = read(join(dir, 'mirror/keys.json'))
  const revisions = [1, 2, 3, 4, 5].map(n => readFileSync(join(dir, 'mirror/oauth/v1/snapshots', n+'.json')))
  const profiles = revisions.map((bytes, i) => {
    const {payload} = verifyOAuth(bytes, keys, revisions[i-1])
    assert.equal(payload.schemaVersion, 2)
    return payload.profiles[0]
  })
  assert.equal(profiles[3].status, 'withdrawn')
  assert.deepEqual(profiles[4], {...profiles[0], revision: 5})
  assert.throws(() => verifyOAuth(revisions[0], keys, revisions[3]), /rollback/)
})

test('Reviewed action purposes stay independent of callers and are never added by the ZIP', checked, async () => {
  const {parseOAuthSnapshot} = await import(pathToFileURL(join(tools, 'sdk/testing/index.mts')))
  const draft = read(payload)
  const row = draft.profiles[0].actions[0]
  const parse = () => parseOAuthSnapshot(JSON.stringify(draft)).profiles[0].actions[0]
  // Exercise the build-time grammar only. No modified draft is installed or signed.
  row.callers = ['view']
  for (const purpose of ['display', 'localModel', 'cloudModel', 'storage', 'index', 'vector', 'automation']) {
    row.uses = purpose === 'display' ? ['display'] : ['display', purpose]
    assert.deepEqual(parse().uses, row.uses)
    row.uses = [purpose, purpose]
    assert.throws(parse, {code: 'oauth'})
    if (purpose !== 'display') {
      row.uses = [purpose]
      assert.throws(parse, {code: 'oauth'})
    }
  }
  row.callers = ['agent']
  row.uses = ['display', 'storage', 'index', 'vector', 'automation']
  assert.throws(parse, {code: 'oauth'})
  for (const model of ['localModel', 'cloudModel']) {
    row.uses = ['display', model]
    assert.deepEqual(parse().uses, row.uses)
  }
})
