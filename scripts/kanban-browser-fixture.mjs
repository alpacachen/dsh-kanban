import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

// The caller intercepts API requests. Stop before Cordis mounts the live profile,
// then use DSH's registered React provider and compiled theme/primitive resources.
export async function loadKanbanFixture(page, base) {
  await page.addInitScript(() => {
    let loader
    Object.defineProperty(window, '__ModuleLoader__', {
      configurable: true, get: () => loader,
      set(value) {
        loader = value
        const create = value.create
        value.create = function (options) {
          window.__kanbanTestModules = create.call(this, options)
          throw new Error('KANBAN_TEST_BOOT_STOP')
        }
      },
    })
  })
  const response = await page.goto(base)
  assert.ok(![401, 403].includes(response?.status()), 'Supply a current test Host cookie via DSH_TEST_COOKIE.')
  await page.waitForFunction(() => window.__kanbanTestModules)
  await page.evaluate(async () => {
    const modules = window.__kanbanTestModules
    for (const id of ['react', 'primitives', 'theme']) await modules.import('@deepseek-ai/dsh-client-ui-' + id)
    for (const record of modules.activeRecords()) {
      if (!['@deepseek-ai/dsh-client-ui-theme', '@deepseek-ai/dsh-client-ui-primitives'].includes(record.id)) continue
      const sheets = Object.values(record.meta().stylesheets)
      if (!sheets.length) throw Error('Missing DSH styles for ' + record.id)
      const style = document.createElement('style')
      style.textContent = sheets.map(sheet => sheet.text({ asset: ref => modules.resolveAsset(ref) })).join('\n')
      document.head.append(style)
    }
    document.body.removeAttribute('data-ds-dark-theme')
    if (!getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base')) throw Error('Missing DSH theme')
    const id = '@alpacachen/dsh-kanban'
    if (modules.manifest.modules.some(row => row.id === id)) await modules.prefetch(id)
    modules.invalidate(id)
  })
  await page.addScriptTag({ path: fileURLToPath(new URL('../lib/client.js', import.meta.url)) })
}
