import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export function Sheet({ title, subtitle, children, onClose, className = '' }) {
  const panel = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const previous = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus({ preventScroll: true })
    const onKey = (event) => {
      if (Array.from(document.querySelectorAll('.sheet[role="dialog"]')).at(-1) !== panel.current) return
      if (event.key === 'Escape') closeRef.current()
      if (event.key === 'Tab') {
        const elements = Array.from(panel.current?.querySelectorAll('button:not(:disabled), input, textarea, select, [tabindex="0"]') || [])
        const first = elements[0], last = elements.at(-1)
        if (!elements.length) { event.preventDefault(); return }
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKey); previous?.focus({ preventScroll: true }) }
  }, [])
  return createPortal(<div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section ref={panel} tabIndex={-1} className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-handle" />
      <div className="sheet-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button close-sheet" onClick={onClose} aria-label="关闭弹窗"><X size={19}/></button></div>
      {children}
    </section>
  </div>, document.body)
}
