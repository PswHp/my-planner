/**
 * 그림을 WebP로 바꾸기: `npm run images:webp`
 * public/animals, public/accessories, public/accessories/icons 안의 .png를 같은 이름의 .webp로 바꾸고 .png는 지웁니다.
 * 새 그림을 넣을 때: 지금처럼 잘라서 .png로 넣은 다음 이 명령을 실행하세요. (이미 .webp만 있으면 아무 일도 안 함)
 * 품질 90 · 투명도 무손실 — 눈으로는 원본과 구분이 안 되고 용량은 약 1/4.
 */
import { readdirSync, statSync, unlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const sharp = createRequire(import.meta.url)('sharp') as typeof import('sharp')
const DIRS = ['public/animals', 'public/accessories', 'public/accessories/icons']

let before = 0
let after = 0
let count = 0
for (const dir of DIRS) {
  for (const f of readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.png'))) {
    const png = join(ROOT, dir, f)
    const webp = png.replace(/\.png$/, '.webp')
    await sharp(png).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(webp)
    before += statSync(png).size
    after += statSync(webp).size
    unlinkSync(png)
    count++
    console.log(`· ${dir}/${f} → .webp`)
  }
}
console.log(count ? `\n${count}개 변환: ${Math.round(before / 1024)}KB → ${Math.round(after / 1024)}KB` : '바꿀 .png가 없습니다.')
