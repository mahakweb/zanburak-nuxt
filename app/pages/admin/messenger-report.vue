<script setup>
import AdminMessengerReport from '@/views/page/admin/report/AdminMessengerReport.vue'

definePageMeta({
  name: 'admin-messenger-report',
  middleware: ['auth'],
})
</script>

<template>
  <AdminMessengerReport />
</template>
