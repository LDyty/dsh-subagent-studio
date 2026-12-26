import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_ROOT_NAME, isModelCreationTool, normalizeHidden, normalizePending, normalizeRootName,
  subtreeIds, validateAgentName, validateRootAgentName, visibleMemberIds,
} from '../src/team-util.js'

test('model creation tools are recognized without catching control or task tools', () => {
  for (const name of ['subagent', 'subagent_fork', 'subagent_acp', 'workflow', 'ralph']) {
    assert.equal(isModelCreationTool(name), true, name)
  }
  for (const name of ['send_message', 'list_agents', 'wait_agent', 'interrupt_agent', 'team_task_create', 'list_subagent_models']) {
    assert.equal(isModelCreationTool(name), false, name)
  }
})

test('agent names accept optional lower-case names and reject lead or invalid syntax', () => {
  assert.equal(validateAgentName(''), null)
  assert.equal(validateAgentName('reviewer-1'), null)
  assert.match(validateAgentName('lead'), /lead/u)
  assert.match(validateAgentName('Reviewer'), /小写/u)
  assert.match(validateAgentName('reviewer_1'), /小写/u)
  assert.match(validateAgentName('boss', 'boss'), /根代理/u)
  assert.equal(validateAgentName('boss', 'lead'), null)
})

test('root names use the same lower-case rule and allow the default lead', () => {
  assert.equal(validateRootAgentName('lead'), null)
  assert.equal(validateRootAgentName('product-lead'), null)
  assert.match(validateRootAgentName(''), /不能为空/u)
  assert.match(validateRootAgentName('主产品经理'), /小写字母/u)
  assert.match(validateRootAgentName('Lead'), /小写字母/u)
  assert.equal(normalizeRootName('custom-root'), 'custom-root')
  assert.equal(normalizeRootName('无效'), DEFAULT_ROOT_NAME)
  assert.equal(normalizeRootName(undefined), DEFAULT_ROOT_NAME)
})

test('hidden members remove their whole subtree from the visible team', () => {
  const members = [
    { id: 'a', parentId: 'root' },
    { id: 'a1', parentId: 'a' },
    { id: 'a2', parentId: 'a1' },
    { id: 'b', parentId: 'root' },
    { id: 'b1', parentId: 'b' },
  ]
  assert.deepEqual([...visibleMemberIds(members, [], 'root')].sort(), ['a', 'a1', 'a2', 'b', 'b1'])
  assert.deepEqual([...visibleMemberIds(members, ['a1'], 'root')].sort(), ['a', 'b', 'b1'])
  assert.deepEqual([...visibleMemberIds(members, ['a'], 'root')].sort(), ['b', 'b1'])
  assert.deepEqual([...subtreeIds(members, 'a')].sort(), ['a', 'a1', 'a2'])
})

test('hidden ids are deduplicated and limited to non-empty strings', () => {
  assert.deepEqual(normalizeHidden(['a', 'a', '', null, 3, 'b']), ['a', 'b'])
  assert.deepEqual(normalizeHidden('a'), [])
})

test('pending members normalize labels, names and skip malformed entries', () => {
  assert.deepEqual(normalizePending([
    { id: 'p1', parentId: 'root', presetId: ' reviewer ', label: ' 需求 ', name: ' worker ', createdAt: 10 },
    { id: 'p1', parentId: 'root', label: '重复' },
    { id: 'p2', label: '缺少父级' },
    { id: '', parentId: 'root' },
    { id: 'p3', parentId: 'root', label: '   ', name: 4 },
  ]), [
    { id: 'p1', parentId: 'root', presetId: 'reviewer', label: '需求', name: 'worker', createdAt: 10 },
    { id: 'p3', parentId: 'root', presetId: '', label: '新成员', name: '', createdAt: 0 },
  ])
  assert.deepEqual(normalizePending('not-array'), [])
})
