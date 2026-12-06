import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist', { recursive: true })
cpSync('src', 'dist', { recursive: true })
const html = readFileSync('dist/index.html', 'utf8').replace('__BUILD__', new Date().toISOString().slice(0, 16))
writeFileSync('dist/index.html', html)
console.log('built orb-catch')
