// Produce a double-clickable game alongside the normal hosted Vite build.
// Keep all inputs in the same source tree, including the menu and Web Audio.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
import { soundFiles } from '../src/audio.ts'

async function asset(path: string, type: string) {
  return 'data:' + type + ';base64,' + (await readFile('public/' + path)).toString('base64')
}
const audio = Object.fromEntries(
  await Promise.all(soundFiles.map(async name => [name, await asset('audio/' + name + '.wav', 'audio/wav')])),
)
const result = await build({
  configFile: false,
  define: { __PACKED_SOUNDS__: JSON.stringify(audio) },
  build: {
    write: false,
    copyPublicDir: false,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: () => true,
    rolldownOptions: {
      input: 'src/main.ts',
      output: { codeSplitting: false },
    },
  },
})
if (!('output' in result)) throw Error('Expected one portable build.')
const script = result.output.find(file => file.type === 'chunk')
const styles = result.output.find(file => file.type === 'asset' && file.fileName.endsWith('.css'))
if (result.output.length !== 2 || !script || styles?.type !== 'asset')
  throw Error(
    'Expected only the game script and stylesheet. Received ' + result.output.map(item => item.fileName),
  )

const css = String(styles.source).replaceAll('/cover.png', await asset('cover.png', 'image/png'))
const code = script.code.replace(/<\/script/gi, '<\\/script')
const html = (await readFile('index.html', 'utf8'))
  .replaceAll('/mark.svg', await asset('mark.svg', 'image/svg+xml'))
  .replace('<link rel="preload" href="/cover.png" as="image" />', () => '<style>' + css + '</style>')
  .replace(
    '<script type="module" src="/src/main.ts"></script>',
    () => '<script type="module">' + code + '</script>',
  )
if (!html.includes('<style>') || !html.includes('<script type="module">'))
  throw Error('The menu template is missing a portable build insertion point.')
await mkdir('builds', { recursive: true })
await writeFile('builds/Sublevel.html', html)
console.log('Wrote builds/Sublevel.html (' + (Buffer.byteLength(html) / 1024 ** 2).toFixed(1) + ' MiB)')
