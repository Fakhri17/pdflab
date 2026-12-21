import { onMounted, onUnmounted, ref } from 'vue'

export function usePwa() {
  const canInstall = ref(false)
  const isOffline = ref(typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const hasUpdate = ref(false)
  let deferredPrompt = null
  let swRegistration = null

  function handleBeforeInstallPrompt(event) {
    event.preventDefault()
    deferredPrompt = event
    canInstall.value = true
  }

  function handleAppInstalled() {
    deferredPrompt = null
    canInstall.value = false
  }

  function handleOnline() {
    isOffline.value = false
  }

  function handleOffline() {
    isOffline.value = true
  }

  function handleSwUpdate(event) {
    swRegistration = event.detail || window.__pdflabSwRegistration || null
    if (swRegistration?.waiting) hasUpdate.value = true
  }

  async function installApp() {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      deferredPrompt = null
      canInstall.value = false
    }
  }

  function applyUpdate() {
    const waiting = swRegistration?.waiting || window.__pdflabSwRegistration?.waiting
    if (!waiting) {
      window.location.reload()
      return
    }
    let reloaded = false
    navigator.serviceWorker?.addEventListener('controllerchange', () => {
      if (reloaded) return
      reloaded = true
      window.location.reload()
    })
    waiting.postMessage({ type: 'SKIP_WAITING' })
  }

  onMounted(() => {
    if (window.__pdflabSwRegistration?.waiting) {
      swRegistration = window.__pdflabSwRegistration
      hasUpdate.value = true
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('pdflab:sw-update', handleSwUpdate)
  })

  onUnmounted(() => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.removeEventListener('appinstalled', handleAppInstalled)
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
    window.removeEventListener('pdflab:sw-update', handleSwUpdate)
  })

  return { canInstall, isOffline, hasUpdate, installApp, applyUpdate }
}
