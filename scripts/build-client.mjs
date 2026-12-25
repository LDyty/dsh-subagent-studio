/**
 * 构建浏览器端 lazy-CJS 插件工厂。React 由 shell 的模块表提供。
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const project = resolve(here, '..')
const configured = process.env.DSH_HARNESS_ROOT
const candidates = [
  configured,
  resolve(project, '..', 'deepseek-harness'),
  resolve(project, '..', 'deepseek-harness-test1'),
  resolve(project, '..', 'dsh-workspace', 'deepseek-harness'),
].filter(value => typeof value === 'string' && value.length > 0)

const harness = candidates.find(value => {
  try {
    createRequire(join(value, 'package.json')).resolve('tsdown')
    return true
  } catch {
    return false
  }
})
if (harness === undefined) {
  console.error('[subagent-studio] client build needs a DSH checkout with tsdown installed; set DSH_HARNESS_ROOT')
  process.exit(1)
}

const manifest = JSON.parse(readFileSync(join(project, 'package.json'), 'utf8'))
const harnessRequire = createRequire(join(harness, 'package.json'))
const tsdownEntry = harnessRequire.resolve('tsdown')
const { Rolldown } = await import(pathToFileURL(tsdownEntry).href)

const bundle = await Rolldown.rolldown({
  input: join(project, 'src', 'client.jsx'),
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
  platform: 'browser',
  transform: { jsx: 'react-jsx' },
})
const generated = await bundle.generate({
  format: 'cjs',
  exports: 'named',
  sourcemap: false,
})
const chunk = generated.output.find(output => output.type === 'chunk')
if (chunk === undefined) throw new Error(`build-client: rolldown produced no chunk for ${manifest.name}`)

const banner = `window.__ModuleLoader__.load({ id: ${JSON.stringify(manifest.name)}, factory: (require) => {\n`
const intro = 'var module = { exports: {} }; var exports = module.exports;\n'
const footer = '\nreturn module.exports;\n} });\n'
const output = `${banner}${intro}${chunk.code}\n${footer}`
const target = join(project, 'lib', 'client.js')
mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, output)
console.log(`[subagent-studio] client bundle: ${target} (${Buffer.byteLength(output)} bytes)`)
