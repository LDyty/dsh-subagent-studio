/**
 * 纯粹的团队工具函数：判断模型创建子代理的工具名、整理隐藏成员、
 * 计算成员子树与当前可见成员。宿主端和浏览器端共用。
 */

const ROOT_SESSION = 'lead'
const AGENT_NAME = /^[a-z][a-z0-9-]{0,31}$/u

/** 根代理的默认代理名称。 */
export const DEFAULT_ROOT_NAME = 'lead'

const FIXED_CREATION_TOOLS = new Set(['workflow', 'ralph'])

/** 该模型工具是否会创建新的子代理会话。 */
export function isModelCreationTool(name) {
  return typeof name === 'string'
    && (FIXED_CREATION_TOOLS.has(name) || /^subagent(?:_|$)/u.test(name))
}

/** 校验可选的子代理名称；返回错误文字或 null。 */
export function validateAgentName(name, rootName = ROOT_SESSION) {
  if (typeof name !== 'string' || name.length === 0) return null
  if (name === ROOT_SESSION) return '子代理名称不能是 lead'
  if (rootName !== ROOT_SESSION && name === rootName) return `子代理名称不能与根代理名称「${rootName}」相同`
  if (!AGENT_NAME.test(name)) {
    return '子代理名称只能使用 1–32 个小写字母、数字和连字符，并且以字母开头'
  }
  return null
}

/** 校验根代理名称；返回错误文字或 null。与子代理名称使用同一套 ASCII 规则。 */
export function validateRootAgentName(name) {
  if (typeof name !== 'string' || name.length === 0) return '根代理名称不能为空'
  if (!AGENT_NAME.test(name)) {
    return '根代理名称只能使用 1–32 个小写字母、数字和连字符，并且以字母开头'
  }
  return null
}

/** 规范化持久化的根代理名称；无效值回落到默认名称。 */
export function normalizeRootName(value) {
  return typeof value === 'string' && AGENT_NAME.test(value) ? value : DEFAULT_ROOT_NAME
}

/** 规范化持久化的隐藏成员列表。 */
export function normalizeHidden(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter(id => typeof id === 'string' && id.length > 0))].slice(0, 5000)
}

/** 规范化待启动成员列表；无效条目被跳过，避免坏数据阻塞整个团队。 */
export function normalizePending(value) {
  if (!Array.isArray(value)) return []
  const result = []
  const seen = new Set()
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue
    if (typeof entry.id !== 'string' || entry.id.length === 0 || seen.has(entry.id)) continue
    if (typeof entry.parentId !== 'string' || entry.parentId.length === 0) continue
    seen.add(entry.id)
    result.push({
      id: entry.id,
      parentId: entry.parentId,
      presetId: typeof entry.presetId === 'string' ? entry.presetId.trim() : '',
      label: typeof entry.label === 'string' && entry.label.trim().length > 0
        ? entry.label.trim().slice(0, 200)
        : '新成员',
      name: typeof entry.name === 'string' ? entry.name.trim().slice(0, 32) : '',
      createdAt: Number.isSafeInteger(entry.createdAt) ? entry.createdAt : 0,
    })
    if (result.length >= 1000) break
  }
  return result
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
