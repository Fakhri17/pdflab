<script setup>
import { Mail, FileStack } from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
    <!-- Navbar / Header -->
    <AppHeader />

    <!-- Main Content Area -->
    <main class="grow">
      <RouterView />
    </main>

    <!-- Integrated Footer & Support Section -->
    <footer class="border-t border-slate-200 bg-white">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 gap-10 md:grid-cols-2 lg:gap-20">
          <!-- Left Column: Branding and Privacy Promise -->
          <div class="flex flex-col justify-between gap-6">
            <div class="flex flex-col gap-4">
              <div class="flex items-center gap-3">
                <span
                  class="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-100"
                >
                  <FileStack :size="20" />
                </span>
                <span class="text-xl font-bold tracking-tight text-slate-950"
                  >pdflab<span class="text-indigo-600">.</span></span
                >
              </div>
              <p class="max-w-md text-sm leading-relaxed text-slate-500">
                Aplikasi pengolah PDF gratis yang aman, cepat, dan bekerja sepenuhnya langsung di
                browser Anda. File Anda tetap privat dan tidak pernah diunggah ke server kami.
              </p>
            </div>
            <div class="hidden text-xs text-slate-400 md:block">
              © 2026 pdflab. Semua hak cipta dilindungi.
            </div>
          </div>

          <!-- Right Column: Integrated Support Widget (Non-floating) -->
          <div class="flex flex-col justify-between gap-6">
            <div class="rounded-2xl border border-slate-100 bg-slate-50/50 p-6">
              <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900">
                <span
                  class="flex size-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"
                >
                  <Mail :size="14" />
                </span>
                Butuh bantuan?
              </h3>
              <p class="mt-2.5 text-sm leading-relaxed text-slate-600">
                Mengalami kendala saat mengolah file PDF Anda? Customer support kami siap membantu
                kapan pun Anda membutuhkan bantuan.
              </p>
              <div class="mt-5">
                <a
                  href="mailto:fakhricoffe@gmail.com"
                  class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  <Mail :size="16" />
                  Email Customer Support
                </a>
              </div>
            </div>
            <div class="block text-xs text-slate-400 md:hidden">
              © 2026 pdflab. Semua hak cipta dilindungi.
            </div>
          </div>
        </div>

        <div
          class="mt-12 border-t border-slate-100 pt-8 text-center text-xs text-slate-400 md:text-left"
        >
          pdflab · PDF tools yang bekerja langsung di browser Anda.
        </div>
      </div>
    </footer>
  </div>
</template>
