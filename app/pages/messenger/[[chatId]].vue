<script setup>
import AppSplash from '@/views/components/pwa/AppSplash.vue'

definePageMeta({
  name: 'panel-messenger',
  key: 'panel-messenger',
  middleware: ['auth'],
})

// Keep the messenger shell mounted while the optional chat id changes.
const MessengerPage = defineAsyncComponent(() =>
  import('@/views/page/messenger/MessengerPage.vue'),
)
</script>

<template>
  <ClientOnly>
    <MessengerPage />
    <template #fallback>
      <AppSplash :visible="true" app-kind="messenger" only-standalone />
    </template>
  </ClientOnly>
</template>
