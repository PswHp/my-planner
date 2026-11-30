import { readFileSync } from 'node:fs'

/** WebP 헤더에서 가로 · 세로 읽기 (VP8X · VP8L · VP8 세 형식) */
export function webpSize(file: string) {
  const b = readFileSync(file)
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') throw new Error(`${file}: WebP 아님`)
  const kind = b.toString('ascii', 12, 16)
  if (kind === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 }
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 }
  }
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }
  throw new Error(`${file}: 모르는 WebP 형식 ${kind}`)
}
