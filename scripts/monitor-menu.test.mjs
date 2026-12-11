import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
let roles = ['R_SUPER']
const cache = new Map()
const replacements = {
  '@/store/modules/user': { useUserStore: () => ({ info: { roles } }) },
  '@/hooks/core/useAppMode': { useAppMode: () => ({ isFrontendMode: { value: true } }) },
  '@/api/system-manage': {
    fetchGetMenuList: () => {
      throw new Error('Frontend menu mode must not depend on database menus')
    }
  },
  '@/utils': { formatMenuTitle: (value) => value }
}

function load(filename) {
  if (cache.has(filename)) return cache.get(filename).exports
  const module = { exports: {} }
  cache.set(filename, module)
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText
  const require = (name) => {
    if (Object.hasOwn(replacements, name)) return replacements[name]
    if (!name.startsWith('.')) throw new Error(`Unexpected dependency: ${name}`)
    const target = resolve(dirname(filename), name)
    return load(existsSync(`${target}.ts`) ? `${target}.ts` : resolve(target, 'index.ts'))
  }
  new Function('require', 'module', 'exports', compiled)(require, module, module.exports)
  return module.exports
}

test('frontend-mode monitor route is registered, resolves to its view and respects roles', async () => {
  const { MenuProcessor } = load(resolve(root, 'src', 'router', 'core', 'MenuProcessor.ts'))
  const processor = new MenuProcessor()
  roles = ['R_SUPER']
  const menus = await processor.getMenuList()
  const monitor = menus
    .find((item) => item.path === '/system')
    ?.children?.find((item) => item.path === '/system/monitor')
  assert.ok(
    monitor,
    'Super administrator must see the monitor entry in the actual frontend route modules'
  )
  assert.equal(monitor.name, 'SystemMonitor')
  assert.ok(existsSync(resolve(root, 'src', 'views', `.${monitor.component}`, 'index.vue')))
  roles = ['R_ADMIN']
  const ordinary = await processor.getMenuList()
  assert.ok(
    !ordinary
      .find((item) => item.path === '/system')
      ?.children?.some((item) => item.path === '/system/monitor'),
    'Ordinary administrators must not see the protected entry'
  )
})
