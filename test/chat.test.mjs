import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { project } from './tools.mjs'

const example = new URL('../examples/chat/', import.meta.url)
const template = fileURLToPath(new URL('../', import.meta.url))
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const sample = path => read(new URL('component/' + path, example))
const view = 'views/reading.json'
const widget = 'widgets/count.json'
const books = 'connector/books.json'
const supportsChat = run => run(['--help']).usage.some(line => line.includes('--chat-entry'))

test('The optional cards reuse native controls without adding writers to the Skill or Widget', () => {
  const starter = read(join(template, 'component/component.json'))
  assert.equal(starter.skills.length, 1)
  for (const key of ['connectors', 'views', 'widgets']) assert.ok(!(key in starter))
  const {operations} = sample(books)
  assert.deepEqual(operations.map(op => [op.id, op.effects, op.availability]), [
    ['count', ['read'], ['widget', 'agent']],
    ['list', ['read'], ['view', 'agent']],
    ['save', ['create', 'update'], ['view']]
  ])
  const count = sample(widget)
  assert.deepEqual(count.chat, [{
    mode: 'summary', connector: 'books', operation: 'count', layout: 'text', fields: ['total']
  }])
  assert.equal(count.target, 'reading')
  assert.ok(!count.actions)
  const reading = sample(view)
  assert.deepEqual(reading.chat, [{
    mode: 'summary', connector: 'books', operation: 'list', layout: 'list',
    fields: ['items.title', 'items.status'], action: 'edit'
  }])
  const table = reading.layout.find(node => node.type === 'table')
  const [source] = reading.dataSources
  assert.equal(table.source, source.id)
  assert.equal(source.operation, reading.chat[0].operation)
  const [title, status, button] = table.children
  assert.equal(title.initialField, 'title')
  assert.equal(status.initialField, 'status')
  assert.equal(status.type, 'segmented')
  assert.deepEqual(status.options, ['open', 'done'])
  const editor = reading.actions.find(action => action.id === reading.chat[0].action)
  assert.equal(button.action, editor.id)
  assert.equal(editor.operation, 'save')
  assert.deepEqual(editor.input, {
    revision: '$data.' + source.id + '.revision',
    records: [{id: '$row.id', version: '$row.version', title: '$state.' + title.id, status: '$state.' + status.id}]
  })
  for (const name of ['view', 'widget']) {
    const fixture = read(new URL('read-' + name + '.json', example))
    const {dataSources, chat} = name === 'view' ? reading : count
    assert.equal(fixture.operation, chat[0].operation)
    assert.deepEqual(fixture.input, dataSources[0].input ?? {})
  }
})

test('Check CLI compatibility before substituting the bilingual example in a fresh project', t => {
  const {dir, run} = project(t, example)
  if (!supportsChat(run)) {
    // The previous tools must reject the new field, never package it silently.
    const failure = run(['package'], 1)
    assert.match(failure.field, /#\/chat$/)
    t.diagnostic('Pre-chat CLI rejected the example. Repeat with a chat-aware revision for the full workflow.')
    return
  }
  const id = 'book-shelf'
  const root = join(dir, 'comp-' + id)
  const runtime = join(root, 'component')
  const description = sample('component.json').description
  const generated = run(['create', root, id, '--template', template, '--description', description])
  assert.ok(!existsSync(join(root, 'examples')))
  assert.ok(readFileSync(join(root, 'AGENTS.md'), 'utf8').includes('chatSummary'))
  assert.equal(run(['inspect', runtime]).chatPages, undefined)
  const initial = read(join(runtime, 'component.json'))
  assert.equal(initial.id, id)
  assert.equal(initial.description, description)
  assert.equal(initial.skills.length, 1)
  run(['add', runtime, 'view', 'welcome', '--chat-entry'])
  const entry = run(['inspect', runtime])
  assert.deepEqual(entry.chatPages, ['views/welcome.json'])
  assert.deepEqual(entry.capabilities, [])
  assert.deepEqual(read(join(runtime, 'views/welcome.json')).chat, [{mode: 'entry'}])
  const workflow = readFileSync(join(root, '.github/workflows/check.yml'), 'utf8')
  assert.ok(workflow.includes('@' + generated.workflow))

  // Neither the generated starter nor this fixture is a release candidate.
  renameSync(runtime, join(dir, 'original-skill'))
  cpSync(join(dir, 'component'), runtime, {recursive: true})
  writeFileSync(join(runtime, 'component.json'), JSON.stringify({...sample('component.json'), id}))
  const inspect = run(['inspect', runtime])
  assert.equal(inspect.manifest.minAidesVersion, '0.8.3')
  assert.deepEqual(inspect.hostRequirements, {chatSummary: 1})
  assert.deepEqual(inspect.chatPages, [view, widget])
  assert.deepEqual(run(['validate', runtime]).files.sort(), [
    'component.json', books, 'locales/en.json', 'locales/zh-Hans.json', view, widget
  ])
  const {locales} = run(['locales', runtime])
  assert.deepEqual(locales.unused, [])
  for (const lang of ['en', 'zh-Hans']) assert.deepEqual(locales.coverage[lang].missing, [])
  const contracts = run(['test', runtime, 'contracts.json'])
  assert.equal(contracts.cases, 16)
  const dist = join(root, 'dist')
  const output = run(['package', runtime, dist])
  const archive = join(dist, output.filename)
  const verified = run(['verify', archive, archive + '.sha256'])
  assert.equal(verified.id, id)
  assert.equal(verified.sha256, contracts.sha256)
  assert.deepEqual(verified.locales, locales)
})

test('Reject unreviewed triggers, stale hosts, missing fields and cross-caller actions', t => {
  const {dir, run} = project(t, example)
  if (!supportsChat(run)) return t.skip('Use tools with --chat-entry for declaration checks.')
  function reject(file, change, expected) {
    const path = join(dir, 'component', file)
    const value = sample(file)
    change(value)
    writeFileSync(path, JSON.stringify(value))
    assert.match(run(['package'], 1).field, expected)
    writeFileSync(path, JSON.stringify(sample(file)))
  }
  reject('component.json', m => m.minAidesVersion = '0.8.2', /#\/chat$/)
  reject(view, p => p.chat[0].fields.push('items.secret'), /chat\/0\/fields/)
  reject(view, p => p.chat[0].operation = 'save', /chat\/0\/operation/)
  reject(view, p => p.chat[0].action = 'unknown', /chat\/0\/action/)
  reject(view, p => p.chat[0].onOpen = 'save', /chat\/0\/onOpen/)
  reject(view, p => p.chat[0].mode = 'temporary', /chat\/0/)
  reject(widget, p => p.chat[0].action = 'edit', /chat\/0\/action/)
  reject(books, c => c.operations.find(op => op.id === 'list').availability = ['view'], /chat\/0\/operation/)
  reject('locales/en.json', en => delete en['field.status'], /field.status/)
})
