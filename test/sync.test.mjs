import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { cli, project } from './tools.mjs'

const example = new URL('../examples/sync/', import.meta.url)
const read = path => JSON.parse(readFileSync(new URL('component/' + path, example), 'utf8'))
const checked = {skip: existsSync(join(dirname(cli), 'lib/ecosystem.mts')) ? false : 'Select tools with ecosystemServices support.'}

test('The View can request only the last completed inventory, never a refresh or model search', () => {
  const {views} = read('component.json')
  assert.deepEqual(views[0].requires, ['connector:readwise'])
  const page = read(views[0].entry)
  assert.deepEqual(page.dataSources, [])
  assert.deepEqual(page.actions.map(a => a.operation), ['syncstatus'])
  assert.deepEqual(page.layout.find(c => c.type === 'result').fields, ['status', 'count', 'asOf'])
  const {operations} = read('connector/readwise.json')
  assert.deepEqual(operations.map(op => [op.id, op.execution.capability, op.availability]), [
    ['refresh', 'sync', ['automation']], ['syncstatus', 'service', ['view']]
  ])
  const agent = read('connector/readwiseagent.json')
  assert.deepEqual(agent.connections, [{id: 'readwiseagent', origin: 'https://mcp2.readwise.io'}])
  const [search] = agent.operations
  assert.deepEqual(search.availability, ['agent'])
  assert.deepEqual(search.execution.profile, {id: 'readwiseagent'})
  assert.equal(search.connection, 'readwiseagent')
  assert.deepEqual(Object.keys(search.input.properties), ['query'])
  assert.equal(search.input.additionalProperties, false)
})

test('Both transports require the service marker and a separate caller contract', checked, async t => {
  const {run} = project(t, example)
  const {hostRequirements, capabilities} = run(['inspect'])
  assert.deepEqual(hostRequirements, {sync: 1, service: 1, ecosystemServices: 2})
  assert.deepEqual(capabilities.map(c => [c.operation, c.connection, c.effects]), [
    ['refresh', 'readwise', ['read', 'outbound']],
    ['syncstatus', 'readwise', ['read', 'outbound']],
    ['mcpsearch', 'readwiseagent', ['read', 'outbound']]
  ])
  const {checkServer} = await import(pathToFileURL(join(dirname(cli), 'lib/isolated.mts')))
  checkServer({hostCapabilities: hostRequirements}, hostRequirements)
  for (const key of Object.keys(hostRequirements)) {
    const hostCapabilities = {...hostRequirements}
    delete hostCapabilities[key]
    assert.throws(() => checkServer({hostCapabilities}, hostRequirements), new RegExp(key))
  }
  assert.deepEqual(run(['validate']).files.sort(), [
    'component.json', 'connector/readwise.json', 'connector/readwiseagent.json',
    'locales/en.json', 'locales/zh-Hans.json', 'views/inventory.json'
  ])
  const {locales} = run(['locales'])
  assert.deepEqual(locales.unused, [])
  for (const lang of ['en', 'zh-Hans']) assert.deepEqual(locales.coverage[lang].missing, [])
  const {cases, sha256} = run(['test', 'component', 'contracts.json'])
  assert.equal(cases, 24)
  const archive = join('dist', run(['package']).filename)
  assert.equal(run(['verify', archive, archive + '.sha256']).sha256, sha256)
  assert.equal(run(['package', 'component', 'repeat']).sha256, sha256)
})

test('Reject caller escalation, package-selected tools and old host versions', checked, t => {
  const {dir, run} = project(t, example)
  function reject(file, change, expected) {
    const path = join(dir, 'component', file)
    const data = read(file)
    change(data)
    writeFileSync(path, JSON.stringify(data))
    assert.match(run(['package'], 1).field, expected)
    writeFileSync(path, JSON.stringify(read(file)))
  }
  reject('connector/readwise.json', c => c.operations[0].availability.push('script'), /availability/)
  reject('connector/readwiseagent.json', c => c.operations[0].execution.profile.tool = 'other', /profile/)
  reject('component.json', m => m.minAidesVersion = '0.8.2', /operations.0.execution$/)
})
