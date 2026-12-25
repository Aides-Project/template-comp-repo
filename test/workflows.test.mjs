import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

function read(name) {
  return readFileSync(new URL('../.github/workflows/' + name + '.yml', import.meta.url), 'utf8')
}

function workflows(name) {
  const source = read(name)
  const uses = /^\s*uses:\s*Aides-Project\/components\/\.github\/workflows\/([\w-]+)\.yml@(\S+)/gm
  return Array.from(source.matchAll(uses), ([, workflow, revision]) => ({workflow, revision}))
}

test('Generated repositories check and release with one pinned tools revision', () => {
  const checks = workflows('check')
  assert.equal(checks.length, 1)
  const [{workflow, revision}] = checks
  assert.equal(workflow, 'check')
  assert.match(revision, /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/)
  assert.deepEqual(workflows('release'), [checks[0], {workflow: 'release', revision}])
  assert.deepEqual(workflows('showcase'), [{workflow: 'showcase-component', revision}])
})

test('Manual checks are read-only and only independent tags can publish archives', () => {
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

test('Only protected official main can invoke the central showcase without running project code', () => {
  const source = read('showcase')
  const [before, job] = source.split('jobs:\n  reconcile:\n')
  assert.match(before, /\npermissions: \{\}\n$/)
  assert.deepEqual([...before.matchAll(/^  (\w+):/gm)].map(([,key]) => key), ['workflow_dispatch','schedule'])
  assert.match(before, /\n    - cron: '(?:[0-9]|[1-5][0-9]) \*\/12 \* \* \*'/)
  assert.match(before, /\n      apply:\n        description: [^\n]+\n        type: boolean\n        default: false\n/)
  assert.equal(job.split('    permissions:')[0].trim().replace(/\s+/g,' '),
    "if: >- github.repository_owner_id == '368857922' && startsWith(github.repository, 'Aides-Project/comp-') && " +
    "github.event.repository.visibility == 'public' && !github.event.repository.fork && " +
    "github.ref == 'refs/heads/main' && github.ref_protected && " +
    "(github.event_name == 'schedule' || github.event_name == 'workflow_dispatch')")
  assert.match(job,/\n    permissions:\n      contents: write\n    uses:/)
  assert.deepEqual([...job.matchAll(/^ {1,4}([\w-]+):/gm)].map(([,key]) => key), ['if','permissions','uses','with'])
  assert.doesNotMatch(source,/secrets:|steps:|checkout|run:|pull_request|push:/)
  assert.deepEqual(job.split('    with:\n')[1]?.trim().split(/\n +/), [
    "apply: ${{ github.event_name == 'schedule' || inputs.apply == true }}",
    "version: ${{ inputs.version || '' }}",
    "limit: '100'"
  ])
})
