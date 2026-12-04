<script setup>
import { ArrowUpRight } from '@lucide/vue'

const tools = [
  { name: 'Split PDF', href: '/split' },
  { name: 'Merge PDF', href: '/merge' },
  { name: 'Organize PDF', href: '/organize' },
  { name: 'Compress PDF', href: '/compress' },
  { name: 'Crop PDF', href: '/crop' },
  { name: 'Resize PDF', href: '/resize' },
  { name: 'Watermark', href: '/watermark' },
  { name: 'Page Numbers', href: '/page-numbers' },
  { name: 'Sign PDF', href: '/sign' },
  { name: 'Fill Form', href: '/forms' },
  { name: 'Images to PDF', href: '/images-to-pdf' },
  { name: 'PDF to Image', href: '/pdf-to-image' },
  { name: 'Extract Text', href: '/extract-text' },
  { name: 'Edit Metadata', href: '/metadata' },
]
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
        <li v-for="(tool, index) in tools" :key="tool.href" class="border-r border-b border-line">
          <RouterLink
            :to="tool.href"
            class="group flex h-full flex-col gap-10 p-6 transition-colors hover:bg-ink hover:text-paper focus:outline-none focus-visible:bg-ink focus-visible:text-paper"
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
            <h2 class="font-display text-3xl leading-none">{{ tool.name }}</h2>
          </RouterLink>
        </li>
      </ol>
    </section>
  </div>
</template>
