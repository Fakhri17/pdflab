<!-- eslint-disable vue/multi-word-component-names -->
<script setup>
defineProps({
  label: { type: String, default: 'Memproses...' },
})
</script>

<template>
  <div class="flex items-center gap-2 text-sm text-slate-500">
    <span class="size-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
    <span>{{ label }}</span>
  </div>
</template>
