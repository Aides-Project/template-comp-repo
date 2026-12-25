import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

function workflows(name) {
  const source = readFileSync(new URL('../.github/workflows/' + name + '.yml', import.meta.url), 'utf8')
  const uses = /^\s*uses:\s*Aides-Project\/components\/\.github\/workflows\/(\w+)\.yml@(\S+)/gm
  return Array.from(source.matchAll(uses), ([, workflow, revision]) => ({workflow, revision}))
}

test('Generated repositories check and release with one pinned tools revision', () => {
  const checks = workflows('check')
  assert.equal(checks.length, 1)
  const [{workflow, revision}] = checks
  assert.equal(workflow, 'check')
  assert.match(revision, /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/)
  assert.deepEqual(workflows('release'), [checks[0], {workflow: 'release', revision}])
})

test('Checks can run manually and only independent release jobs can write', () => {
  const read = name => readFileSync(new URL('../.github/workflows/' + name + '.yml', import.meta.url), 'utf8')
  const check = read('check')
  assert.match(check, /workflow_dispatch/)
  assert.match(check, /contents: read/)
  assert.doesNotMatch(check, /write|secrets:/)
  const [official, independent] = read('release').split('  independent:')
  assert.match(official, /github.repository_owner_id == '368857922'/)
  assert.match(official, /contents: read/)
  assert.doesNotMatch(official, /write|secrets:/)
  assert.match(independent, /github.repository_owner_id != '368857922'/)
  assert.match(independent, /contents: write/)
})
