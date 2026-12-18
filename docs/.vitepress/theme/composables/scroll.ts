export function setupDocSearchPageScroll() {
  const root = document.documentElement
  const app = document.getElementById('app')
  if (!app) return

  const page = app
  const desktop = matchMedia('(hover: hover) and (pointer: fine) and (width > 48rem)')
  let backdrop: HTMLElement | null = null

  function preventScrollbarDismiss(event: MouseEvent) {
    if (event.target !== backdrop) return

    const contentStart = page.getBoundingClientRect().left + page.clientLeft
    if (event.clientX >= contentStart && event.clientX < contentStart + page.clientWidth) return

    event.preventDefault()
    event.stopPropagation()
  }

  function restoreWindowScroll() {
    if (!backdrop) return

    backdrop.removeEventListener('mousedown', preventScrollbarDismiss, true)
    backdrop = null
    delete root.dataset.docsearchPageScroll
    root.style.removeProperty('--docsearch-page-height')
    root.style.removeProperty('--docsearch-page-gutter')
  }

  function syncScrollContainer() {
    const modal = document.body.querySelector<HTMLElement>(':scope > .DocSearch-Container')
    if (!desktop.matches || !modal) {
      restoreWindowScroll()
      return
    }
    if (backdrop === modal) return

    restoreWindowScroll()
    const scrollTop = window.scrollY
    root.style.setProperty('--docsearch-page-height', `${root.scrollHeight}px`)
    root.style.setProperty('--docsearch-page-gutter', `${window.innerWidth - root.clientWidth}px`)
    root.dataset.docsearchPageScroll = ''
    page.scrollTo({ top: scrollTop, behavior: 'instant' })
    backdrop = modal
    backdrop.addEventListener('mousedown', preventScrollbarDismiss, true)
  }

  function closeOnHistoryNavigation() {
    backdrop?.querySelector<HTMLButtonElement>('button.DocSearch-Close')?.click()
    restoreWindowScroll()
  }

  const observer = new MutationObserver(syncScrollContainer)
  observer.observe(document.body, { childList: true })
  desktop.addEventListener('change', syncScrollContainer)
  window.addEventListener('popstate', closeOnHistoryNavigation, true)
  syncScrollContainer()

  return () => {
    observer.disconnect()
    desktop.removeEventListener('change', syncScrollContainer)
    window.removeEventListener('popstate', closeOnHistoryNavigation, true)
    restoreWindowScroll()
  }
}
