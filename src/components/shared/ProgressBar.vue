<script setup>
defineProps({
  value: { type: Number, default: 0 },
  label: { type: String, default: '' },
})
</script>

<template>
  <div class="space-y-2">
    <div class="flex justify-between text-xs font-medium text-slate-500">
      <span>{{ label }}</span
      ><span>{{ Math.round(value) }}%</span>
    </div>
    <div class="h-2 overflow-hidden rounded-full bg-slate-100">
      <div
        class="h-full rounded-full bg-indigo-600 transition-all duration-300"
        :style="{ width: `${value}%` }"
      />
    </div>
  </div>
</template>
