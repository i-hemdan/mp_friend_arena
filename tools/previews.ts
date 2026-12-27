// Refresh setup thumbnails from the real maps, with no menu or test
// controls in the shipped renderer. Pass map IDs to update just those maps.
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import type { MapId } from '../src/maps/index.ts'

// Camera, point of interest, vertical field of view, match time.
type Lens = [number, number, number, number, number, number, number, number]
const views: Record<MapId, Lens> = {
  vault: [0.7, 1.68, -10.9, 0, 1.8, -20, 67, 2.7],
  spillway: [1.1, 4.97, 4.7, 25, 6.2, 0, 64, 5.5],
  switchyard: [-2.3, 4.08, -16.9, -5, 4.7, -37, 63, 5.6],
  turbine: [-12.2, 4.92, -5, 0, 1.16, -1, 68, 7],
  relay: [-35, 1.66, 20, -28.36, 2.95, 14.16, 68, 5.7],
  grand: [-5, 5.22, 10.6, 3, 2.8, -2, 70, 6.42],
  metro: [-30.7, 4.92, -18.4, -6, 3.4, -15, 70, 31],
  court: [-7, 1.7, -1, -4.5, 4.45, 25, 65, 6.42],
  storm: [-12, 1.65, -16, -1, 2, -23, 61, 6.42],
}
const folder = 'src/maps/previews'
const filter = process.argv.slice(2)
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, open: false, hmr: false, watch: null },
})
await server.listen()
const browser = await chromium.launch({
  channel: process.env.ARENA_BROWSER === 'msedge' ? 'msedge' : 'chrome',
  headless: true,
  args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  await mkdir(folder, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1200, height: 960 } })
  await page.goto(server.resolvedUrls!.local[0])
  await page.waitForSelector('#solo svg')
  for (const id of Object.keys(views) as MapId[]) {
    if (filter.length && !filter.includes(id)) continue
    const data = await page.evaluate(
      async ({ id, lens }) => {
        const root = '/tools/'
        const { captureMap } = (await import(root + 'arena-art.ts')) as typeof import('./arena-art.ts')
        return captureMap(id, lens)
      },
      { id, lens: views[id] },
    )
    if (!data.startsWith('data:image/webp;base64,')) throw Error('Missing WebP encoder')
    await writeFile(folder + '/' + id + '.webp', Buffer.from(data.split(',')[1], 'base64'))
    console.log('Captured ' + id)
  }
} finally {
  await browser.close()
  await server.close()
}
