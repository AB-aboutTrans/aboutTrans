import type { Router } from 'vitepress'

export function setupDocSearchPageScroll(router: Router) {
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

  async function closeBeforeNavigation() {
    const close = backdrop?.querySelector<HTMLButtonElement>('button.DocSearch-Close')
    if (close) {
      close.click()
      await Promise.resolve()
    }
    restoreWindowScroll()
  }

  const observer = new MutationObserver(syncScrollContainer)
  observer.observe(document.body, { childList: true })
  desktop.addEventListener('change', syncScrollContainer)
  syncScrollContainer()

  const beforeRouteChange = router.onBeforeRouteChange
  const beforePageLoad = router.onBeforePageLoad
  const restoreBeforeRouteChange: Router['onBeforeRouteChange'] = async (to) => {
    const result = await beforeRouteChange?.(to)
    if (result !== false) await closeBeforeNavigation()
    return result
  }
  const restoreBeforePageLoad: Router['onBeforePageLoad'] = async (to) => {
    const result = await beforePageLoad?.(to)
    if (result !== false) await closeBeforeNavigation()
    return result
  }
  router.onBeforeRouteChange = restoreBeforeRouteChange
  router.onBeforePageLoad = restoreBeforePageLoad

  return () => {
    observer.disconnect()
    desktop.removeEventListener('change', syncScrollContainer)
    restoreWindowScroll()
    if (router.onBeforeRouteChange === restoreBeforeRouteChange) router.onBeforeRouteChange = beforeRouteChange
    if (router.onBeforePageLoad === restoreBeforePageLoad) router.onBeforePageLoad = beforePageLoad
  }
}
