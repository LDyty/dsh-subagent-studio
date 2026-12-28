/**
 * 浏览器端：会话面板中的「子代理团队」区域。页面只读取宿主状态并调用
 * 添加/归档接口；真实的成员创建和停止由宿主完成。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STYLE } from './client-style.js'
import { validateRootAgentName, visibleMemberIds } from './team-util.js'

const API_ROOT = 'api/subagent-studio'
const POLL_MS = 5000

const MODE_LABELS = {
  continuable: '可继续',
  'one-shot': '单次',
  external: '外部',
  unknown: '未知',
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

async function request(path, options = {}) {
  const init = { method: options.method ?? 'GET', headers: {} }
  if (options.body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(options.body)
  }
  const response = await fetch(`${API_ROOT}/${path}`, init)
  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `请求失败（HTTP ${response.status}）`)
  }
  return payload
}

function presetName(presets, id) {
  if (typeof id !== 'string' || id.length === 0) return '无预设记录'
  const row = presets.find(candidate => candidate.id === id)
  return row?.name || row?.id || id
}

function memberTitle(member) {
  return member.label || member.name || member.id
}

function memberPresetName(presets, member) {
  if (member.pending === true && member.presetId === null) return '继承父级'
  return presetName(presets, member.presetId)
}

/** 编辑团队根代理名称；空会话的 composer dock 与会话面板共用。 */
function RootNameEditor({ sessionId, compact = false }) {
  const [name, setName] = useState('')
  const [savedName, setSavedName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const load = useCallback(async () => {
    if (sessionId === undefined) return
    setLoading(true)
    try {
      const payload = await request(`root-name?sessionId=${encodeURIComponent(sessionId)}`)
      setName(payload.rootName)
      setSavedName(payload.rootName)
      setError(null)
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  useEffect(() => { void load() }, [load])

  const save = async event => {
    event.preventDefault()
    if (saving || sessionId === undefined) return
    const rootName = name.trim()
    const problem = validateRootAgentName(rootName)
    if (problem !== null) {
      setError(problem)
      setNotice(null)
      return
    }
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const payload = await request('root-name', {
        method: 'POST',
        body: { sessionId, rootName },
      })
      setName(payload.rootName)
      setSavedName(payload.rootName)
      setNotice('已保存根代理名称，后续请求使用新名称。')
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={`st-root-name${compact ? ' st-root-name-compact' : ''}`} onSubmit={save}>
      <div className="st-root-name-row">
        <label className="st-root-name-label">
          <span>根代理名称</span>
          <input
            className="st-input"
            value={name}
            onChange={event => { setName(event.target.value) }}
            disabled={loading || saving}
            maxLength={32}
            placeholder="lead"
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <button
          type="submit"
          className="st-button st-button-primary"
          disabled={loading || saving || name.trim() === savedName}
        >
          {saving ? '保存中…' : '保存'}
        </button>
      </div>
      <p className="st-hint">
        默认 lead；用于模型互称（list_agents / send_message）和身份提示。只允许 1–32 个小写字母、数字和连字符，且以字母开头。
      </p>
      {error === null ? null : <p className="st-banner st-banner-error">{error}</p>}
      {notice === null ? null : <p className="st-banner st-banner-notice">{notice}</p>}
    </form>
  )
}

/** 空会话阶段没有会话侧栏的团队面板；在输入区上方提供根代理名称设置。 */
function RootNameDock({ sessionId, useSession }) {
  const blank = useSession(session => session.blank)
  if (sessionId === undefined || !blank) return null
  return (
    <div className="st-root-name-dock">
      <RootNameEditor sessionId={sessionId} compact />
    </div>
  )
}

function renderTree({
  parentId, depth, childrenByParent, visible, presets, processing, onOpen, onAddChild, onArchive,
  onStartPending, onRemovePending,
}) {
  const children = childrenByParent.get(parentId) ?? []
  return children.filter(child => visible.has(child.id)).map(member => (
    <div key={member.id}>
      <div className="st-row" style={{ paddingLeft: `${4 + Math.min(depth - 1, 8) * 12}px` }}>
        <div className="st-row-main">
          <div className="st-row-title">{memberTitle(member)}</div>
          <div className="st-row-meta">
            {member.label && member.name ? <code>{member.name}</code> : null}
            <span>{memberPresetName(presets, member)}</span>
            {member.pending === true ? null : <span>{MODE_LABELS[member.mode] ?? member.mode}</span>}
            <span className={`st-badge${member.activity === 'running' ? ' st-badge-running' : ''}`}>
              {member.pending === true ? '待启动' : member.activity === 'running' ? '运行中' : '未运行'}
            </span>
          </div>
        </div>
        <div className="st-row-actions">
          {member.pending === true
            ? (
              <>
                <button
                  type="button"
                  className="st-button st-button-primary"
                  onClick={() => { onStartPending(member) }}
                  disabled={processing}
                >
                  启动
                </button>
                <button
                  type="button"
                  className="st-button st-button-danger"
                  onClick={() => { onRemovePending(member) }}
                  disabled={processing}
                >
                  移除
                </button>
              </>
            )
            : (
              <>
                {member.mode === 'external'
                  ? null
                  : (
                    <button
                      type="button"
                      className="st-button st-button-outline"
                      onClick={() => { onOpen(member) }}
                      disabled={processing}
                    >
                      打开
                    </button>
                  )}
                {member.mode === 'continuable'
                  ? (
                    <button
                      type="button"
                      className="st-button"
                      onClick={() => { onAddChild(member) }}
                      disabled={processing}
                    >
                      ＋子成员
                    </button>
                  )
                  : null}
                <button
                  type="button"
                  className="st-button st-button-danger"
                  onClick={() => { onArchive(member) }}
                  disabled={processing}
                >
                  移出
                </button>
              </>
            )}
        </div>
      </div>
      {renderTree({
        parentId: member.id,
        depth: depth + 1,
        childrenByParent,
        visible,
        presets,
        processing,
        onOpen,
        onAddChild,
        onArchive,
        onStartPending,
        onRemovePending,
      })}
    </div>
  ))
}

function TeamSection({ sessionId, dismissOverlay, openSession }) {
  const [state, setState] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [archivedOpen, setArchivedOpen] = useState(false)
  const [pendingStart, setPendingStart] = useState(null)
  const [form, setForm] = useState({ parentId: '', presetId: '', label: '', name: '', prompt: '' })
  const formRef = useRef(null)
  const startPanelRef = useRef(null)

  const load = useCallback(async (quiet = false) => {
    if (!sessionId) return
    if (!quiet) setLoading(true)
    try {
      const payload = await request(`state?sessionId=${encodeURIComponent(sessionId)}`)
      setState(payload)
      setError(null)
      setForm(current => {
        const validParent = current.parentId === payload.rootSessionId
          || payload.members.some(member => member.id === current.parentId && member.mode === 'continuable')
        return { ...current, parentId: validParent ? current.parentId : payload.rootSessionId }
      })
    } catch (failure) {
      if (!quiet) setError(messageOf(failure))
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [sessionId])

  useEffect(() => {
    void load()
    const timer = setInterval(() => { void load(true) }, POLL_MS)
    return () => { clearInterval(timer) }
  }, [load])

  const members = state?.members ?? []
  const presets = state?.presets ?? []
  const hidden = useMemo(() => new Set(state?.hidden ?? []), [state?.hidden])
  const visible = useMemo(
    () => visibleMemberIds(members, state?.hidden ?? [], state?.rootSessionId ?? ''),
    [members, state?.hidden, state?.rootSessionId],
  )
  const childrenByParent = useMemo(() => {
    const map = new Map()
    for (const member of members) {
      const list = map.get(member.parentId) ?? []
      list.push(member)
      map.set(member.parentId, list)
    }
    return map
  }, [members])
  const archivedMembers = members.filter(member => hidden.has(member.id))
  const parentChoices = members.filter(member => visible.has(member.id) && member.mode === 'continuable')

  useEffect(() => {
    if (pendingStart !== null && !members.some(member => member.id === pendingStart.member.id && member.pending === true)) {
      setPendingStart(null)
    }
  }, [members, pendingStart])

  const addMember = async event => {
    event.preventDefault()
    if (processing || state === null) return
    if (form.label.trim().length === 0) {
      setError('请填写成员标签')
      return
    }
    setProcessing(true)
    setError(null)
    setNotice(null)
    try {
      const payload = await request('add', {
        method: 'POST',
        body: {
          sessionId,
          parentId: form.parentId || state.rootSessionId,
          presetId: form.presetId,
          label: form.label,
          name: form.name,
          prompt: form.prompt,
        },
      })
      setNotice(payload.pending !== undefined
        ? `已添加待启动成员：${payload.pending.label}`
        : `已添加成员：${payload.member?.name || payload.member?.id || form.label}`)
      setForm(current => ({ ...current, label: '', name: '', prompt: '' }))
      await load(true)
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setProcessing(false)
    }
  }

  const choosePendingStart = member => {
    setPendingStart({ member, presetId: member.presetId ?? '', prompt: '' })
    setNotice(`已选择待启动成员「${memberTitle(member)}」；填写任务后点击“确认启动”。`)
    startPanelRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  const startPendingMember = async event => {
    event.preventDefault()
    if (processing || pendingStart === null) return
    if (pendingStart.prompt.trim().length === 0) {
      setError('请填写成员的初始任务')
      return
    }
    setProcessing(true)
    setError(null)
    setNotice(null)
    try {
      const payload = await request('pending/start', {
        method: 'POST',
        body: {
          sessionId,
          pendingId: pendingStart.member.id,
          prompt: pendingStart.prompt,
          presetId: pendingStart.presetId,
        },
      })
      setNotice(`已启动成员：${payload.member?.name || pendingStart.member.label}`)
      setPendingStart(null)
      await load(true)
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setProcessing(false)
    }
  }

  const removePendingMember = async member => {
    if (processing) return
    if (!window.confirm(`移除待启动成员「${memberTitle(member)}」？它还没有创建会话。`)) return
    setProcessing(true)
    setError(null)
    setNotice(null)
    try {
      await request('pending/remove', {
        method: 'POST',
        body: { sessionId, pendingId: member.id },
      })
      setNotice(`已移除待启动成员：${memberTitle(member)}`)
      setPendingStart(current => current?.member.id === member.id ? null : current)
      await load(true)
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setProcessing(false)
    }
  }

  const archiveMember = async member => {
    if (processing) return
    if (!window.confirm(`将「${memberTitle(member)}」移出团队？它和所有后代都会停止；之后可以在“已移出成员”中恢复显示。`)) {
      return
    }
    setProcessing(true)
    setError(null)
    setNotice(null)
    try {
      const payload = await request('archive', {
        method: 'POST',
        body: { sessionId, childId: member.id, archived: true },
      })
      setNotice(`已移出：${memberTitle(member)}${payload.warnings?.length > 0 ? '（部分成员未能停止）' : ''}`)
      await load(true)
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setProcessing(false)
    }
  }

  const restoreMember = async member => {
    if (processing) return
    setProcessing(true)
    setError(null)
    setNotice(null)
    try {
      await request('archive', {
        method: 'POST',
        body: { sessionId, childId: member.id, archived: false },
      })
      setNotice(`已恢复显示：${memberTitle(member)}`)
      await load(true)
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setProcessing(false)
    }
  }

  const openMember = member => {
    dismissOverlay?.()
    openSession?.({
      parentSessionId: member.parentId,
      childSessionId: member.id,
      mode: member.mode,
    })
  }

  const chooseParent = member => {
    setForm(current => ({ ...current, parentId: member.id }))
    setNotice(`已选择父成员「${memberTitle(member)}」；填写任务后点击“添加成员”。`)
    formRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  if (!sessionId) return null

  return (
    <section className="st-root">
      <div className="st-head">
        <div className="st-heading">
          <h3 className="st-title">子代理团队</h3>
          <p className="st-desc">
            由你手动添加和管理子代理成员；每个成员可选任意预设，也可以挂在任意可继续成员下面。可以先添加“待启动成员”，之后再填任务启动。模型不能自行创建子代理，成员完成时默认不通知主会话。
          </p>
        </div>
        <div className="st-actions">
          <button type="button" className="st-button st-button-outline" onClick={() => { void load() }} disabled={loading || processing}>
            刷新
          </button>
        </div>
      </div>

      {error === null ? null : <p className="st-banner st-banner-error">{error}</p>}
      {notice === null ? null : <p className="st-banner st-banner-notice">{notice}</p>}
      {state?.fileError ? <p className="st-banner st-banner-error">{state.fileError}</p> : null}
      {state?.diagnostics?.length > 0
        ? <p className="st-banner st-banner-muted">有 {state.diagnostics.length} 个分支无法读取成员目录；其余成员仍可管理。</p>
        : null}
      {loading && state === null ? <div className="st-loading">正在读取团队…</div> : null}

      {state === null
        ? null
        : (
          <>
            <div className="st-meta">
              <span>团队根：<code>{state.rootTitle || state.rootSessionId}</code></span>
              <span>根预设：{presetName(presets, state.rootPresetId)}</span>
              {state.capacity === undefined
                ? null
                : (
                  <span>
                    同时在线：{state.capacity.running}
                    {state.capacity.limit === Number.MAX_SAFE_INTEGER ? '' : ` / ${state.capacity.limit}`}
                  </span>
                )}
              <span>模型创建：已禁用</span>
            </div>

            <RootNameEditor sessionId={state.rootSessionId} />

            {state.rootSessionId !== sessionId
              ? <p className="st-banner st-banner-muted">当前会话是子代理；这里显示它所属的团队根。</p>
              : null}
            {state.rootPresetId === null
              ? <p className="st-banner st-banner-muted">团队根还没有记录预设。添加成员时可以为成员单独选择预设。</p>
              : null}

            <details className="st-help">
              <summary>使用流程与原因</summary>
              <ol className="st-help-steps">
                <li>选父成员和成员预设，填「成员标签」；初始任务留空。</li>
                <li>点「添加待启动成员」，这时只保存配置，还没有创建子代理会话。</li>
                <li>需要时点该成员的「启动」，填写任务（可改选预设），确认后成为真实子代理。</li>
                <li>不需要的待启动成员点「移除」；真实成员用「打开」「＋子成员」「移出」。</li>
              </ol>
              <p className="st-hint">官方子代理创建时必须带第一条任务；待启动成员只保存配置、不占同时在线名额，所以可以先把团队名单排好，之后再逐个派任务。</p>
            </details>

            <form className="st-form" ref={formRef} onSubmit={event => { void addMember(event) }}>
              <div className="st-field-row">
                <label className="st-field">
                  <span className="st-label">父成员</span>
                  <select
                    className="st-select"
                    value={form.parentId || state.rootSessionId}
                    onChange={event => { setForm(current => ({ ...current, parentId: event.target.value })) }}
                    disabled={processing}
                  >
                    <option value={state.rootSessionId}>{state.rootTitle || '团队根'}（团队根）</option>
                    {parentChoices.map(member => (
                      <option key={member.id} value={member.id}>
                        {'　'.repeat(Math.max(0, Math.min(member.depth - 1, 6)))}
                        {memberTitle(member)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="st-field">
                  <span className="st-label">成员预设</span>
                  <select
                    className="st-select"
                    value={form.presetId}
                    onChange={event => { setForm(current => ({ ...current, presetId: event.target.value })) }}
                    disabled={processing}
                  >
                    <option value="">继承父级当前组合</option>
                    {presets.map(preset => (
                      <option key={preset.id} value={preset.id} disabled={preset.broken !== undefined}>
                        {preset.name || preset.id}{preset.isDefault ? '（当前默认）' : ''}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="st-field-row">
                <label className="st-field">
                  <span className="st-label">成员标签（显示用）</span>
                  <input
                    className="st-input"
                    value={form.label}
                    maxLength={200}
                    onChange={event => { setForm(current => ({ ...current, label: event.target.value })) }}
                    placeholder="例如：需求评审"
                    disabled={processing}
                  />
                  <span className="st-hint">在面板和 list_agents 里显示；不写进系统提示词。</span>
                </label>
                <label className="st-field">
                  <span className="st-label">代理名称（模型互称用，可选）</span>
                  <input
                    className="st-input"
                    value={form.name}
                    maxLength={32}
                    onChange={event => { setForm(current => ({ ...current, name: event.target.value })) }}
                    placeholder="留空自动生成 agent-N"
                    disabled={processing}
                    spellCheck={false}
                  />
                  <span className="st-hint">模型用它寻址，例如 reviewer；嵌套后是 reviewer/checker。</span>
                </label>
              </div>
              <label className="st-field">
                <span className="st-label">初始任务（可选）</span>
                <textarea
                  className="st-textarea"
                  value={form.prompt}
                  maxLength={100000}
                  rows={4}
                  onChange={event => { setForm(current => ({ ...current, prompt: event.target.value })) }}
                  placeholder="这个成员要做什么？请把必要背景和验收标准写清楚。留空则先保存为待启动成员。"
                  disabled={processing}
                />
                <span className="st-hint">子成员会收到这条任务；父成员不会自动看到任务内容或完成通知。职责请用角色预设或在任务里写清。</span>
              </label>
              <div className="st-actions">
                <button type="submit" className="st-button st-button-primary" disabled={processing}>
                  {processing ? '处理中…' : form.prompt.trim().length === 0 ? '添加待启动成员' : '添加成员'}
                </button>
                <span className="st-hint">填写任务会立即创建并开始；留空则只保存成员配置，之后再启动。</span>
              </div>
              <p className="st-hint">待启动成员还没有创建子代理会话，不占同时在线名额；“启动”时才真正创建子代理。</p>
            </form>

            {pendingStart === null
              ? null
              : (
                <form className="st-form st-start-form" ref={startPanelRef} onSubmit={event => { void startPendingMember(event) }}>
                  <div className="st-section-head">
                    <h3 className="st-section-title">启动待启动成员 · {memberTitle(pendingStart.member)}</h3>
                    <p className="st-section-desc">这个成员还没有创建会话。填写初始任务并确认后，才会在所选父成员下创建真正的子代理。</p>
                  </div>
                  <div className="st-field-row">
                    <label className="st-field">
                      <span className="st-label">父成员</span>
                      <input
                        className="st-input"
                        value={parentChoices.find(member => member.id === pendingStart.member.parentId)?.label
                          || (pendingStart.member.parentId === state.rootSessionId
                            ? (state.rootTitle || '团队根')
                            : pendingStart.member.parentId)}
                        disabled
                        readOnly
                      />
                    </label>
                    <label className="st-field">
                      <span className="st-label">成员预设</span>
                      <select
                        className="st-select"
                        value={pendingStart.presetId}
                        onChange={event => {
                          setPendingStart(current => current === null ? current : { ...current, presetId: event.target.value })
                        }}
                        disabled={processing}
                      >
                        <option value="">继承父级当前组合</option>
                        {presets.map(preset => (
                          <option key={preset.id} value={preset.id} disabled={preset.broken !== undefined}>
                            {preset.name || preset.id}{preset.isDefault ? '（当前默认）' : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="st-field">
                    <span className="st-label">初始任务</span>
                    <textarea
                      className="st-textarea"
                      value={pendingStart.prompt}
                      maxLength={100000}
                      rows={4}
                      onChange={event => {
                        setPendingStart(current => current === null ? current : { ...current, prompt: event.target.value })
                      }}
                      placeholder="这个成员要做什么？请把必要背景和验收标准写清楚。"
                      disabled={processing}
                    />
                  </label>
                  <div className="st-actions">
                    <button type="submit" className="st-button st-button-primary" disabled={processing}>
                      {processing ? '处理中…' : '确认启动'}
                    </button>
                    <button
                      type="button"
                      className="st-button st-button-outline"
                      onClick={() => { setPendingStart(null) }}
                      disabled={processing}
                    >
                      取消
                    </button>
                  </div>
                </form>
              )}

            <div className="st-tree">
              {members.length === 0
                ? <div className="st-empty">团队里还没有子代理成员。填写上方内容并添加一个，初始任务留空会保存为待启动成员。</div>
                : renderTree({
                  parentId: state.rootSessionId,
                  depth: 1,
                  childrenByParent,
                  visible,
                  presets,
                  processing,
                  onOpen: openMember,
                  onAddChild: chooseParent,
                  onArchive: archiveMember,
                  onStartPending: choosePendingStart,
                  onRemovePending: removePendingMember,
                })}
            </div>

            {archivedMembers.length === 0
              ? null
              : (
                <details
                  className="st-archived"
                  open={archivedOpen}
                  onToggle={event => { setArchivedOpen(event.currentTarget.open) }}
                >
                  <summary>已移出成员（{archivedMembers.length}）</summary>
                  <div className="st-archived-list">
                    {archivedMembers.map(member => (
                      <div key={member.id} className="st-archived-row">
                        <span>{memberTitle(member)}</span>
                        <button
                          type="button"
                          className="st-button st-button-outline"
                          onClick={() => { void restoreMember(member) }}
                          disabled={processing}
                        >
                          恢复显示
                        </button>
                      </div>
                    ))}
                  </div>
                </details>
              )}

            <p className="st-hint">
              “移出”会隐藏该成员及其整个后代，并停止它们当前的工作；会话历史仍然保留。已移出成员也可以恢复显示。工作区/侧栏的「子代理」区域仍会显示官方目录中的会话。
            </p>
          </>
        )}
    </section>
  )
}

export const inject = ['slots']

/** 注册会话面板中的子代理团队区域。 */
export function apply(ctx) {
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.plugin = 'dsh-subagent-studio'
    style.textContent = STYLE
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'subagent-studio: styles')

  ctx.effect(() => ctx.slots.inject('conversation.session.panel.section', () => ctx.slots.register({
    name: 'conversation.session.panel.section',
    id: 'subagent-team',
    order: 210,
    label: '子代理团队',
    inject: () => ({
      openSession(address) {
        ctx.get('uiWorkspace')?.openSession(address)
      },
    }),
  }, TeamSection)), 'subagent-studio: session panel section')

  ctx.effect(() => ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
    name: 'conversation.input.dock',
    id: 'subagent-root-name',
    order: 60,
    label: '根代理名称',
  }, RootNameDock)), 'subagent-studio: root name dock')
}
