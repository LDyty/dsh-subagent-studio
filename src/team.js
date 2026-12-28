/**
 * 宿主端团队服务：解析团队根、读取成员树、持久化归档列表，并通过
 * 宿主补丁 startUserActivation 创建用户自己的子代理成员。
 */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  DEFAULT_ROOT_NAME, normalizeHidden, normalizePending, normalizeRootName, subtreeIds,
  validateAgentName, validateRootAgentName, visibleMemberIds,
} from './team-util.js'

const STORE_VERSION = 1
const MAX_PROMPT_CHARS = 100_000
const MAX_ID_CHARS = 200
const INITIAL_TASK_NOTE = '【子代理团队】这份初始任务来自你的父成员。完成后必须用 send_message 向父成员发回执；本会话的最终输出不会自动送达，不算回执。身份介绍、报到或简单问答也直接用 send_message 回复一次，不需要任务号或共享任务文件；收到纯确认（如“收到”“待命”）时不需要再回复，避免来回确认。'

/** 带 HTTP 状态码的团队操作错误。 */
export class SubagentTeamError extends Error {
  /**
   * @param {number} status HTTP 状态码。
   * @param {string} message 面向用户的错误文字。
   */
  constructor(status, message) {
    super(message)
    this.name = 'SubagentTeamError'
    this.status = status
  }
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function cleanId(value, field) {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_ID_CHARS
    || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new SubagentTeamError(422, `${field}无效`)
  }
  return value
}

function cleanWarnings(values) {
  return values.filter(value => typeof value === 'string' && value.length > 0)
}

/** 一个 HOME 下的用户子代理团队成员与归档状态。 */
export class SubagentTeam {
  /** @param {any} ctx 宿主 Cordis 上下文。 */
  constructor(ctx) {
    this.ctx = ctx
    const profile = typeof ctx.get === 'function' ? ctx.get('profileContext') : undefined
    const home = profile?.home
      ?? (typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.length > 0
        ? process.env.DSH_HOME
        : join(homedir(), '.dsh'))
    /** 团队数据文件。 */
    this.file = join(home, 'subagent-studio', 'teams.json')
    /** root session id -> { rootName: string, hidden: string[], pending: PendingMember[] } */
    this.teams = {}
    /** 文件级错误。 */
    this.fileError = null
    this.closed = false
    this.queue = Promise.resolve()
    this.initPromise = undefined
    /** root session id -> 宿主注册的静默结果交付释放函数。 */
    this.teamResultDeliveryDisposers = new Map()
    /** 是否已经提醒宿主缺少静默结果交付接口。 */
    this.resultDeliveryWarned = false
  }

  /** 读取一次持久化数据。 */
  init() {
    if (this.initPromise === undefined) this.initPromise = this.load()
    return this.initPromise
  }

  async load() {
    let text
    try {
      text = await readFile(this.file, 'utf8')
    } catch (error) {
      if (typeof error === 'object' && error !== null && error.code === 'ENOENT') {
        this.teams = {}
        return
      }
      this.fileError = `无法读取团队数据文件：${messageOf(error)}`
      this.teams = {}
      return
    }
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch (error) {
      this.fileError = `团队数据文件不是有效 JSON：${messageOf(error)}`
      this.teams = {}
      return
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      this.fileError = '团队数据文件顶层必须是对象'
      this.teams = {}
      return
    }
    const teams = {}
    const raw = parsed.teams
    if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw))) {
      this.fileError = '团队数据文件的 teams 必须是对象'
      this.teams = {}
      return
    }
    for (const [rootId, value] of Object.entries(raw ?? {})) {
      if (typeof rootId !== 'string' || rootId.length === 0) continue
      teams[rootId] = {
        rootName: normalizeRootName(value?.rootName),
        hidden: normalizeHidden(value?.hidden),
        pending: normalizePending(value?.pending),
      }
    }
    this.teams = teams
  }

  team(rootId) {
    return this.teams[rootId] ?? { rootName: DEFAULT_ROOT_NAME, hidden: [], pending: [] }
  }

  subagents() {
    const subagents = this.ctx.get('subagents')
    if (subagents === undefined) throw new SubagentTeamError(503, '宿主子代理服务不可用')
    return subagents
  }

  async observe(sessionId, signal) {
    const query = this.ctx.get('sessionQuery')
    if (query?.observeSession === undefined) throw new SubagentTeamError(503, '宿主 Session 查询服务不可用')
    let observation
    try {
      observation = await query.observeSession(sessionId, { signal })
    } catch (error) {
      throw new SubagentTeamError(404, `读取会话失败：${messageOf(error)}`)
    }
    try {
      return {
        header: observation.header,
        values: observation.projections?.values ?? {},
      }
    } finally {
      observation[Symbol.dispose]?.()
    }
  }

  async rootIdOf(sessionId, signal) {
    let current = sessionId
    const seen = new Set()
    for (let index = 0; index < 128; index++) {
      const { header } = await this.observe(current, signal)
      if (header.origin !== 'subagent') return current
      if (header.parentSession === undefined || header.parentSession.length === 0) {
        throw new SubagentTeamError(422, '当前子代理会话没有可解析的父会话')
      }
      if (seen.has(header.parentSession)) throw new SubagentTeamError(422, '子代理谱系出现循环')
      seen.add(current)
      current = header.parentSession
    }
    throw new SubagentTeamError(422, '子代理谱系过深，无法解析团队根')
  }

  async roster() {
    const service = this.ctx.get('agentPresets')
    const listed = service?.list?.()
    const rows = listed !== undefined && typeof listed.then === 'function' ? await listed : (listed ?? [])
    const defaultId = service?.defaultId ?? null
    return {
      defaultId,
      presets: rows.map(row => ({
        id: row.id,
        ...(row.name === undefined ? {} : { name: row.name }),
        ...(row.description === undefined ? {} : { description: row.description }),
        ...(row.broken === undefined ? {} : { broken: row.broken }),
        isDefault: row.id === defaultId,
      })),
    }
  }

  async state(sessionId, signal) {
    await this.init()
    const rootId = await this.rootIdOf(sessionId, signal)
    this.ensureTeamResultDelivery(rootId)
    const rootView = await this.observe(rootId, signal)
    const subagents = this.subagents()
    const descendants = await subagents.listDescendants(rootId, signal)
    const members = []
    const diagnostics = []
    for (const entry of descendants) {
      if (entry.kind !== 'child') {
        diagnostics.push({
          kind: 'diagnostic',
          id: entry.id,
          parentId: entry.parentId,
          depth: entry.depth,
          reason: entry.reason,
        })
        continue
      }
      let presetId = null
      if (entry.mode !== 'external') {
        try {
          const view = await this.observe(entry.id, signal)
          presetId = typeof view.values.agentPreset === 'string' ? view.values.agentPreset : null
        } catch {
          presetId = null
        }
      }
      members.push({
        id: entry.id,
        parentId: entry.parentId,
        depth: entry.depth,
        ...(entry.path === undefined ? {} : { path: entry.path }),
        name: 'name' in entry && typeof entry.name === 'string' ? entry.name : null,
        label: typeof entry.label === 'string' ? entry.label : '',
        mode: entry.mode,
        activity: this.ctx.get('agents')?.get(entry.id)?.status === 'running' ? 'running' : 'inactive',
        hasChildren: entry.hasChildren,
        presetId,
      })
    }
    const team = this.team(rootId)
    const parentDepths = new Map(members.map(member => [member.id, member.depth]))
    for (const pending of team.pending) {
      const parentDepth = pending.parentId === rootId ? 0 : parentDepths.get(pending.parentId)
      if (parentDepth === undefined) continue
      members.push({
        id: pending.id,
        parentId: pending.parentId,
        depth: parentDepth + 1,
        name: pending.name.length === 0 ? null : pending.name,
        label: pending.label,
        mode: 'pending',
        activity: 'inactive',
        hasChildren: false,
        presetId: pending.presetId.length === 0 ? null : pending.presetId,
        pending: true,
        createdAt: pending.createdAt,
      })
    }
    let capacity
    const liveRoot = this.ctx.get('agents')?.get(rootId)
    if (liveRoot !== undefined && typeof subagents.capacityOf === 'function') {
      try {
        capacity = subagents.capacityOf(liveRoot)
      } catch {
        capacity = undefined
      }
    }
    const { defaultId, presets } = await this.roster()
    return {
      sessionId,
      rootSessionId: rootId,
      rootTitle: typeof rootView.values.title === 'string' ? rootView.values.title : null,
      rootPresetId: typeof rootView.values.agentPreset === 'string' ? rootView.values.agentPreset : null,
      rootName: team.rootName,
      defaultPresetId: defaultId,
      presets,
      members,
      diagnostics,
      hidden: team.hidden,
      ...(capacity === undefined ? {} : { capacity }),
      modelCreationBlocked: true,
      ...(this.fileError === null ? {} : { fileError: this.fileError }),
    }
  }

  /** 读取团队根当前的模型可见代理名称。 */
  async rootNameInfo(sessionId, signal) {
    await this.init()
    const rootId = await this.rootIdOf(sessionId, signal)
    const team = this.team(rootId)
    return {
      rootSessionId: rootId,
      rootName: team.rootName,
      isRoot: rootId === sessionId,
    }
  }

  /** 保存并应用根代理名称；成员名称与根名称冲突时拒绝。 */
  async setRootName(body, signal) {
    await this.init()
    return this.enqueue(async () => {
      if (this.closed) throw new SubagentTeamError(503, '子代理团队服务已关闭')
      if (this.fileError !== null) {
        throw new SubagentTeamError(409, '团队数据文件存在错误，已禁止写入；请先修复数据文件')
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new SubagentTeamError(422, '请求体必须是对象')
      }
      const sessionId = cleanId(body.sessionId, '会话 ID')
      if (typeof body.rootName !== 'string') throw new SubagentTeamError(422, '根代理名称必须是字符串')
      const rootName = body.rootName.trim()
      const problem = validateRootAgentName(rootName)
      if (problem !== null) throw new SubagentTeamError(422, problem)
      const rootId = await this.rootIdOf(sessionId, signal)
      const team = this.team(rootId)
      if (team.rootName === rootName) {
        return { rootSessionId: rootId, rootName }
      }
      if (team.pending.some(entry => entry.name === rootName)) {
        throw new SubagentTeamError(409, `根代理名称「${rootName}」与现有待启动成员名称冲突`)
      }
      try {
        const members = await this.subagents().listDescendants(rootId, signal)
        const conflict = members.find(entry => entry.kind === 'child' && 'name' in entry && entry.name === rootName)
        if (conflict !== undefined) {
          throw new SubagentTeamError(409, `根代理名称「${rootName}」与现有成员名称冲突`)
        }
      } catch (error) {
        if (error instanceof SubagentTeamError) throw error
        // 空会话还没有团队根 Agent 时没有成员可冲突；已存在的根 Agent 读取失败则不能放行。
        if (this.ctx.get('agents')?.get(rootId) !== undefined) throw error
      }
      const subagents = this.subagents()
      if (typeof subagents.setRootName !== 'function') {
        throw new SubagentTeamError(501, '宿主子代理服务不支持配置根代理名称')
      }
      const previousName = team.rootName
      subagents.setRootName(rootId, rootName)
      try {
        await this.writeTeams({
          ...this.teams,
          [rootId]: { ...team, rootName },
        })
      } catch (error) {
        subagents.setRootName(rootId, previousName)
        throw error
      }
      this.ensureTeamResultDelivery(rootId)
      return { rootSessionId: rootId, rootName }
    })
  }

  /** 启动时把持久化的根代理名称同步给宿主运行时。 */
  async applyRootNames() {
    await this.init()
    const subagents = this.subagents()
    const canSetRootName = typeof subagents.setRootName === 'function'
    if (!canSetRootName && Object.values(this.teams).some(team => team.rootName !== DEFAULT_ROOT_NAME)) {
      throw new SubagentTeamError(501, '宿主子代理服务不支持配置根代理名称')
    }
    for (const [rootId, team] of Object.entries(this.teams)) {
      if (canSetRootName) {
        try {
          subagents.setRootName(rootId, team.rootName)
        } catch (error) {
          this.warn(`无法应用根代理名称 ${rootId}：${messageOf(error)}`)
        }
      }
      this.ensureTeamResultDelivery(rootId)
    }
  }

  /**
   * 让宿主在冷恢复团队成员时保持 caller 结果交付，避免自动完成通知触发父成员。
   * @param {string} rootId 团队根会话 ID。
   */
  ensureTeamResultDelivery(rootId) {
    if (this.teamResultDeliveryDisposers.has(rootId)) return
    const subagents = this.subagents()
    if (typeof subagents.setTeamResultDelivery !== 'function') {
      if (!this.resultDeliveryWarned) {
        this.resultDeliveryWarned = true
        this.warn('宿主子代理服务不支持团队成员静默结果交付；冷恢复的成员仍可能向父成员发送完成通知')
      }
      return
    }
    try {
      const dispose = subagents.setTeamResultDelivery(rootId)
      if (typeof dispose === 'function') this.teamResultDeliveryDisposers.set(rootId, dispose)
    } catch (error) {
      this.warn(`无法保持团队成员的静默结果交付 ${rootId}：${messageOf(error)}`)
    }
  }

  async validatePresetId(presetId) {
    if (presetId.length === 0) return
    const presets = this.ctx.get('agentPresets')
    if (presets === undefined) throw new SubagentTeamError(503, '宿主 Agent 预设服务不可用')
    const listed = presets.list()
    const rows = listed !== undefined && typeof listed.then === 'function' ? await listed : listed
    const row = rows.find(candidate => candidate.id === presetId)
    if (row === undefined) throw new SubagentTeamError(422, `找不到预设「${presetId}」`)
    if (row.broken !== undefined) throw new SubagentTeamError(422, `预设「${presetId}」当前无法加载：${row.broken}`)
  }

  validateParentForChild(members, parentId, rootId, hidden) {
    if (parentId === rootId) return
    const parent = members.find(entry => entry.kind === 'child' && entry.id === parentId)
    if (parent === undefined) throw new SubagentTeamError(404, '父成员不在当前团队中')
    if (parent.mode !== 'continuable') {
      throw new SubagentTeamError(422, '只有可继续的成员才能添加子成员')
    }
    if (!visibleMemberIds(members, hidden, rootId).has(parentId)) {
      throw new SubagentTeamError(409, '父成员或其祖先已被移出团队；请先恢复显示')
    }
  }

  async createRealMember({ rootId, parentId, presetId, label, name, prompt, signal }) {
    const subagents = this.subagents()
    const controller = this.ctx.get('sessionController')
    if (controller === undefined) throw new SubagentTeamError(503, '宿主 Session 控制器不可用')
    const resolved = await controller.resolveAgent(rootId)
    if ('error' in resolved) throw new SubagentTeamError(404, messageOf(resolved.error))
    if (resolved.agent?.id !== rootId) throw new SubagentTeamError(409, '团队根会话没有解析到对应 Agent')
    const activation = await subagents.startUserActivation({
      root: resolved.agent,
      parentSessionId: parentId,
      provider: 'spawn',
      label,
      ...(name.length === 0 ? {} : { name }),
      ...(presetId.length === 0 ? {} : { agentPreset: presetId }),
      prompt: [{ type: 'text', text: `${INITIAL_TASK_NOTE}\n\n${prompt}` }],
      signal,
      delivery: 'caller',
    })
    return {
      id: activation.childId,
      name: activation.name,
      parentId,
      messageId: activation.messageId,
    }
  }

  async add(body, signal) {
    await this.init()
    return this.enqueue(async () => {
      if (this.closed) throw new SubagentTeamError(503, '子代理团队服务已关闭')
      if (this.fileError !== null) {
        throw new SubagentTeamError(409, '团队数据文件存在错误，已禁止写入；请先修复数据文件')
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new SubagentTeamError(422, '请求体必须是对象')
      }
      const sessionId = cleanId(body.sessionId, '会话 ID')
      const rootId = await this.rootIdOf(sessionId, signal)
      const parentId = body.parentId === undefined || body.parentId === ''
        ? rootId
        : cleanId(body.parentId, '父成员 ID')
      const subagents = this.subagents()
      const members = await subagents.listDescendants(rootId, signal)
      const team = this.team(rootId)
      this.validateParentForChild(members, parentId, rootId, team.hidden)
      const presetId = typeof body.presetId === 'string' ? body.presetId.trim() : ''
      await this.validatePresetId(presetId)
      const label = typeof body.label === 'string' && body.label.trim().length > 0
        ? body.label.trim().slice(0, 200)
        : '新成员'
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      if (name.length > 0) {
        const problem = validateAgentName(name, team.rootName)
        if (problem !== null) throw new SubagentTeamError(422, problem)
        const duplicate = members.some(entry => entry.kind === 'child'
          && entry.parentId === parentId && 'name' in entry && entry.name === name)
          || team.pending.some(entry => entry.parentId === parentId && entry.name === name)
        if (duplicate) throw new SubagentTeamError(409, `父成员下已经有名为「${name}」的成员或待启动成员`)
      }
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
      if (prompt.length > MAX_PROMPT_CHARS) {
        throw new SubagentTeamError(422, `初始任务不能超过 ${MAX_PROMPT_CHARS} 个字符`)
      }
      if (prompt.length === 0) {
        if (team.pending.length >= 1000) {
          throw new SubagentTeamError(409, '待启动成员数量已达上限（1000）')
        }
        const pending = {
          id: `pending-${randomUUID()}`,
          parentId,
          presetId,
          label,
          name,
          createdAt: Date.now(),
        }
        const next = {
          ...this.teams,
          [rootId]: { ...team, pending: [...team.pending, pending] },
        }
        await this.writeTeams(next)
        return { pending }
      }
      if (this.teams[rootId] === undefined) {
        await this.writeTeams({ ...this.teams, [rootId]: team })
      }
      this.ensureTeamResultDelivery(rootId)
      const member = await this.createRealMember({
        rootId, parentId, presetId, label, name, prompt, signal,
      })
      return { member }
    })
  }

  async startPending(body, signal) {
    await this.init()
    return this.enqueue(async () => {
      if (this.closed) throw new SubagentTeamError(503, '子代理团队服务已关闭')
      if (this.fileError !== null) {
        throw new SubagentTeamError(409, '团队数据文件存在错误，已禁止写入；请先修复数据文件')
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new SubagentTeamError(422, '请求体必须是对象')
      }
      const sessionId = cleanId(body.sessionId, '会话 ID')
      const pendingId = cleanId(body.pendingId, '待启动成员 ID')
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
      if (prompt.length === 0) throw new SubagentTeamError(422, '请填写成员的初始任务')
      if (prompt.length > MAX_PROMPT_CHARS) {
        throw new SubagentTeamError(422, `初始任务不能超过 ${MAX_PROMPT_CHARS} 个字符`)
      }
      const rootId = await this.rootIdOf(sessionId, signal)
      const team = this.team(rootId)
      const pending = team.pending.find(entry => entry.id === pendingId)
      if (pending === undefined) throw new SubagentTeamError(404, '该待启动成员不存在')
      const pendingNameProblem = validateAgentName(pending.name, team.rootName)
      if (pendingNameProblem !== null) throw new SubagentTeamError(422, pendingNameProblem)
      const presetId = body.presetId === undefined
        ? pending.presetId
        : typeof body.presetId === 'string' ? body.presetId.trim() : ''
      await this.validatePresetId(presetId)
      const subagents = this.subagents()
      const members = await subagents.listDescendants(rootId, signal)
      this.validateParentForChild(members, pending.parentId, rootId, team.hidden)
      this.ensureTeamResultDelivery(rootId)
      const member = await this.createRealMember({
        rootId,
        parentId: pending.parentId,
        presetId,
        label: pending.label,
        name: pending.name,
        prompt,
        signal,
      })
      const next = {
        ...this.teams,
        [rootId]: {
          ...team,
          pending: team.pending.filter(entry => entry.id !== pendingId),
        },
      }
      await this.writeTeams(next)
      return { member }
    })
  }

  async removePending(body, signal) {
    await this.init()
    return this.enqueue(async () => {
      if (this.closed) throw new SubagentTeamError(503, '子代理团队服务已关闭')
      if (this.fileError !== null) {
        throw new SubagentTeamError(409, '团队数据文件存在错误，已禁止写入；请先修复数据文件')
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new SubagentTeamError(422, '请求体必须是对象')
      }
      const sessionId = cleanId(body.sessionId, '会话 ID')
      const pendingId = cleanId(body.pendingId, '待启动成员 ID')
      const rootId = await this.rootIdOf(sessionId, signal)
      const team = this.team(rootId)
      if (!team.pending.some(entry => entry.id === pendingId)) {
        throw new SubagentTeamError(404, '该待启动成员不存在')
      }
      const next = {
        ...this.teams,
        [rootId]: {
          ...team,
          pending: team.pending.filter(entry => entry.id !== pendingId),
        },
      }
      await this.writeTeams(next)
      return { removed: pendingId }
    })
  }

  async archive(body, signal) {
    await this.init()
    return this.enqueue(async () => {
      if (this.closed) throw new SubagentTeamError(503, '子代理团队服务已关闭')
      if (this.fileError !== null) {
        throw new SubagentTeamError(409, '团队数据文件存在错误，已禁止写入；请先修复数据文件')
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new SubagentTeamError(422, '请求体必须是对象')
      }
      const sessionId = cleanId(body.sessionId, '会话 ID')
      const childId = cleanId(body.childId, '成员 ID')
      const archived = body.archived !== false
      const rootId = await this.rootIdOf(sessionId, signal)
      const subagents = this.subagents()
      const descendants = await subagents.listDescendants(rootId, signal)
      const members = descendants.filter(entry => entry.kind === 'child')
      const target = members.find(entry => entry.id === childId)
      if (target === undefined) throw new SubagentTeamError(404, '该成员不在当前团队中')
      const team = this.team(rootId)
      const hidden = new Set(team.hidden)
      if (archived) hidden.add(childId)
      else hidden.delete(childId)
      const next = {
        ...this.teams,
        [rootId]: { ...team, hidden: [...hidden] },
      }
      await this.writeTeams(next)
      this.ensureTeamResultDelivery(rootId)
      const warnings = []
      if (archived) {
        const removed = subtreeIds(members, childId)
        for (const id of removed) {
          try {
            subagents.interrupt(id, { kind: 'user' })
          } catch (error) {
            warnings.push(`${id} 未能停止：${messageOf(error)}`)
          }
        }
        warnings.push(...await this.cancelOwnedJobs(removed))
        warnings.push(...await this.pauseScheduledTasks(removed))
      }
      return { hidden: cleanWarnings([...hidden]), warnings }
    })
  }

  /**
   * Cancel active jobs owned by removed members and their descendants.
   * @param {readonly string[]} sessionIds removed member subtree Session IDs.
   * @returns {Promise<string[]>} warnings for jobs that could not be stopped.
   */
  async cancelOwnedJobs(sessionIds) {
    const jobs = typeof this.ctx.get === 'function' ? this.ctx.get('jobs') : undefined
    if (jobs === undefined || sessionIds.length === 0) return []
    const warnings = []
    for (const sessionId of sessionIds) {
      let owned
      try {
        owned = jobs.list(sessionId)
      } catch (error) {
        warnings.push(`后台任务读取失败：${messageOf(error)}`)
        continue
      }
      for (const job of owned) {
        if (job?.owner !== sessionId) continue
        if (job.status !== 'running' && job.status !== 'stopping') continue
        try {
          jobs.kill(job.id, sessionId, 'member removed')
        } catch (error) {
          warnings.push(`${job.id} 未能停止：${messageOf(error)}`)
        }
      }
    }
    return warnings
  }

  /**
   * Pause active Host scheduled tasks whose fixed target belongs to a removed member subtree.
   * The Schedule service is optional; a team without it keeps working without task changes.
   * @param {readonly string[]} sessionIds 被移出团队的成员及其后代会话 ID。
   * @returns {Promise<string[]>} 未能暂停的任务警告。
   */
  async pauseScheduledTasks(sessionIds) {
    const schedule = typeof this.ctx.get === 'function' ? this.ctx.get('schedule') : undefined
    if (schedule === undefined || sessionIds.length === 0) return []
    const targets = new Set(sessionIds)
    let tasks
    try {
      tasks = await schedule.catalog()
    } catch (error) {
      return [`自动化任务读取失败：${messageOf(error)}`]
    }
    const warnings = []
    for (const task of tasks) {
      if (task?.status !== 'active' || task?.target?.kind !== 'session' || !targets.has(task.target.sessionId)) continue
      try {
        await schedule.edit({
          id: task.id, action: 'update', patch: { active: false },
        }, task.target.sessionId)
      } catch (error) {
        warnings.push(`${task.id} 未能暂停：${messageOf(error)}`)
      }
    }
    return warnings
  }

  async writeTeams(next) {
    const temp = `${this.file}.tmp-${process.pid}-${randomUUID()}`
    await mkdir(dirname(this.file), { recursive: true })
    try {
      await writeFile(temp, `${JSON.stringify({ version: STORE_VERSION, teams: next }, null, 2)}\n`, 'utf8')
      await rename(temp, this.file)
    } catch (error) {
      await rm(temp, { force: true }).catch(() => undefined)
      throw error
    }
    this.teams = next
  }

  enqueue(task) {
    const next = this.queue.then(task, task)
    this.queue = next.catch(() => undefined)
    return next
  }

  async dispose() {
    this.closed = true
    await this.queue.catch(() => undefined)
    for (const dispose of this.teamResultDeliveryDisposers.values()) {
      try {
        dispose()
      } catch (error) {
        this.warn(`释放团队成员静默结果交付注册失败：${messageOf(error)}`)
      }
    }
    this.teamResultDeliveryDisposers.clear()
  }

  warn(message) {
    this.ctx.logger?.warn?.(`subagent-studio: ${message}`)
  }
}
