<script setup>
import AppSplash from '@/views/components/pwa/AppSplash.vue'

definePageMeta({
  name: 'panel-messenger-community',
  middleware: ['auth'],
})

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
