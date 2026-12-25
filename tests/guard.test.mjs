import test from 'node:test'
import assert from 'node:assert/strict'
import { installModelCreationBlock } from '../src/guard.js'

function fakeAgent(id, tools) {
  const disposed = []
  return {
    id,
    disposed,
    ctx: {
      tools: {
        getAll: () => tools.map(name => ({ name })),
        restrict: filter => {
          const entry = { filter }
          disposed.push(entry)
          return () => { entry.released = true }
        },
        guard: fn => {
          const entry = { fn }
          disposed.push(entry)
          return () => { entry.released = true }
        },
      },
    },
  }
}

test('model creation block denies standard and dynamic subagent tools and guards execution', () => {
  const root = fakeAgent('root', ['subagent', 'subagent_custom', 'send_message', 'workflow', 'read'])
  const listeners = new Map()
  const ctx = {
    on(event, listener) {
      listeners.set(event, listener)
      return () => { listeners.delete(event) }
    },
    get(name) {
      return name === 'agents' ? { list: () => [root] } : undefined
    },
    logger: { warn() {} },
  }
  const release = installModelCreationBlock(ctx)
  const deny = root.disposed.find(entry => entry.filter !== undefined).filter.deny
  assert.ok(deny.includes('subagent'))
  assert.ok(deny.includes('subagent_fork'))
  assert.ok(deny.includes('subagent_custom'))
  assert.ok(deny.includes('workflow'))
  assert.ok(deny.includes('ralph'))
  assert.equal(deny.includes('send_message'), false)
  const guard = root.disposed.find(entry => entry.fn !== undefined).fn
  assert.match(guard({ name: 'subagent' }), /团队/u)
  assert.match(guard({ name: 'subagent_fork' }), /团队/u)
  assert.equal(guard({ name: 'send_message' }), undefined)

  const later = fakeAgent('later', ['subagent'])
  listeners.get('agent/created')({ agent: later })
  assert.ok(later.disposed.some(entry => entry.filter?.deny.includes('subagent')))

  release()
  assert.equal(root.disposed.every(entry => entry.released === true), true)
  assert.equal(later.disposed.every(entry => entry.released === true), true)
})
