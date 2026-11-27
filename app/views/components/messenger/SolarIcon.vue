<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <component
      :is="el.tag"
      v-for="(el, i) in elements"
      :key="i"
      v-bind="el.attrs"
    />
  </svg>
</template>

<script>
import { solarChatIconElements } from './solarChatIcons';

export default {
  name: 'SolarIcon',
  props: {
    name: {
      type: String,
      required: true,
    },
  },
  computed: {
    elements() {
      return solarChatIconElements(this.name);
    },
  },
};
</script>
