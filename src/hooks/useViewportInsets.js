import { useLayoutEffect } from 'react'

// A mobile keyboard may resize or pan the visual viewport without resizing the layout viewport.
export function useViewportInsets() {
  useLayoutEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const root = document.documentElement.style
    let frame, settle
    const measure = () => {
      const gap = view.scale === 1 ? Math.max(0, window.innerHeight - view.height - view.offsetTop) : 0
      root.setProperty('--viewport-gap', Math.round(gap) + 'px')
      root.setProperty('--viewport-top', Math.round(view.offsetTop) + 'px')
      root.setProperty('--visible-height', Math.round(view.height) + 'px')
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    const refocus = () => {
      schedule()
      clearTimeout(settle)
      settle = setTimeout(measure, 350)
    }
    measure()
    view.addEventListener('resize', schedule)
    view.addEventListener('scroll', schedule)
    window.addEventListener('resize', schedule)
    window.addEventListener('pageshow', refocus)
    document.addEventListener('focusout', refocus)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
      view.removeEventListener('resize', schedule)
      view.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('pageshow', refocus)
      document.removeEventListener('focusout', refocus)
      root.removeProperty('--viewport-gap')
      root.removeProperty('--viewport-top')
      root.removeProperty('--visible-height')
    }
  }, [])
}
