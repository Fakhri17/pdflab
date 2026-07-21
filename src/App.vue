<script setup>
import AppHeader from '@/components/layout/AppHeader.vue'
</script>

<template>
  <div class="min-h-screen bg-[#f8fafc] text-slate-900">
    <AppHeader />
    <RouterView />
    <footer class="mx-auto max-w-7xl px-4 pb-8 text-center text-xs text-slate-400 sm:px-6 lg:px-8">
      pdflab · PDF tools yang bekerja langsung di browser
    </footer>
  </div>
</template>
