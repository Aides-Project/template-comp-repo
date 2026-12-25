import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cli } from './tools.mjs'

test('A clean CLI project requires its own version notes and builds a verified ZIP', t => {
  const template = fileURLToPath(new URL('../', import.meta.url))
  const tmp = mkdtempSync(join(tmpdir(), 'aides-creator-'))
  t.after(() => rmSync(tmp, {recursive:true, force:true}))
  const id = 'minute-notes'
  const root = join(tmp, 'comp-' + id)
  const summary = 'Condense meeting notes into action items.'
  const read = file => readFileSync(join(root, file), 'utf8')
  function run(cwd, args, status = 0) {
    const result = spawnSync(process.execPath, [cli, ...args, '--json'], {cwd, encoding:'utf8'})
    assert.equal(result.status, status, result.stderr || result.stdout)
    return JSON.parse(status ? result.stderr : result.stdout)
  }
  if (!run(template, ['--help']).usage.some(line => line.startsWith('create '))) {
    return t.skip('The selected CLI predates the project creator.')
  }

  run(tmp, ['create', root, id, '--template', template, '--description', summary])
  assert.equal(read('CHANGELOG.md').trim(), '# Changelog\n\n## Unreleased')
  assert.ok(read('README.md').includes(summary))
  for (const name of ['check', 'release']) {
    const path = '.github/workflows/' + name + '.yml'
    assert.equal(read(path), readFileSync(join(template, path), 'utf8'))
  }
  const caller = '.github/workflows/showcase.yml'
  const original = readFileSync(join(template, caller), 'utf8')
  // The minute-notes schedule should differ only in the calculated minute.
  assert.equal(read(caller), original.replace(/cron: '\d+ /, "cron: '16 "))
  const {manifest} = run(root, ['inspect'])
  assert.equal(manifest.id, id)
  assert.equal(manifest.description, summary)
  const version = manifest.version
  const check = ['publication', 'check']
  const release = [...check, '--version', version]
  run(root, check)
  assert.equal(run(root, release, 1).code, 'publication')
  writeFileSync(join(root, 'CHANGELOG.md'), '# Changelog\n\n## ' + version + '\n\n### Added\n\n- Edit a paragraph in Chat.\n')
  assert.equal(run(root, release).tag, 'v' + version)
  assert.equal(run(root, [...check, '--version', '99.99.99'], 1).code, 'version')
  const env = {...process.env}
  delete env.NODE_TEST_CONTEXT
  const tests = execFileSync(process.execPath, ['--test', '--test-reporter=tap', 'test/**/*.test.mjs'],
    {cwd: root, env, encoding: 'utf8'})
  assert.match(tests, /^# pass [1-9][0-9]*$/m)
  const {filename, sha256} = run(root, ['package'])
  const zip = join('dist', filename)
  assert.equal(run(root, ['verify', zip, zip + '.sha256']).sha256, sha256)
})
