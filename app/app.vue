<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <AppSplash :visible="bootSplashVisible" :app-kind="activeAppKind" />
  <ClientOnly>
    <MessageNotification
      :notifications="messengerStore.inAppNotifications"
      @open="onOpenInAppNotification"
      @dismiss="messengerStore.dismissInAppNotification($event)"
    />
    <PwaInstallBanner />
  </ClientOnly>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth'
import { useMessengerStore } from '@/stores/messenger'
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { generateOrganizationSchema } from '@/composables/useSEO'
import { getRouteRobotsMeta, isPrivateSeoPath } from '@/composables/usePrivateSeo'
import { cleanupStuckOverlays } from '@/utils/cleanupOverlays'
import { getLanguageByLocale } from '@/config/languages'
import { syncBrowserThemeColor } from '@/utils/browserThemeColor'
import { unlockNotificationAudio, requestNotificationPermission, subscribeWebPush } from '@/utils/messengerNotifications'
import { getPushVapidPublicKey, savePushSubscription } from '@/services/messenger'
import PwaInstallBanner from '@/views/components/pwa/PwaInstallBanner.vue'
import AppSplash from '@/views/components/pwa/AppSplash.vue'
import MessageNotification from '@/views/components/messenger/MessageNotification.vue'

const authStore = useAuthStore()
const messengerStore = useMessengerStore()
let streamUserId = null
let recoverGateAt = 0
const bootSplashVisible = ref(false)
let bootSplashTimer = null

function isInstalledStandaloneApp() {
  if (typeof window === 'undefined') return false
  return !!(
    window.matchMedia?.('(display-mode: standalone)')?.matches
    || window.matchMedia?.('(display-mode: fullscreen)')?.matches
    || window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches
    || window.navigator?.standalone === true
  )
}

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const langMeta = computed(() => {
  const lang = getLanguageByLocale(locale.value) || { locale: 'fa', dir: 'rtl' }
  return lang
})

const activeAppKind = computed(() => {
  const p = String(route.path || '/')
  if (p === '/messenger' || p.startsWith('/messenger/')) return 'messenger'
  if (p === '/admin' || p.startsWith('/admin/')) return 'admin'
  return 'site'
})

const pwaHeadConfig = computed(() => {
  if (activeAppKind.value === 'messenger') {
    return {
      manifest: '/messenger.webmanifest',
      appleIcon: '/icons/messenger-apple-180.png',
      title: 'پیام‌رسان زنبورک',
    }
  }
  if (activeAppKind.value === 'admin') {
    return {
      manifest: '/admin.webmanifest',
      appleIcon: '/icons/admin-apple-180.png',
      title: 'پنل مدیریت زنبورک',
    }
  }
  return {
    manifest: '/manifest.webmanifest',
    appleIcon: '/icons/site-apple-180.png',
    title: 'زنبورک',
  }
})

useHead({
  htmlAttrs: {
    lang: () => langMeta.value.locale || 'fa',
    dir: () => langMeta.value.dir || 'rtl',
  },
  bodyAttrs: {
    class: 'rtl:font-YekanBakh bg-slate-100 dark:bg-gray-800 custom-scrollbar',
  },
  link: [
    { key: 'pwa-manifest', rel: 'manifest', href: () => pwaHeadConfig.value.manifest },
    { key: 'pwa-apple-icon', rel: 'apple-touch-icon', href: () => pwaHeadConfig.value.appleIcon },
  ],
  meta: [
    { key: 'pwa-apple-title', name: 'apple-mobile-web-app-title', content: () => pwaHeadConfig.value.title },
  ],
})


useHead(computed(() => {
  const isHome = route.path === '/' && !isPrivateSeoPath(route.path)
  return {
    title: isHome ? 'زنبورک' : undefined,
    meta: [
      ...getRouteRobotsMeta(route.path),
      ...(isHome
        ? [
            { name: 'description', content: t('app.seoDescription') },
            { name: 'keywords', content: t('app.seoKeywords').split('|').join(', ') },
          ]
        : []),
    ],
    script: isHome
      ? [{ type: 'application/ld+json', innerHTML: JSON.stringify(generateOrganizationSchema()) }]
      : [],
  }
}))

function isMessengerPath(path) {
  return /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?(?:\/panel)?\/messenger(?:\/|$)/i.test(String(path || ''))
}

function messengerUserId() {
  const userInfo = authStore.status.userInfo
  return userInfo?.id || userInfo?.value?.id || null
}

function isMessengerSession() {
  return !!(authStore.status.loggedIn && messengerUserId() && isMessengerPath(route.path))
}

async function loadMessengerTransport() {
  const [{ connectionManager }, echo] = await Promise.all([
    import('@/services/connectionManager'),
    import('@/lib/echo'),
  ])
  return { connectionManager, ...echo }
}

watch(
  () => [
    authStore.status.loggedIn,
    messengerUserId(),
    isMessengerPath(route.path),
  ],
  async ([loggedIn, userId, onMessenger]) => {
    if (!import.meta.client) return
    const { connectionManager } = await import('@/services/connectionManager')
    connectionManager.setAuthenticated(loggedIn)
    if (!loggedIn || !userId) {
      if (streamUserId) messengerStore.forgetSession()
      else messengerStore.stopStream()
      streamUserId = null
      return
    }
    if (streamUserId && String(streamUserId) !== String(userId)) {
      messengerStore.forgetSession()
    }
    streamUserId = userId
    // Keep real-time stream active across the whole site so incoming messages trigger push notifications everywhere.
    messengerStore.startStream({ force: true })
  },
  { immediate: true },
)

async function onStorageChange(e) {
  if (e.key === 'token' && !e.newValue) {
    messengerStore.forgetSession()
    streamUserId = null
  } else if (e.key === 'token' && e.newValue && isMessengerSession()) {
    const { refreshEchoAuth } = await loadMessengerTransport()
    await refreshEchoAuth()
    messengerStore.startStream()
  }
}

async function recoverMessenger() {
  if (!isMessengerSession()) return
  const now = Date.now()
  if (now - recoverGateAt < 2000) return
  recoverGateAt = now
  try {
    const { connectionManager } = await loadMessengerTransport()
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      connectionManager.handleOffline()
      return
    }
    await connectionManager.ensureConnected()
    messengerStore.startStream()
    await messengerStore.recoverStream().catch(() => {})
    messengerStore.hydrateAndFlushOutbox().catch(() => {})
  } catch (e) {
    console.warn('[messenger] recover failed', e)
  }
}

function onVisibilityChange() {
  if (!isMessengerSession()) return
  messengerStore.presenceVisibility(!!document.hidden)
  if (!document.hidden) recoverMessenger()
}

function onOpenInAppNotification(n) {
  if (!n) return
  messengerStore.dismissInAppNotification(n.id)
  if (messengerStore.activeCall && !messengerStore.callMinimized) {
    messengerStore.setCallMinimized?.(true)
  }
  if (n.conversationId != null) {
    if (isMessengerPath(route.path)) {
      messengerStore.selectConversation?.(n.conversationId)
    } else {
      router.push(`/messenger/${n.conversationId}`)
    }
  } else if (!isMessengerPath(route.path)) {
    router.push('/messenger')
  }
}

function ensureWebPushSubscribed() {
  if (!isMessengerSession()) return
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  subscribeWebPush({
    getPublicKey: getPushVapidPublicKey,
    saveSubscription: savePushSubscription,
    userId: authStore.user?.id ?? null,
  }).catch(() => {})
}

function onFirstUserGesture() {
  unlockNotificationAudio()
  if (isMessengerPath(route.path)) {
    Promise.resolve(requestNotificationPermission()).then((perm) => {
      if (perm === 'granted' || (typeof Notification !== 'undefined' && Notification.permission === 'granted')) {
        ensureWebPushSubscribed()
      }
    }).catch(() => {})
  }
}

function onServiceWorkerMessage(e) {
  const data = e?.data
  if (!data) return
  if (data.type === 'zb-call-action') {
    if (data.action === 'reject' && messengerStore.activeCall?.call_uuid === data.callUuid) {
      messengerStore.clearActiveCall?.()
    }
    return
  }
  if (data.type === 'zb-open-call') {
    if (data.callUuid) {
      messengerStore.setPendingCallLaunch?.({
        callUuid: data.callUuid,
        action: data.action || 'show',
        conversationId: data.conversationId ?? null,
      })
    }
    if (!isMessengerPath(route.path)) {
      router.push(data.url || '/messenger')
    } else if (data.conversationId != null) {
      messengerStore.selectConversation?.(data.conversationId)
    }
    return
  }
  if (data.type !== 'zb-open-chat') return
  if (messengerStore.activeCall && !messengerStore.callMinimized) {
    messengerStore.setCallMinimized?.(true)
  }
  if (data.conversationId != null) {
    messengerStore.dismissInAppNotification(`chat-${data.conversationId}`)
    if (isMessengerPath(route.path)) {
      messengerStore.selectConversation?.(data.conversationId)
    } else {
      router.push(`/messenger/${data.conversationId}`)
    }
  } else if (data.url) {
    router.push(data.url)
  }
}

function onBrowserThemeSync() {
  syncBrowserThemeColor(route.path)
}

let themeMediaQuery = null
let htmlClassObserver = null

onMounted(() => {
  if (!import.meta.client) return
  cleanupStuckOverlays()
  onBrowserThemeSync()
  if (isInstalledStandaloneApp()) {
    bootSplashVisible.value = true
    bootSplashTimer = setTimeout(() => {
      bootSplashVisible.value = false
      bootSplashTimer = null
    }, 750)
  }
  document.documentElement.addEventListener('onChangeTheme', onBrowserThemeSync)
  if (typeof MutationObserver !== 'undefined') {
    htmlClassObserver = new MutationObserver(onBrowserThemeSync)
    htmlClassObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    themeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    themeMediaQuery.addEventListener?.('change', onBrowserThemeSync)
  }
  window.addEventListener('storage', onStorageChange)
  window.addEventListener('online', recoverMessenger)
  window.addEventListener('pageshow', recoverMessenger)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pointerdown', onFirstUserGesture, { passive: true })
  window.addEventListener('keydown', onFirstUserGesture, { passive: true })
  if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', onServiceWorkerMessage)
  }
  ensureWebPushSubscribed()
})

onUnmounted(() => {
  if (!import.meta.client) return
  if (bootSplashTimer) {
    clearTimeout(bootSplashTimer)
    bootSplashTimer = null
  }
  document.documentElement.removeEventListener('onChangeTheme', onBrowserThemeSync)
  htmlClassObserver?.disconnect()
  htmlClassObserver = null
  themeMediaQuery?.removeEventListener?.('change', onBrowserThemeSync)
  window.removeEventListener('storage', onStorageChange)
  window.removeEventListener('online', recoverMessenger)
  window.removeEventListener('pageshow', recoverMessenger)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('pointerdown', onFirstUserGesture)
  window.removeEventListener('keydown', onFirstUserGesture)
  if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
    navigator.serviceWorker.removeEventListener('message', onServiceWorkerMessage)
  }
  messengerStore.stopStream()
})

watch(() => authStore.user?.id, (uid) => {
  if (!import.meta.client || !uid) return
  ensureWebPushSubscribed()
})

watch(() => route.path, (newPath, oldPath) => {
  if (!import.meta.client) return
  cleanupStuckOverlays()
  syncBrowserThemeColor(newPath)
  ensureWebPushSubscribed()
  const nowMsg = isMessengerPath(newPath)
  const wasMsg = isMessengerPath(oldPath)
  if (nowMsg && !wasMsg) {
    recoverMessenger()
  }
})
</script>
