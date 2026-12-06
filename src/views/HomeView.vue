<script setup>
import { ArrowUpRight } from '@lucide/vue'
import { HOME_FAQS, TOOL_LIST } from '@/seo/routes'
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <section class="py-16 sm:py-24">
      <h1 class="max-w-3xl font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">
        PDF tools that just work<span class="text-accent">.</span>
      </h1>
      <p class="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
        Everything happens in your browser. Nothing gets uploaded, so your files stay private.
      </p>
    </section>

    <section class="mb-20 border-t border-ink">
      <ol class="grid border-l border-line sm:grid-cols-2 lg:grid-cols-4">
        <li v-for="(tool, index) in TOOL_LIST" :key="tool.path" class="border-r border-b border-line">
          <RouterLink
            :to="tool.path"
            class="group flex h-full flex-col justify-between gap-8 p-6 transition-colors hover:bg-ink hover:text-paper focus:outline-none focus-visible:bg-ink focus-visible:text-paper"
          >
            <div class="flex items-start justify-between font-mono text-xs">
              <span class="text-muted group-hover:text-paper/60">
                {{ String(index + 1).padStart(2, '0') }}
              </span>
              <ArrowUpRight
                :size="18"
                class="text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
              />
            </div>
            <div>
              <h2 class="font-display text-3xl leading-none">{{ tool.name }}</h2>
              <p class="mt-2 text-xs leading-5 text-muted group-hover:text-paper/75">
                {{ tool.cardDescription }}
              </p>
            </div>
          </RouterLink>
        </li>
      </ol>
    </section>

    <section class="mb-20 grid gap-10 border-t border-line pt-12 lg:grid-cols-12">
      <div class="lg:col-span-5">
        <h2 class="font-display text-4xl leading-tight text-ink">
          Private by design<span class="text-accent">.</span>
        </h2>
        <p class="mt-4 text-sm leading-6 text-muted">
          Most online PDF tools upload your documents to remote servers. pdflab processes every file
          directly on your device — faster, free, and safe for sensitive contracts, invoices, and
          personal records.
        </p>
      </div>
      <div class="divide-y divide-line border-y border-line lg:col-span-7">
        <details v-for="faq in HOME_FAQS" :key="faq.q" class="group py-4">
          <summary
            class="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink"
          >
            <span>{{ faq.q }}</span>
            <span class="font-mono text-xs text-muted transition group-open:rotate-45">+</span>
          </summary>
          <p class="mt-2.5 text-sm leading-6 text-muted">{{ faq.a }}</p>
        </details>
      </div>
    </section>
  </div>
</template>
