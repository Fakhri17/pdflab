<script setup>
defineProps({
  value: { type: Number, default: 0 },
  label: { type: String, default: '' },
})
</script>

<template>
  <div class="space-y-2">
    <div class="flex justify-between font-mono text-xs text-muted">
      <span>{{ label }}</span
      ><span>{{ Math.round(value) }}%</span>
    </div>
    <div class="h-1 overflow-hidden bg-line">
      <div
        class="h-full bg-ink transition-all duration-300"
        :style="{ width: `${value}%` }"
      />
    </div>
  </div>
</template>
