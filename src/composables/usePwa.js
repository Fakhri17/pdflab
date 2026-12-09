import { onMounted, onUnmounted, ref } from 'vue'

export function usePwa() {
  const canInstall = ref(false)
  const isOffline = ref(typeof navigator !== 'undefined' ? !navigator.onLine : false)
  let deferredPrompt = null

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

  async function installApp() {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      deferredPrompt = null
      canInstall.value = false
    }
  }

  onMounted(() => {
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
  })

  onUnmounted(() => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.removeEventListener('appinstalled', handleAppInstalled)
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
  })

  return { canInstall, isOffline, installApp }
}
