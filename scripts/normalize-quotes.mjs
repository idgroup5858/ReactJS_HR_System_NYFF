// t('...\'...') → t("...'...") — kalitlar bir xil yozilsin (i18n tekshiruvi uchun).
// Ishlatish: node scripts/normalize-quotes.mjs
import fs from 'node:fs'
import path from 'node:path'

const files = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full)
  }
}
walk(process.argv[2] ?? 'src')

let changed = 0
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8')
  const out = src.replace(/\bt\('((?:[^'\\\n]|\\.)*)'/g, (match, body) => {
    if (!body.includes("\\'")) return match
    const text = body.replace(/\\'/g, "'")
    if (text.includes('"')) return match
    return `t("${text}"`
  })
  if (out !== src) {
    fs.writeFileSync(file, out)
    changed++
    console.log('fixed', file)
  }
}
console.log('files changed:', changed)
