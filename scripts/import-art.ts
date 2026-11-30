/**
 * 원본 그림(1254×1254)을 앱용 WebP로 가져오기
 *   node scripts/import-art.ts animal    <원본.png> <id>   → public/animals/<id>.webp (208×256)
 *   node scripts/import-art.ts accessory <원본.png> <id>   → public/accessories/<id>.webp (208×256, 데일루미 위에 겹침)
 *                                                          + public/accessories/icons/<id>.webp (96×96 아이콘)
 * 데일루미와 액세서리를 같은 영역(BOX)으로 잘라야 겹쳤을 때 위치가 맞습니다.
 * 새 그림이 BOX 밖으로 나가면 경고 — 그때는 BOX를 넓혀 모든 그림을 다시 가져와야 합니다.
 * 원본 위치: C:/my-project-assets/dailumi/{animals,accessories}/...
 */
import { createRequire } from 'node:module'
import { join } from 'node:path'

const sharp = createRequire(import.meta.url)('sharp') as typeof import('sharp')
const ROOT = join(import.meta.dirname, '..')
const BOX = { left: 161, top: 44, width: 930, height: 1144 }
const SIZE = { width: 208, height: 256 }
const WEBP = { quality: 90, alphaQuality: 100, effort: 6 }

const [kind, src, id] = process.argv.slice(2)
if (!['animal', 'accessory'].includes(kind) || !src || !id || !/^[a-z0-9_]+$/.test(id)) {
  console.error('사용법: node scripts/import-art.ts <animal|accessory> <원본.png> <id(영소문자·숫자·_)>')
  process.exit(1)
}

// 그림이 BOX 안에 있는지 (거의 투명한 픽셀은 무시)
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
let outside = 0
for (let y = 0; y < info.height; y++)
  for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] <= 40) continue
    if (x < BOX.left || y < BOX.top || x >= BOX.left + BOX.width || y >= BOX.top + BOX.height) outside++
  }
if (info.width !== 1254 || info.height !== 1254) console.warn(`⚠️ ${src}: 크기가 1254×1254가 아님 (${info.width}×${info.height})`)
if (outside) console.warn(`⚠️ ${src}: ${outside}픽셀이 자르는 영역 밖에 있어 잘립니다`)

const dir = kind === 'animal' ? 'animals' : 'accessories'
await sharp(src)
  .extract(BOX)
  .resize(SIZE)
  .webp(WEBP)
  .toFile(join(ROOT, 'public', dir, `${id}.webp`))

if (kind === 'accessory') {
  // 아이콘: 아이템만 잘라 92×92 안에 맞추고 2px 여백 → 96×96
  const item = await sharp(src).trim({ threshold: 1 }).toBuffer()
  await sharp(item)
    .resize(92, 92, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 2, bottom: 2, left: 2, right: 2, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp(WEBP)
    .toFile(join(ROOT, 'public', 'accessories', 'icons', `${id}.webp`))
}
console.log(`· ${kind} ${id} ← ${src}`)
