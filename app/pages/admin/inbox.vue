<script setup>
import AdminInbox from "@/views/page/admin/inbox/AdminInbox.vue";

definePageMeta({
  name: "admin-inbox",
  middleware: ["auth"],
});
</script>

<template>
  <AdminInbox />
</template>
