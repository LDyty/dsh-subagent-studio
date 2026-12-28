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

function makeContext(home, calls, extraServices = {}) {
  const sessions = {
    root: { header: { origin: undefined }, values: { title: '团队根', agentPreset: 'standard' } },
    blank: { header: { origin: undefined }, values: {} },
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
    setRootName: (rootId, rootName) => { calls.push(['rootName', rootId, rootName]) },
    setTeamResultDelivery: rootId => {
      calls.push(['teamDelivery', rootId])
      return () => { calls.push(['teamDeliveryReleased', rootId]) }
    },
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
    ...extraServices,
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

test('member activity follows the live Agent turn state rather than residency', async () => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-subagent-studio-'))
  const calls = []
  const agents = {
    get: id => ({
      root: { id: 'root', status: 'idle' },
      'child-a': { id: 'child-a', status: 'idle' },
      'child-b': { id: 'child-b', status: 'running' },
    })[id],
  }
  const team = new SubagentTeam(makeContext(home, calls, { agents }))
  await team.init()
  try {
    const state = await team.state('root', new AbortController().signal)
    assert.equal(state.members.find(member => member.id === 'child-a').activity, 'inactive')
    assert.equal(state.members.find(member => member.id === 'child-b').activity, 'running')
  } finally {
    await team.dispose()
    await rm(home, { recursive: true, force: true })
  }
})

test('add calls the host user activation entry with caller delivery, preset, and receipt guidance', async () => {
  const { team, calls, home, cleanup } = await setup()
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
    assert.equal(start[1].prompt.length, 1)
    assert.match(start[1].prompt[0].text, /^【子代理团队】/u)
    assert.match(start[1].prompt[0].text, /最终输出不会自动送达，不算回执/u)
    assert.match(start[1].prompt[0].text, /收到纯确认.*不需要再回复，避免来回确认/u)
    assert.ok(start[1].prompt[0].text.endsWith('\n\n写一份检查报告'))
    assert.equal(start[1].delivery, 'caller')
    assert.ok(calls.some(call => call[0] === 'teamDelivery' && call[1] === 'root'))
    const stored = JSON.parse(await readFile(join(home, 'subagent-studio', 'teams.json'), 'utf8'))
    assert.deepEqual(stored.teams.root, { rootName: 'lead', hidden: [], pending: [] })
  } finally {
    await cleanup()
  }
})

test('add with an empty task creates a pending member without starting a child', async () => {
  const { team, calls, cleanup } = await setup()
  try {
    const result = await team.add({
      sessionId: 'root',
      parentId: 'child-a',
      presetId: 'reviewer',
      label: '稍后评审',
      name: 'later',
      prompt: '   ',
    }, new AbortController().signal)
    assert.equal(calls.length, 0)
    assert.equal(result.pending.parentId, 'child-a')
    assert.equal(result.pending.presetId, 'reviewer')
    assert.equal(result.pending.label, '稍后评审')
    assert.equal(result.pending.name, 'later')
    assert.match(result.pending.id, /^pending-/u)
    const state = await team.state('root', new AbortController().signal)
    assert.deepEqual(state.members.find(member => member.id === result.pending.id), {
      id: result.pending.id,
      parentId: 'child-a',
      depth: 2,
      name: 'later',
      label: '稍后评审',
      mode: 'pending',
      activity: 'inactive',
      hasChildren: false,
      presetId: 'reviewer',
      pending: true,
      createdAt: result.pending.createdAt,
    })

    await assert.rejects(
      team.add({
        sessionId: 'root', parentId: 'child-a', label: '重复', name: 'later', prompt: 'task',
      }, new AbortController().signal),
      error => error instanceof SubagentTeamError && error.status === 409,
    )
  } finally {
    await cleanup()
  }
})

test('pending members start with their stored preset and disappear from the pending list', async () => {
  const { team, calls, home, cleanup } = await setup()
  try {
    const added = await team.add({
      sessionId: 'root',
      parentId: 'child-a',
      presetId: 'reviewer',
      label: '稍后评审',
      name: 'later',
    }, new AbortController().signal)
    await assert.rejects(
      team.startPending({ sessionId: 'root', pendingId: added.pending.id, prompt: '   ' }, new AbortController().signal),
      error => error instanceof SubagentTeamError && error.status === 422,
    )
    const started = await team.startPending({
      sessionId: 'root',
      pendingId: added.pending.id,
      presetId: 'writer',
      prompt: '开始评审',
    }, new AbortController().signal)
    assert.deepEqual(started, {
      member: { id: 'new-child', name: 'agent-3', parentId: 'child-a', messageId: 'message-1' },
    })
    const start = calls.find(call => call[0] === 'start')
    assert.equal(start[1].label, '稍后评审')
    assert.equal(start[1].name, 'later')
    assert.equal(start[1].agentPreset, 'writer')
    assert.match(start[1].prompt[0].text, /^【子代理团队】/u)
    assert.ok(start[1].prompt[0].text.endsWith('\n\n开始评审'))
    assert.equal(start[1].delivery, 'caller')
    const stored = JSON.parse(await readFile(join(home, 'subagent-studio', 'teams.json'), 'utf8'))
    assert.deepEqual(stored.teams.root.pending, [])
    const state = await team.state('root', new AbortController().signal)
    assert.equal(state.members.some(member => member.id === added.pending.id), false)
    await assert.rejects(
      team.startPending({ sessionId: 'root', pendingId: added.pending.id, prompt: '再次' }, new AbortController().signal),
      error => error instanceof SubagentTeamError && error.status === 404,
    )
  } finally {
    await cleanup()
  }
})

test('pending members can be removed without touching a real subagent session', async () => {
  const { team, calls, cleanup } = await setup()
  try {
    const added = await team.add({
      sessionId: 'root', label: '草稿成员', prompt: '',
    }, new AbortController().signal)
    const removed = await team.removePending({
      sessionId: 'root', pendingId: added.pending.id,
    }, new AbortController().signal)
    assert.equal(removed.removed, added.pending.id)
    const state = await team.state('root', new AbortController().signal)
    assert.equal(state.members.some(member => member.id === added.pending.id), false)
    assert.deepEqual(calls.filter(call => call[0] === 'start' || call[0] === 'interrupt'), [])
  } finally {
    await cleanup()
  }
})

test('add rejects invalid names and broken presets', async () => {
  const { team, cleanup } = await setup()
  try {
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

test('root names default to lead, persist, apply to the host, and reject member conflicts', async () => {
  const { team, calls, home, cleanup } = await setup()
  const signal = new AbortController().signal
  try {
    assert.deepEqual(await team.rootNameInfo('blank', signal), {
      rootSessionId: 'blank', rootName: 'lead', isRoot: true,
    })
    assert.equal((await team.state('root', signal)).rootName, 'lead')
    await assert.rejects(
      team.setRootName({ sessionId: 'root', rootName: 'Boss' }, signal),
      error => error instanceof SubagentTeamError && error.status === 422,
    )
    await assert.rejects(
      team.setRootName({ sessionId: 'root', rootName: 'agent-1' }, signal),
      error => error instanceof SubagentTeamError && error.status === 409,
    )
    await team.add({ sessionId: 'root', label: '稍后', name: 'future-root', prompt: '' }, signal)
    await assert.rejects(
      team.setRootName({ sessionId: 'root', rootName: 'future-root' }, signal),
      error => error instanceof SubagentTeamError && error.status === 409,
    )
    const saved = await team.setRootName({ sessionId: 'root', rootName: 'boss' }, signal)
    assert.deepEqual(saved, { rootSessionId: 'root', rootName: 'boss' })
    assert.ok(calls.some(call => call[0] === 'rootName' && call[1] === 'root' && call[2] === 'boss'))
    assert.equal((await team.state('root', signal)).rootName, 'boss')
    const stored = JSON.parse(await readFile(join(home, 'subagent-studio', 'teams.json'), 'utf8'))
    assert.equal(stored.teams.root.rootName, 'boss')

    const freshCalls = []
    const fresh = new SubagentTeam(makeContext(home, freshCalls))
    try {
      await fresh.init()
      await fresh.applyRootNames()
      assert.ok(freshCalls.some(call => call[0] === 'rootName' && call[1] === 'root' && call[2] === 'boss'))
      assert.ok(freshCalls.some(call => call[0] === 'teamDelivery' && call[1] === 'root'))
    } finally {
      await fresh.dispose()
    }
  } finally {
    await cleanup()
  }
})

test('archive pauses active scheduled tasks targeting the removed member subtree', async () => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-subagent-studio-'))
  const calls = []
  const schedule = {
    catalog: async () => [
      { id: 'task-a', status: 'active', target: { kind: 'session', sessionId: 'child-a' } },
      { id: 'task-b', status: 'active', target: { kind: 'session', sessionId: 'child-b' } },
      { id: 'task-c', status: 'active', target: { kind: 'session', sessionId: 'child-c' } },
      { id: 'task-a-paused', status: 'paused', target: { kind: 'session', sessionId: 'child-a' } },
      { id: 'task-new', status: 'active', target: { kind: 'new_once', sessionId: 'future' } },
    ],
    edit: async (request, actor) => {
      calls.push(['scheduleEdit', request, actor])
      return { id: request.id, ...request.patch }
    },
  }
  const team = new SubagentTeam(makeContext(home, calls, { schedule }))
  try {
    await team.init()
    const result = await team.archive({ sessionId: 'root', childId: 'child-a' }, new AbortController().signal)
    assert.deepEqual(result.warnings, [])
    assert.deepEqual(calls.filter(call => call[0] === 'scheduleEdit'), [
      ['scheduleEdit', { id: 'task-a', action: 'update', patch: { active: false } }, 'child-a'],
      ['scheduleEdit', { id: 'task-b', action: 'update', patch: { active: false } }, 'child-b'],
    ])
  } finally {
    await team.dispose()
    await rm(home, { recursive: true, force: true })
  }
})

test('archive cancels active background jobs owned by the removed member subtree', async () => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-subagent-studio-'))
  const calls = []
  const jobs = {
    list: () => [
      { id: 'job-a', owner: 'child-a', status: 'running' },
      { id: 'job-b', owner: 'child-b', status: 'stopping' },
      { id: 'job-c', owner: 'child-c', status: 'running' },
      { id: 'job-root', owner: 'root', status: 'running' },
      { id: 'job-done', owner: 'child-a', status: 'completed' },
      { id: 'job-unowned', status: 'running' },
    ],
    kill: (id, owner, reason) => { calls.push(['jobKill', id, owner, reason]) },
  }
  const team = new SubagentTeam(makeContext(home, calls, { jobs }))
  try {
    await team.init()
    const result = await team.archive({ sessionId: 'root', childId: 'child-a' }, new AbortController().signal)
    assert.deepEqual(result.warnings, [])
    assert.deepEqual(calls.filter(call => call[0] === 'jobKill'), [
      ['jobKill', 'job-a', 'child-a', 'member removed'],
      ['jobKill', 'job-b', 'child-b', 'member removed'],
    ])
  } finally {
    await team.dispose()
    await rm(home, { recursive: true, force: true })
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
