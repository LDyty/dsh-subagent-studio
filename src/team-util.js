/**
 * 纯粹的团队工具函数：判断模型创建子代理的工具名、整理隐藏成员、
 * 计算成员子树与当前可见成员。宿主端和浏览器端共用。
 */

const ROOT_SESSION = 'lead'
const AGENT_NAME = /^[a-z][a-z0-9-]{0,31}$/u

const FIXED_CREATION_TOOLS = new Set(['workflow', 'ralph'])

/** 该模型工具是否会创建新的子代理会话。 */
export function isModelCreationTool(name) {
  return typeof name === 'string'
    && (FIXED_CREATION_TOOLS.has(name) || /^subagent(?:_|$)/u.test(name))
}

/** 校验可选的子代理名称；返回错误文字或 null。 */
export function validateAgentName(name) {
  if (typeof name !== 'string' || name.length === 0) return null
  if (name === ROOT_SESSION) return '子代理名称不能是 lead'
  if (!AGENT_NAME.test(name)) {
    return '子代理名称只能使用 1–32 个小写字母、数字和连字符，并且以字母开头'
  }
  return null
}

/** 规范化持久化的隐藏成员列表。 */
export function normalizeHidden(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter(id => typeof id === 'string' && id.length > 0))].slice(0, 5000)
}

/** 计算成员及其全部后代的会话 ID（包含自身）。 */
export function subtreeIds(members, id) {
  const children = new Map()
  for (const member of members) {
    const list = children.get(member.parentId) ?? []
    list.push(member)
    children.set(member.parentId, list)
  }
  const collected = new Set()
  const visit = current => {
    if (collected.has(current)) return
    collected.add(current)
    for (const child of children.get(current) ?? []) visit(child.id)
  }
  visit(id)
  return collected
}

/**
 * 计算当前可见成员：隐藏成员及其整个后代都不显示。
 * @param {readonly {id:string,parentId:string}[]} members 平铺的成员列表。
 * @param {readonly string[]} hidden 被移出团队的成员 ID。
 * @param {string} rootSessionId 团队根会话 ID。
 * @returns {Set<string>} 可见成员 ID。
 */
export function visibleMemberIds(members, hidden, rootSessionId) {
  const hiddenSet = new Set(hidden)
  const children = new Map()
  for (const member of members) {
    const list = children.get(member.parentId) ?? []
    list.push(member)
    children.set(member.parentId, list)
  }
  const visible = new Set()
  const visit = parentId => {
    for (const child of children.get(parentId) ?? []) {
      if (hiddenSet.has(child.id)) continue
      visible.add(child.id)
      visit(child.id)
    }
  }
  visit(rootSessionId)
  return visible
}
