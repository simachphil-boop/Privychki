import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.DAYFLOW_PLAYWRIGHT_PATH ?? 'playwright')
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true } })
if (!server.httpServer.listening) await once(server.httpServer, 'listening')

let browser
try {
  const { port } = server.httpServer.address()
  const origin = `http://127.0.0.1:${port}/`
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(10_000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.clock.install()

  await page.goto(origin)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('button', { name: /Journal/ }).click()
  await page.getByRole('button', { name: 'Add 1 habit', exact: true }).click()
  await page.getByRole('button', { name: 'Not now', exact: true }).click()
  await page.getByRole('button', { name: 'Mark: Journal', exact: true }).click()
  await page.getByRole('button', { name: 'Unmark: Journal', exact: true }).click()
  await page.getByRole('button', { name: 'Mark: Journal', exact: true }).click()
  assert.equal(await page.locator('.today-page .room-scene').count(), 0, 'Today has no room illustration')
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Tasks', exact: true }).click()
  await page.getByRole('heading', { name: 'Tasks', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Add task', exact: true }).click()
  await page.getByRole('textbox', { name: 'Task title' }).fill('Pack the bag')
  await page.locator('.sheet__foot').getByRole('button', { name: 'Add task', exact: true }).click()
  await page.getByText('Pack the bag', { exact: true }).waitFor()
  await page.goto(origin + '#/today')
  await page.getByText('Pack the bag', { exact: true }).waitFor()

  await page.goto(origin + '#/profile')
  await page.locator('.character-editor summary').click()
  await page.getByLabel('Character', { exact: true }).selectOption('owl')
  await page.getByLabel('Style', { exact: true }).selectOption('pixel')
  const portrait = page.locator('.character-editor__preview canvas[data-portrait=live]')
  await portrait.waitFor()
  const ordinary = await portrait.evaluate(canvas => canvas.toDataURL())
  await page.getByRole('button', { name: 'Reminder', exact: true }).click()
  await page.waitForFunction(before => document.querySelector('.character-editor__preview canvas').toDataURL() !== before, ordinary)
  await page.getByRole('button', { name: 'Save avatar', exact: true }).click()
  await page.reload()
  await page.locator('.identity__avatar canvas').waitFor()
  await page.locator('.character-editor summary').click()
  assert.equal(await page.getByLabel('Character', { exact: true }).inputValue(), 'owl')
  assert.equal(await page.getByLabel('Style', { exact: true }).inputValue(), 'pixel')

  await page.goto(origin + '#/room')

  await page.getByRole('heading', { name: 'My room', exact: true }).waitFor()
  const scene = page.getByRole('img', { name: 'Isometric illustration of your room' })
  await scene.evaluate((img) => img.decode())
  await page.getByRole('button', { name: 'Buy Potted fern for 40 points' }).click()
  await page.getByRole('img', { name: 'Potted fern' }).waitFor()
  await page.reload()
  await page.getByRole('img', { name: 'Potted fern' }).waitFor()
  await page.locator('.room-editor summary').click()
  await page.getByRole('button', { name: 'Forest', exact: true }).click()
  assert.equal(await page.locator('.room-layer').count(), 7)
  await page.getByRole('button', { name: 'Window light', exact: true }).click()
  await page.getByRole('button', { name: 'Lilac', exact: true }).click()
  await page.reload()
  const windowLayer = page.locator('.room-layer[data-layer="window"]')
  await windowLayer.waitFor({ state: 'attached' })
  assert.equal(await windowLayer.evaluate(el => el.style.getPropertyValue('--layer-color')), '#baa4d0')

  await page.goto(origin + '#/focus')
  await page.getByRole('button', { name: /Stopwatch/ }).click()
  await page.getByRole('button', { name: 'Start session', exact: true }).click()
  await page.clock.fastForward(125_000)
  await page.getByRole('button', { name: 'Finish and save', exact: true }).click()
  await page.getByText('Points earned: 2', { exact: true }).waitFor()
  await page.goto(origin + '#/room')
  await page.locator('.room-coins--large').getByText('22', { exact: true }).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Room fits a narrow viewport')
  await page.setViewportSize({ width: 1440, height: 900 })
  assert.ok(await page.locator('.room-page').evaluate(el => el.clientWidth > 900), 'Room uses the available space on desktop')
  assert.deepEqual(errors, [], 'Browser emitted no uncaught errors')
  console.log('Browser smoke passed: onboarding, compact Today, tasks, avatar, room purchase/editor, stopwatch, and responsive layout.')
} finally {
  try {
    await browser?.close()
  } finally {
    await new Promise((resolve, reject) => server.httpServer.close((err) => err ? reject(err) : resolve()))
  }
}
