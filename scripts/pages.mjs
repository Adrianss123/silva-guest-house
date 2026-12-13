import { mkdir, readFile, writeFile } from 'node:fs/promises'

const base = 'https://adrianss123.github.io/silva-guest-house'
const html = await readFile('dist/index.html', 'utf8')
const sitemap = await readFile('dist/sitemap.xml', 'utf8')
for (const [, path] of sitemap.matchAll(/<loc>([/a-z-]+)<[/]loc>/g)) {
  if (path === '/') continue
  await mkdir('dist' + path, { recursive: true })
  await writeFile('dist' + path + '/index.html', html)
}
await writeFile('dist/sitemap.xml', sitemap.replaceAll('<loc>/', '<loc>' + base + '/'))
await writeFile('dist/404.html', html)
await writeFile('dist/.nojekyll', '')
