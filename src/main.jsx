import { timerWorker } from './lib/timerReminders.js'
import { SpaceProvider } from './context/SpaceContext.jsx'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.jsx'
import { DiaryProvider } from './context/DiaryContext.jsx'
import { QaProvider } from './context/QaContext.jsx'
import { DailyProvider } from './context/DailyContext.jsx'
import { FitnessProvider } from './context/FitnessContext.jsx'
import './styles.css'

if (import.meta.env.PROD && navigator.serviceWorker && window.isSecureContext) {
  timerWorker().catch(() => {}) // In-app reminders work without a service worker.
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>{import.meta.env.VITE_LOCAL_PREVIEW==='true' && <aside className="preview-label">本机预览 · 记录仅保存在此浏览器，暂未连接云端</aside>}{import.meta.env.VITE_IS_TEST_ENV==='true' && <aside className="env-label">测试环境 · 数据独立于正式记录</aside>}<SpaceProvider><DiaryProvider><QaProvider><DailyProvider><FitnessProvider><App /></FitnessProvider></DailyProvider></QaProvider></DiaryProvider></SpaceProvider></React.StrictMode>,
)
