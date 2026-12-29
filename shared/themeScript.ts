/** Runs before first paint, so the saved theme never flashes. Shared by both sites. */
export const themeScript = `(function () {
  var choice = localStorage.getItem('theme') || 'system'
  var dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
})()`
