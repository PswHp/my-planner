/**
 * 일일 보상 화면의 선물 상자 · 코인 — 코드로 그린 픽셀 아트
 * (액세서리 그림은 public/accessories 의 이미지 파일 · src/lib/accessories.ts)
 */
type Sprite = { rows: string[]; palette: Record<string, string> }

const GIFT_ROWS = [
  '....rr..rr....',
  '...r..rr..r...',
  '....rrrrrr....',
  '.oooooooooooo.',
  '.oLLLLrrLLLLo.',
  '.oLLLLrrLLLLo.',
  '.oooooooooooo.',
  '..oDDDrrDDDo..',
  '..oDDDrrDDDo..',
  '..oDDDrrDDDo..',
  '..oDDDrrDDDo..',
  '..oooooooooo..',
]

/** 선물 상자 — 블루 · 오렌지 · 퍼플 */
export const GIFTS: Sprite[] = [
  { rows: GIFT_ROWS, palette: { o: '#5d7f9c', L: '#b7cfe2', D: '#8dabc4', r: '#f3d27a' } },
  { rows: GIFT_ROWS, palette: { o: '#b9824a', L: '#f3d1a8', D: '#e7b782', r: '#d86a6a' } },
  { rows: GIFT_ROWS, palette: { o: '#7a5fa0', L: '#cdb8e3', D: '#a88cc6', r: '#f3d27a' } },
]

export const COIN: Sprite = {
  palette: { o: '#c9902a', y: '#f3c24f', Y: '#fbe39a' },
  rows: ['..oooo..', '.oyyyyo.', 'oyYyyyyo', 'oyYyyyyo', 'oyYyyyyo', 'oyyyyyyo', '.oyyyyo.', '..oooo..'],
}
