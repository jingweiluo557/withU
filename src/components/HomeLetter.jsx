import {openBook,occasion} from '../lib/together.js'
import {useShelf} from '../hooks/useShelf.js'
import {dateKey} from '../lib/diary.js'
import { useEffect, useRef } from 'react'
import { CalendarDays, Camera, Heart } from 'lucide-react'
import { HomeLetterArt } from './HomeLetterArt.jsx'
import './homeLetter.css'

function followPointer(cats, point) {
  // Work in each cat's local coordinates, including the envelope's rotation.
  const positions = cats.map(({ head }) => {
    const matrix = head.parentNode.getScreenCTM()
    return matrix && point.matrixTransform(matrix.inverse())
  })
  cats.forEach(({ head, face, eyes }, index) => {
    if (!positions[index]) return
    const { x, y } = positions[index]
    const distance = Math.hypot(x, y)
    const near = Math.max(0, 1 - distance / 79)
    const focus = Math.hypot(distance, 34)
    const dx = x / focus
    const dy = y / focus
    const tilt = dx * 2.8 + (index === 0 ? -7 : 7) * near
    head.style.transform = `translate(${dx * 1.7}px, ${dy * 1.75 - near * 4.1}px) rotate(${tilt}deg)`
    face.style.transform = `translate(${dx * 2.15}px, ${dy * 1.7}px)`
    eyes.style.transform = `translate(${dx * 1.85}px, ${dy * 1.45}px)`
  })
}

function useLetterMotion(panelRef) {
  useEffect(() => {
    const panel = panelRef.current
    const scene = panel.querySelector('.wu-scene')
    const cats = Array.from(scene.querySelectorAll('.wu-curious'), head => ({
      head, face: head.querySelector('.wu-muzzle'), eyes: head.querySelector('.wu-look'),
    }))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let idleTimer, hugTimer, frame, point

    function scheduleHug() {
      clearTimeout(idleTimer)
      if (!reduced.matches && !document.hidden) idleTimer = setTimeout(hug, 8000)
    }
    function hug() {
      clearTimeout(hugTimer)
      // Restart the animation even when tapped during an automatic hug.
      if (panel.classList.contains('wu-hug')) {
        panel.classList.remove('wu-hug')
        void scene.offsetWidth
      }
      panel.classList.add('wu-hug')
      hugTimer = setTimeout(() => panel.classList.remove('wu-hug'), reduced.matches ? 1500 : 3290)
      scheduleHug()
    }
    function track(event) {
      if (event.pointerType === 'touch' || reduced.matches) return
      point = new DOMPoint(event.clientX, event.clientY)
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = null
          followPointer(cats, point)
        })
      }
      scheduleHug()
    }
    function resetGaze() {
      cancelAnimationFrame(frame)
      frame = null
      for (const { head, face, eyes } of cats) {
        head.style.transform = face.style.transform = eyes.style.transform = ''
      }
    }
    function resetMotion() {
      resetGaze()
      clearTimeout(hugTimer)
      panel.classList.remove('wu-hug')
      scheduleHug()
    }

    // Native button clicks also cover Enter, Space and taps without hijacking scroll.
    scene.addEventListener('click', hug)
    panel.addEventListener('pointermove', track)
    panel.addEventListener('pointerleave', resetGaze)
    panel.addEventListener('pointercancel', resetGaze)
    window.addEventListener('blur', resetGaze)
    document.addEventListener('visibilitychange', resetMotion)
    reduced.addEventListener('change', resetMotion)
    scheduleHug()
    return () => {
      clearTimeout(idleTimer)
      clearTimeout(hugTimer)
      resetGaze()
      panel.classList.remove('wu-hug')
      scene.removeEventListener('click', hug)
      panel.removeEventListener('pointermove', track)
      panel.removeEventListener('pointerleave', resetGaze)
      panel.removeEventListener('pointercancel', resetGaze)
      window.removeEventListener('blur', resetGaze)
      document.removeEventListener('visibilitychange', resetMotion)
      reduced.removeEventListener('change', resetMotion)
    }
  }, [panelRef])
}

export function HomeLetter({ onCalendar, onWishes, onAlbum, today }) {
  const special=occasion(useShelf('events').rows,today||dateKey(new Date()))
  const panel = useRef(null)
  useLetterMotion(panel)
  return <section className="home-story" ref={panel}>
    <div className="wu-tape" aria-hidden="true"/>
    <header>
      <div>{special?'✧ '+(Array.from(special).length>13?Array.from(special).slice(0,12).join('')+'…':special)+' ✧':'a little love, every day'}</div>
      <h1>和你，把日子过成诗<span>。</span></h1>
    </header>
    <button className="wu-scene" type="button" aria-label="轻触信封，让两只小猫贴贴">
      <HomeLetterArt/>
    </button>
    <footer>
      <button className="wu-open" onClick={()=>openBook('today')}>✧ 翻开双人手帐 ›</button>
      <div className="quick-tools">
        <button type="button" aria-label="打开心情日历" onClick={onCalendar}><CalendarDays/></button>
        <button type="button" aria-label="打开心愿清单" onClick={onWishes}><Heart/></button>
        <button type="button" aria-label="打开相册" onClick={onAlbum}><Camera/></button>
      </div>
    </footer>
  </section>
}
