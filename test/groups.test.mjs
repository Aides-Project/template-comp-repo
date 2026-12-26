import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {cpSync, existsSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {test} from 'node:test'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {cli, project} from './tools.mjs'

const template = fileURLToPath(new URL('../', import.meta.url))
const example = join(template, 'examples/groups')
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const sample = path => read(join(example, 'component', path))
const required = {service: 1, ecosystemServices: 2, serviceGroups: 1}
const tools = dirname(dirname(cli))
const sdk = join(tools, 'sdk/testing/service-groups.mts')
const candidate = {skip: existsSync(sdk) ? false : 'Repeat with matching grouped service tools and SDK.'}

test('Each page reads only its own source on a user action and exposes no Chat path', () => {
  const manifest = sample('component.json')
  assert.equal(manifest.minAidesVersion, '0.8.3')
  for (const key of ['skills', 'widgets', 'hostRequirements']) assert.ok(!(key in manifest))
  assert.deepEqual(manifest.connectors.map(c => c.id), ['wikipedia', 'asana'])
  assert.equal(manifest.views.length, 2)
  for (const [index, source] of manifest.connectors.entries()) {
    const entry = manifest.views[index]
    assert.deepEqual(entry.requires, ['connector:' + source.id])
    assert.ok(!entry.optionalRequires)
    const page = sample(entry.entry)
    assert.deepEqual(page.dataSources, [])
    assert.ok(!page.chat && !page.navigation)
    const connector = sample(source.entry)
    assert.equal(connector.operations.length, 1)
    const [op] = connector.operations
    assert.deepEqual(op.availability, ['view'])
    assert.deepEqual(op.effects, ['read', 'outbound'])
    assert.deepEqual(op.execution, {adapter:'host', version:1, capability:'service', action:'read', profile:{id:source.id}})
    assert.equal(page.actions.length, 1)
    assert.equal(page.actions[0].operation, op.id)
    assert.equal(page.layout.find(n => n.type === 'button').action, page.actions[0].id)
    const rows = page.layout.find(n => n.itemsKey === 'items')
    if (source.id === 'wikipedia') {
      assert.equal(op.id, 'search')
      assert.ok(!connector.connections && !connector.resources && !op.connection && !op.resources)
      assert.deepEqual(page.actions[0].input, {language:'$state.language', query:'$state.query'})
      assert.deepEqual(rows.fields, ['title', 'url'])
    } else {
      assert.equal(op.id, 'sections')
      assert.deepEqual(connector.connections, [{id:'asana', origin:'https://app.asana.com'}])
      assert.deepEqual(connector.resources, [{id:'project', type:'resource'}])
      assert.equal(op.connection, 'asana')
      assert.deepEqual(op.resources, ['project'])
      assert.deepEqual(page.actions[0].input, {resource:'$state.resource'})
      assert.equal(page.state.resource, '')
      assert.deepEqual(rows.fields, ['title'])
    }
  }
})

test('An older CLI can parse these reads without negotiating the group protocol', t => {
  const {run} = project(t, example)
  const {hostRequirements} = run(['inspect'])
  if (!existsSync(sdk)) {
    assert.equal(hostRequirements.serviceGroups, undefined)
    t.diagnostic('Missing group negotiation. Do not install or release with these tools.')
  } else {
    assert.deepEqual(hostRequirements, required)
  }
})

test('The SDK rejects mismatched profiles, origins, callers and resource slots', candidate, async () => {
  const {serviceGroupConnectorIssue: issue} = await import(pathToFileURL(join(tools, 'sdk/testing/index.mts')))
  function check(id, mutate) {
    const source = sample('connector/' + id + '.json')
    assert.equal(issue(source, id), undefined)
    mutate(source, source.operations[0])
    assert.ok(issue(source, id))
  }
  check('wikipedia', c => c.connections = [{id:'asana', origin:'https://app.asana.com'}])
  check('wikipedia', (_, op) => op.execution.profile.id = 'oauth.v2.wikipedia')
  check('asana', c => c.connections[0].origin = 'https://app.asana.com.invalid')
  check('asana', (_, op) => op.execution.profile.id = 'wikipedia')
  check('asana', (_, op) => op.connection = 'other')
  check('asana', (_, op) => op.resources = ['other'])
  check('asana', (_, op) => op.availability.push('agent'))
})

test('Neither protocol marker can execute, and missing or incompatible peers block activation', candidate, async t => {
  const {dir, run} = project(t, example)
  const {checkServer, planRead} = await import(pathToFileURL(join(tools, 'cli/lib/isolated.mts')))
  const {folder} = await import(pathToFileURL(join(tools, 'cli/lib/archive.mts')))
  const {validate} = await import(pathToFileURL(join(tools, 'cli/lib/validator.mts')))
  const files = folder(join(dir, 'component'))
  const pkg = {...validate(files), files}
  checkServer({hostCapabilities: required}, required)
  for (const key of Object.keys(required)) {
    const hostCapabilities = {...required}
    delete hostCapabilities[key]
    assert.throws(() => checkServer({hostCapabilities}, required), new RegExp(key))
    hostCapabilities[key] = required[key] + 1
    assert.throws(() => checkServer({hostCapabilities}, required), new RegExp(key))
  }
  for (const [page, connector, operation] of [['articles','wikipedia','search'], ['sections','asana','sections']]) {
    assert.throws(() => planRead(pkg, {page, connector, operation}), /Only local/)
  }
  for (const capability of ['serviceGroups', 'ecosystemServices']) {
    const file = 'connector/asana.json'
    const source = sample(file)
    source.operations[0].execution.capability = capability
    writeFileSync(join(dir, 'component', file), JSON.stringify(source))
    assert.match(run(['package'], 1).field, /execution/)
    writeFileSync(join(dir, 'component', file), JSON.stringify(sample(file)))
  }
  writeFileSync(join(dir, 'component/component.json'), JSON.stringify({...pkg.manifest, minAidesVersion:'0.8.2'}))
  assert.match(run(['package'], 1).field, /execution/)
})

test('Create a clean project, substitute the example, compare builds and verify the archive', candidate, t => {
  const {dir, run} = project(t, example)
  const id = 'independent-reads'
  const root = join(dir, 'comp-' + id)
  const runtime = join(root, 'component')
  const manifest = sample('component.json')
  run(['create', root, id, '--template', template, '--description', manifest.description])
  assert.ok(!existsSync(join(root, 'examples')))
  const policy = readFileSync(join(root, 'CONTRIBUTING.md'), 'utf8')
  for (const section of ['Grouped services', '多来源组件', 'serviceGroups: 1', 'ecosystemServices: 2']) {
    assert.ok(policy.includes(section))
  }
  assert.deepEqual(run(['inspect', runtime]).capabilities, [])
  assert.equal(read(join(runtime, 'component.json')).skills.length, 1)
  renameSync(runtime, join(dir, 'original-skill'))
  cpSync(join(dir, 'component'), runtime, {recursive:true})
  writeFileSync(join(runtime, 'component.json'), JSON.stringify({...manifest, id}))
  const info = run(['inspect', runtime])
  assert.deepEqual(info.hostRequirements, required)
  assert.deepEqual(run(['validate', runtime]).files.sort(), [
    'component.json', 'connector/asana.json', 'connector/wikipedia.json',
    'locales/en.json', 'locales/zh-Hans.json', 'views/articles.json', 'views/sections.json'
  ])
  const {locales} = run(['locales', runtime])
  assert.deepEqual(locales.unused, [])
  for (const lang of ['en', 'zh-Hans']) assert.deepEqual(locales.coverage[lang].missing, [])
  const {cases, sha256} = run(['test', runtime, 'contracts.json'])
  assert.equal(cases, 27)
  const built = run(['package', runtime, 'first'])
  for (const destination of ['first', 'second']) {
    if (destination === 'second') assert.deepEqual(run(['package', runtime, destination]), built)
    const archive = join(destination, built.filename)
    assert.equal(run(['verify', archive, archive + '.sha256']).sha256, sha256)
    assert.deepEqual(run(['inspect', archive]), info)
  }
  assert.deepEqual(readFileSync(join(dir, 'first', built.filename)), readFileSync(join(dir, 'second', built.filename)))
  t.diagnostic(built.filename + ' ' + sha256)
  if (process.env.AIDES_DEBUG_SERVER) {
    const output = execFileSync(process.execPath, [join(tools, 'cli/isolated.mts'), join('first', built.filename)],
      {cwd:dir, encoding:'utf8'})
    const result = JSON.parse(output)
    assert.deepEqual(result, {id, verified:true, hostRequirements:required, updated:false, retained:false, uninstalled:true})
    t.diagnostic(JSON.stringify(result))
  }
})
