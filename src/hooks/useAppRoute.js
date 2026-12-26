import { useLayoutEffect, useSyncExternalStore } from 'react'

// Published builds use hash routes. Keep direct dev URLs for existing bookmarks.
const hashMode = import.meta.env.PROD || location.hash.startsWith('#/')
export const appLink = path => hashMode ? '#' + path : path
const NAVIGATE_EVENT = 'with-u:navigate'

function subscribe(callback) {
  window.addEventListener('hashchange', callback)
  window.addEventListener('popstate', callback)
  window.addEventListener(NAVIGATE_EVENT, callback)
  return () => {
    window.removeEventListener('hashchange', callback)
    window.removeEventListener('popstate', callback)
    window.removeEventListener(NAVIGATE_EVENT, callback)
  }
}

function snapshot() {
  return (hashMode ? location.hash.slice(1) : location.pathname).replace(/\/+$/, '') || '/'
}

export function navigate(path,state=null) {
  path = path.replace(/^#/, '')
  if (snapshot() === path) return
  window.history.pushState(state, '', appLink(path))
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

// Preserve native modified clicks so questions can also open in a new tab.
export function followAppLink(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate(event.currentTarget.getAttribute('href'))
}

export function useAppRoute() {
  const path = useSyncExternalStore(subscribe, snapshot)
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [path])
  return { path, navigate }
}
