import { build } from 'vite'
import { cp, readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
await build({
  build: {
    lib: {
      entry: 'src/main.js',
      name: 'CityTable',
      formats: ['iife'],
      fileName: () => 'city.js',
      cssFileName: 'city',
    },
    emptyOutDir: true,
  },
})
for (const file of [
  ...(await readdir('.')).filter((x) => x.endsWith('.js') || x.endsWith('.webmanifest')),
  'styles.css',
  'images',
  'audio',
  'LICENSE',
]) {
  await cp(file, 'dist/' + file, { recursive: true })
}
for (const face of ['sora', 'inter'])
  await cp('node_modules/@fontsource-variable/' + face + '/LICENSE', 'dist/' + face + '-LICENSE.txt')
await cp('node_modules/three/LICENSE', 'dist/three-LICENSE.txt')
const html = (await readFile('index.html', 'utf8'))
  .replace(/<link [^>]*fonts\.g[^>]+>/g, '')
  .replace(/<link rel="preload" as="(image|worker)"[^>]*>/g, '')
  .replace('font-src https:', "font-src 'self' data: https:")
  .replace('</head>', '<link rel="stylesheet" href="city.css"></head>')
  .replace('</body>', '<script src="city.js"></script></body>')
await writeFile('dist/index.html', html)
const files = (await readdir('dist', { recursive: true }))
  .filter((x) => x.includes('.') && x !== 'sw.js')
  .map((x) => x.replaceAll('\\', '/'))
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(await readFile('dist/' + file))
const sw = await readFile('sw.js', 'utf8')
hash.update(sw)
await writeFile(
  'dist/sw.js',
  `const CACHE_NAME='monopoly-cache-${hash.digest('hex').slice(0, 16)}';
const PRECACHE_URLS=${JSON.stringify(['./', ...files])};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(PRECACHE_URLS))));
` + sw.slice(sw.indexOf('self.addEventListener("activate"')),
)
