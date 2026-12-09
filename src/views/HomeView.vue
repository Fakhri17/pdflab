<script setup>
import { computed, ref } from 'vue'
import { ArrowUpRight, Search, X } from '@lucide/vue'
import { HOME_FAQS, TOOL_CATEGORIES, TOOL_LIST, getToolCategory } from '@/seo/routes'

const activeCategory = ref('all')
const searchQuery = ref('')

const filteredTools = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()
  const category = TOOL_CATEGORIES.find((item) => item.key === activeCategory.value)

  return TOOL_LIST.filter((tool) => {
    if (category && !category.tools.includes(tool.key)) return false
    if (!term) return true
    return `${tool.name} ${tool.cardDescription} ${getToolCategory(tool.key)} ${tool.path}`
      .toLowerCase()
      .includes(term)
  })
})
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <section class="py-14 sm:py-20">
      <h1 class="max-w-3xl font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">
        PDF tools that just work<span class="text-accent">.</span>
      </h1>
      <p class="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
        Everything happens in your browser. Nothing gets uploaded, so your files stay private.
      </p>

      <div class="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            class="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="
              activeCategory === 'all'
                ? 'border-ink bg-ink text-paper'
                : 'border-line bg-sheet text-ink/80 hover:border-ink'
            "
            @click="activeCategory = 'all'"
          >
            All ({{ TOOL_LIST.length }})
          </button>
          <button
            v-for="category in TOOL_CATEGORIES"
            :key="category.key"
            type="button"
            class="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="
              activeCategory === category.key
                ? 'border-ink bg-ink text-paper'
                : 'border-line bg-sheet text-ink/80 hover:border-ink'
            "
            @click="activeCategory = category.key"
          >
            {{ category.label }}
          </button>
        </div>

        <label class="relative block w-full sm:w-64">
          <Search
            :size="15"
            class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Filter tools..."
            aria-label="Filter PDF tools"
            class="w-full rounded-md border border-line bg-sheet py-2 pl-9 pr-8 text-sm outline-none focus:border-ink"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            aria-label="Clear filter"
            @click="searchQuery = ''"
          >
            <X :size="14" />
          </button>
        </label>
      </div>
    </section>

    <section class="mb-20 border-t border-ink">
      <ol v-if="filteredTools.length" class="grid border-l border-line sm:grid-cols-2 lg:grid-cols-4">
        <li
          v-for="(tool, index) in filteredTools"
          :key="tool.path"
          class="border-r border-b border-line"
        >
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
      <div v-else class="border-x border-b border-line bg-sheet py-12 text-center text-sm text-muted">
        No PDF tools match “{{ searchQuery }}”.
      </div>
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
