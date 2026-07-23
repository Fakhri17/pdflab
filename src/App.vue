<script setup>
import { Mail } from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
</script>

<template>
  <div class="min-h-screen bg-[#f8fafc] text-slate-900">
    <AppHeader />
    <RouterView />
    <section class="mx-auto mt-8 max-w-7xl px-4 pb-6 sm:px-6 lg:px-8" aria-label="Customer support">
      <div
        class="flex flex-col items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 px-5 py-5 text-center sm:flex-row sm:px-8 sm:text-left"
      >
        <div class="flex items-center gap-3">
          <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white">
            <Mail :size="19" />
          </span>
          <div>
            <p class="font-semibold text-indigo-950">Butuh bantuan?</p>
            <p class="mt-0.5 text-sm text-indigo-700">Customer support siap membantu Anda.</p>
          </div>
        </div>
        <a
          href="mailto:fakhricoffe@gmail.com"
          class="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          Email Customer Support
        </a>
      </div>
    </section>
    <footer class="mx-auto max-w-7xl px-4 pb-8 text-center text-xs text-slate-400 sm:px-6 lg:px-8">
      pdflab · PDF tools yang bekerja langsung di browser
    </footer>
  </div>
</template>
