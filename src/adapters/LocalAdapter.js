// This is the only browser persistence used for local-mode business data.
export const LocalAdapter = {
  getItem(key) { return window.localStorage.getItem(key) },
  setItem(key, value) { window.localStorage.setItem(key, value) },
}
