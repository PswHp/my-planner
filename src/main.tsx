import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
// 본문 글꼴 (앱에 포함 — 외부 CDN 없이, 화면에 쓰인 글자 조각만 내려받음)
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './index.css'
import { initMode } from './lib/mode'
import { applyTheme, getTheme } from './lib/theme'

// 저장된 테마를 첫 화면 그리기 전에 적용
applyTheme(getTheme(), false)
initMode()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
