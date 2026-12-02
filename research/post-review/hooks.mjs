import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { transformSync } from '/Users/lionheart/Desktop/my-world/pwb_hw0/react-app/node_modules/rolldown/dist/utils-index.mjs'
export async function resolve(specifier, context, next) {
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !path.extname(specifier) && context.parentURL) {
    const base = path.dirname(fileURLToPath(context.parentURL))
    for (const ext of ['.js', '.jsx', '/index.js']) {
      const p = path.resolve(base, specifier + ext)
      if (existsSync(p)) return next(pathToFileURL(p).href, context)
    }
  }
  if (specifier.endsWith('.css') || specifier.includes('?worker') || specifier.includes('?raw')) {
    return { url: 'data:text/javascript,export default {}', shortCircuit: true }
  }
  return next(specifier, context)
}
export async function load(url, context, next) {
  if (url.endsWith('.jsx')) {
    const file = fileURLToPath(url)
    const src = readFileSync(file, 'utf8')
    const r = transformSync(file, src, { jsx: { runtime: 'automatic' } })
    return { format: 'module', source: r.code, shortCircuit: true }
  }
  return next(url, context)
}
