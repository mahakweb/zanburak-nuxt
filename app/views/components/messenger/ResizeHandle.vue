<template>
  <!-- Same chrome as sidebar/chat panels; blue only while hovering/dragging. -->
  <div
    class="messenger-divider hidden lg:block w-[3px] -ms-[2px] h-[calc(100vh-10rem)] my-auto flex-shrink-0 cursor-col-resize relative z-20 self-stretch  hover:bg-[rgba(var(--tg-blue-rgb),0.8)] dark:hover:bg-[rgba(var(--tg-blue-rgb),0.8)] active:bg-[var(--tg-blue)] transition-colors duration-150"
    @mousedown.prevent="$emit('start', $event)"
  >
    <div class="absolute inset-y-0 -inset-x-2" />
  </div>
</template>

<script>
export default { emits: ['start'] };
</script>
