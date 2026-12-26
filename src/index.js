/**
 * dsh-subagent-studio 宿主端：提供用户团队状态、添加成员和归档接口，
 * 并在加载期间禁止模型自行创建子代理。
 */

import { installModelCreationBlock } from './guard.js'
import { SubagentTeam, SubagentTeamError } from './team.js'

export const name = 'subagent-studio'
export const inject = ['subagents']

const API_PREFIX = '/api/subagent-studio'
const MAX_BODY_BYTES = 1024 * 1024

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function errorStatus(error) {
  if (error instanceof SubagentTeamError) return error.status
  const code = typeof error === 'object' && error !== null ? error.code : undefined
  switch (code) {
    case 'DUPLICATE_AGENT_NAME':
    case 'DUPLICATE_CHILD':
      return 409
    case 'INVALID_AGENT_NAME':
    case 'DEPTH_EXCEEDED':
    case 'PRESET_UNAVAILABLE':
      return 422
    case 'ACTIVATION_LIMIT_REACHED':
      return 429
    case 'UNAUTHORIZED':
      return 403
    case 'NOT_RESUMABLE':
    case 'CONTINUATION_UNAVAILABLE':
      return 409
    default:
      return 500
  }
}

async function readJson(request) {
  const header = request.headers.get('content-type') ?? ''
  if (!header.toLowerCase().includes('application/json')) {
    throw new SubagentTeamError(415, '请求必须使用 application/json')
  }
  const text = await request.text()
  if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) {
    throw new SubagentTeamError(413, '请求体不能超过 1 MB')
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new SubagentTeamError(400, '请求体不是有效 JSON')
  }
}

function handle(run, logger) {
  return async request => {
    try {
      return json({ ok: true, ...await run(request) })
    } catch (error) {
      const status = errorStatus(error)
      if (status === 500) logger?.error?.(error)
      return json({ ok: false, error: errorMessage(error) }, status)
    }
  }
}

/**
 * 挂载宿主插件。
 * @param {any} ctx 宿主 Cordis 上下文。
 */
export async function apply(ctx) {
  const team = new SubagentTeam(ctx)
  const logger = ctx.logger
  ctx.effect(() => () => team.dispose(), 'subagent-studio: team service')
  ctx.effect(() => installModelCreationBlock(ctx), 'subagent-studio: model creation block')

  ctx.inject(['connection'], scope => {
    const routes = [
      {
        path: `${API_PREFIX}/state`,
        methods: ['GET'],
        requestBody: 'buffered',
        fetch: handle(async request => {
          const sessionId = new URL(request.url).searchParams.get('sessionId') ?? ''
          if (sessionId.length === 0) throw new SubagentTeamError(422, '缺少 sessionId')
          return team.state(sessionId, request.signal)
        }, logger),
      },
      {
        path: `${API_PREFIX}/root-name`,
        methods: ['GET', 'POST'],
        requestBody: 'buffered',
        fetch: handle(async request => {
          if (request.method === 'GET') {
            const sessionId = new URL(request.url).searchParams.get('sessionId') ?? ''
            if (sessionId.length === 0) throw new SubagentTeamError(422, '缺少 sessionId')
            return team.rootNameInfo(sessionId, request.signal)
          }
          if (request.method === 'POST') {
            return team.setRootName(await readJson(request), request.signal)
          }
          throw new SubagentTeamError(405, '不支持的请求方法')
        }, logger),
      },
      {
        path: `${API_PREFIX}/add`,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: handle(async request => team.add(await readJson(request), request.signal), logger),
      },
      {
        path: `${API_PREFIX}/pending/start`,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: handle(async request => team.startPending(await readJson(request), request.signal), logger),
      },
      {
        path: `${API_PREFIX}/pending/remove`,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: handle(async request => team.removePending(await readJson(request), request.signal), logger),
      },
      {
        path: `${API_PREFIX}/archive`,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: handle(async request => team.archive(await readJson(request), request.signal), logger),
      },
    ]
    for (const route of routes) {
      scope.effect(() => scope.connection.fetch.register(route), `subagent-studio: ${route.path}`)
    }
  })

  await team.init()
  await team.applyRootNames()
}
