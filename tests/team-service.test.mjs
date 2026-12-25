import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SubagentTeam, SubagentTeamError } from '../src/team.js'

const members = [
  {
    kind: 'child', id: 'child-a', parentId: 'root', depth: 1, path: 'a', name: 'agent-1',
    label: '需求评审', mode: 'continuable', activity: 'inactive', hasChildren: true,
  },
  {
    kind: 'child', id: 'child-b', parentId: 'child-a', depth: 2, path: 'a/agent-1', name: 'agent-1',
    label: '文档检查', mode: 'continuable', activity: 'running', hasChildren: false,
  },
  {
    kind: 'child', id: 'child-c', parentId: 'root', depth: 1, path: 'c', name: 'agent-2',
    label: '外部任务', mode: 'external', activity: 'inactive', hasChildren: false,
  },
]

function makeContext(home, calls) {
  const sessions = {
    root: { header: { origin: undefined }, values: { title: '团队根', agentPreset: 'standard' } },
    'child-a': { header: { origin: 'subagent', parentSession: 'root' }, values: { agentPreset: 'reviewer' } },
    'child-b': { header: { origin: 'subagent', parentSession: 'child-a' }, values: { agentPreset: 'writer' } },
    'child-c': { header: { origin: 'subagent', parentSession: 'root' }, values: {} },
  }
  const rootAgent = { id: 'root' }
  const subagents = {
    listDescendants: async () => members,
    startUserActivation: async spec => {
      calls.push(['start', spec])
      return { childId: 'new-child', name: 'agent-3', messageId: 'message-1' }
    },
    interrupt: (id, authority) => { calls.push(['interrupt', id, authority]) },
    capacityOf: () => ({ running: 1, limit: 8 }),
  }
  const presets = {
    defaultId: 'standard',
    list: () => [
      { id: 'standard', name: '标准' },
      { id: 'reviewer', name: '评审' },
      { id: 'writer', name: '写作' },
      { id: 'broken-preset', broken: '加载失败' },
    ],
  }
  const services = {
    profileContext: { home },
    sessionQuery: {
      observeSession: async id => {
        const session = sessions[id]
        if (session === undefined) throw new Error('not found')
        return {
          header: session.header,
          projections: { values: session.values },
          [Symbol.dispose]() {},
        }
      },
    },
    sessionController: { resolveAgent: async rootId => ({ agent: rootAgent, rootId }) },
    subagents,
    agentPresets: presets,
    agents: { get: id => id === 'root' ? rootAgent : undefined },
  }
  return {
    get: name => services[name],
    logger: { warn() {}, error() {} },
  }
}

async function setup() {
  const home = await mkdtemp(join(tmpdir(), 'dsh-subagent-studio-'))
  const calls = []
  const team = new SubagentTeam(makeContext(home, calls))
  await team.init()
  return {
    home,
    calls,
    team,
    async cleanup() {
      await team.dispose()
      await rm(home, { recursive: true, force: true })
    },
  }
}

test('state resolves a child session to its root and includes preset and capacity data', async () => {
  const { team, cleanup } = await setup()
  try {
    const state = await team.state('child-b', new AbortController().signal)
    assert.equal(state.rootSessionId, 'root')
    assert.equal(state.rootTitle, '团队根')
    assert.equal(state.rootPresetId, 'standard')
    assert.deepEqual(state.presets.map(preset => preset.id), ['standard', 'reviewer', 'writer', 'broken-preset'])
    assert.equal(state.defaultPresetId, 'standard')
    assert.deepEqual(state.members.map(member => [member.id, member.presetId]), [
      ['child-a', 'reviewer'],
      ['child-b', 'writer'],
      ['child-c', null],
    ])
    assert.deepEqual(state.capacity, { running: 1, limit: 8 })
    assert.equal(state.modelCreationBlocked, true)
  } finally {
    await cleanup()
  }
})

test('add calls the host user activation entry with caller delivery and the selected preset', async () => {
  const { team, calls, cleanup } = await setup()
  try {
    const result = await team.add({
      sessionId: 'root',
      parentId: 'child-a',
      presetId: 'writer',
      label: '新成员',
      name: 'worker',
      prompt: '写一份检查报告',
    }, new AbortController().signal)
    assert.deepEqual(result, {
      member: { id: 'new-child', name: 'agent-3', parentId: 'child-a', messageId: 'message-1' },
    })
    const start = calls.find(call => call[0] === 'start')
    assert.ok(start)
    assert.equal(start[1].root.id, 'root')
    assert.equal(start[1].parentSessionId, 'child-a')
    assert.equal(start[1].provider, 'spawn')
    assert.equal(start[1].label, '新成员')
    assert.equal(start[1].name, 'worker')
    assert.equal(start[1].agentPreset, 'writer')
    assert.deepEqual(start[1].prompt, [{ type: 'text', text: '写一份检查报告' }])
    assert.equal(start[1].delivery, 'caller')
  } finally {
    await cleanup()
  }
})

test('add rejects empty tasks, invalid names and broken presets', async () => {
  const { team, cleanup } = await setup()
  try {
    await assert.rejects(
      team.add({ sessionId: 'root', label: 'x', prompt: '   ' }, new AbortController().signal),
      error => error instanceof SubagentTeamError && error.status === 422,
    )
    await assert.rejects(
      team.add({ sessionId: 'root', label: 'x', name: 'lead', prompt: 'task' }, new AbortController().signal),
      error => error instanceof SubagentTeamError && error.status === 422,
    )
    await assert.rejects(
      team.add({ sessionId: 'root', label: 'x', presetId: 'broken-preset', prompt: 'task' }, new AbortController().signal),
      error => error instanceof SubagentTeamError && error.status === 422,
    )
    await assert.rejects(
      team.add({ sessionId: 'root', parentId: 'child-c', label: 'x', prompt: 'task' }, new AbortController().signal),
      error => error instanceof SubagentTeamError && error.status === 422,
    )
  } finally {
    await cleanup()
  }
})

test('archive stores only the selected root and interrupts its subtree, and restore removes it', async () => {
  const { team, calls, home, cleanup } = await setup()
  try {
    const archived = await team.archive({ sessionId: 'root', childId: 'child-a' }, new AbortController().signal)
    assert.deepEqual(archived.hidden, ['child-a'])
    assert.deepEqual(calls.filter(call => call[0] === 'interrupt').map(call => [call[1], call[2].kind]), [
      ['child-a', 'user'],
      ['child-b', 'user'],
    ])
    const stored = JSON.parse(await readFile(join(home, 'subagent-studio', 'teams.json'), 'utf8'))
    assert.deepEqual(stored.teams.root.hidden, ['child-a'])

    const restored = await team.archive({
      sessionId: 'root', childId: 'child-a', archived: false,
    }, new AbortController().signal)
    assert.deepEqual(restored.hidden, [])
    const state = await team.state('root', new AbortController().signal)
    assert.deepEqual(state.hidden, [])
  } finally {
    await cleanup()
  }
})
