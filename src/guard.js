/**
 * 宿主侧模型创建禁令：让当前 profile 中的所有 Agent 都不能通过模型工具
 * 创建子代理。用户团队入口走宿主 API，不受此禁令影响。
 */

import { isModelCreationTool } from './team-util.js'

const FIXED_DENY = ['subagent', 'subagent_fork', 'workflow', 'ralph']

function deniedNames(agent) {
  const names = new Set(FIXED_DENY)
  try {
    for (const tool of agent.ctx.tools.getAll()) {
      if (isModelCreationTool(tool.name)) names.add(tool.name)
    }
  } catch {
    // 工具服务暂时不可查询时，固定名单仍会挡住标准创建工具。
  }
  return [...names]
}

/**
 * 为每个 Agent 安装模型创建禁令。返回一个释放函数，供插件卸载时撤销。
 * @param {any} ctx 宿主 Cordis 上下文。
 * @returns {() => void} 卸载时撤销所有已安装限制的函数。
 */
export function installModelCreationBlock(ctx) {
  const installed = new Map()
  const disposeAgent = agent => {
    const disposers = installed.get(agent)
    if (disposers === undefined) return
    installed.delete(agent)
    for (const dispose of disposers) {
      try {
        dispose()
      } catch {
        // 作用域可能已经随 Agent 释放。
      }
    }
  }
  const install = agent => {
    if (installed.has(agent)) return
    const disposers = []
    try {
      disposers.push(agent.ctx.tools.restrict({ deny: deniedNames(agent) }))
      disposers.push(agent.ctx.tools.guard(exec => (
        isModelCreationTool(exec.name)
          ? '子代理只能由用户在「子代理团队」面板中手动创建。'
          : undefined
      )))
      installed.set(agent, disposers)
    } catch (error) {
      for (const dispose of disposers) {
        try {
          dispose()
        } catch {
          // 只清理本次已安装的部分。
        }
      }
      ctx.logger?.warn?.(`subagent-studio: 无法为 Agent ${agent.id} 安装模型创建禁令：${String(error)}`)
    }
  }
  const stopCreated = ctx.on('agent/created', ({ agent }) => { install(agent) })
  const stopDisposed = ctx.on('agent/disposed', ({ agent }) => { disposeAgent(agent) })
  const agents = ctx.get('agents')
  if (agents !== undefined && typeof agents.list === 'function') {
    for (const agent of agents.list()) install(agent)
  }
  return () => {
    stopCreated?.()
    stopDisposed?.()
    for (const agent of [...installed.keys()]) disposeAgent(agent)
  }
}
