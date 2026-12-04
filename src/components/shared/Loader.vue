<!-- eslint-disable vue/multi-word-component-names -->
<script setup>
defineProps({
  label: { type: String, default: 'Processing...' },
})
</script>

<template>
  <div class="flex items-center gap-2 text-sm text-muted">
    <span class="size-4 animate-spin rounded-full border border-line border-t-ink" />
    <span>{{ label }}</span>
  </div>
</template>
