// Bundle src/main.js (+ three) with esbuild and copy index.html. Runs offline in the hub build.
import { build } from 'esbuild'
import { cpSync, mkdirSync, rmSync, statSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist', { recursive: true })
await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm',
  target: 'es2020', outfile: 'dist/main.js', legalComments: 'eof',
})
cpSync('src/index.html', 'dist/index.html')
const js = readFileSync('dist/main.js')
console.log(`main.js ${(statSync('dist/main.js').size / 1024).toFixed(1)} KB, gzip ${(gzipSync(js).length / 1024).toFixed(1)} KB`)
