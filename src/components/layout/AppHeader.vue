<script setup>
import { Droplets, FileImage, FileStack } from '@lucide/vue'
</script>

<template>
  <header class="border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
    <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
      <RouterLink to="/" class="flex items-center gap-3 text-slate-950">
        <span
          class="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200"
        >
          <FileStack :size="21" />
        </span>
        <span class="text-xl font-bold tracking-tight"
          >pdflab<span class="text-indigo-600">.</span></span
        >
      </RouterLink>
      <nav class="flex items-center gap-1 text-sm font-medium text-slate-600">
        <RouterLink to="/split" class="rounded-lg px-3 py-2 transition hover:bg-indigo-50 hover:text-indigo-700">Split</RouterLink>
        <RouterLink to="/merge" class="rounded-lg px-3 py-2 transition hover:bg-indigo-50 hover:text-indigo-700">Merge</RouterLink>
        <RouterLink to="/organize" class="rounded-lg px-3 py-2 transition hover:bg-indigo-50 hover:text-indigo-700">Organize</RouterLink>
        <RouterLink to="/images-to-pdf" class="inline-flex items-center gap-1 rounded-lg px-3 py-2 transition hover:bg-indigo-50 hover:text-indigo-700"><FileImage :size="15" /> Images</RouterLink>
        <RouterLink to="/watermark" class="inline-flex items-center gap-1 rounded-lg px-3 py-2 transition hover:bg-indigo-50 hover:text-indigo-700"><Droplets :size="15" /> Watermark</RouterLink>
      </nav>
    </div>
  </header>
</template>
