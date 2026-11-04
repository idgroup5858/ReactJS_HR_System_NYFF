// Tarjima tekshiruvi: kodda `t("...")` bilan ishlatilgan har bir o'zbekcha matn
// src/i18n/ru.ts lug'atida borligini va lug'atda ortiqcha kalit yo'qligini tekshiradi.
// Ishlatish: node scripts/i18n-check.mjs        (--list — hamma kalitlarni chiqaradi)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'src')

const files = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(ts|tsx)$/.test(entry.name) && !full.endsWith(path.join('i18n', 'ru.ts'))) files.push(full)
  }
}
walk(src)

const unescape = (body) => body.replace(/\\(.)/g, '$1')

// t('...'), t("...") — birinchi argument matn bo'lishi kerak (ko'p qatorli chaqiruvlar ham).
const CALL = /\bt\(\s*(['"])((?:\\.|(?!\1)[^\\\n])*)\1/g
const used = new Map()
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8')
  for (const match of text.matchAll(CALL)) {
    const key = unescape(match[2])
    if (!used.has(key)) used.set(key, path.relative(root, file))
  }
}

const ruSource = fs.readFileSync(path.join(src, 'i18n', 'ru.ts'), 'utf8')
const ENTRY = /^\s*(['"])((?:\\.|(?!\1)[^\\\n])*)\1\s*:/gm
const defined = new Set()
for (const match of ruSource.matchAll(ENTRY)) defined.add(unescape(match[2]))

if (process.argv.includes('--list')) {
  for (const key of [...used.keys()].sort()) console.log(JSON.stringify(key))
  process.exit(0)
}

const missing = [...used.keys()].filter((key) => !defined.has(key))
const extra = [...defined].filter((key) => !used.has(key))

for (const key of missing) console.log(`yo'q:     ${JSON.stringify(key)}   (${used.get(key)})`)
for (const key of extra) console.log(`ortiqcha: ${JSON.stringify(key)}`)
console.log(`\nIshlatilgan: ${used.size}, lug'atda: ${defined.size}, yo'q: ${missing.length}, ortiqcha: ${extra.length}`)
process.exit(missing.length ? 1 : 0)
