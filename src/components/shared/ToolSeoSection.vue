<script setup>
import { computed } from 'vue'
import { ArrowUpRight, ShieldCheck } from '@lucide/vue'
import { SEO_ROUTES } from '@/seo/routes'

const props = defineProps({
  tool: { type: String, required: true },
})

const meta = computed(() => SEO_ROUTES[props.tool])
const relatedTools = computed(() =>
  (meta.value?.related || []).map((key) => SEO_ROUTES[key]).filter(Boolean),
)
</script>

<template>
  <section v-if="meta" class="mx-auto mt-16 max-w-3xl space-y-12 border-t border-line pt-12">
    <div class="flex items-start gap-3 rounded-md border border-line bg-sheet p-4 text-sm text-ink/80">
      <ShieldCheck :size="19" class="mt-0.5 shrink-0 text-accent" />
      <p>
        <strong class="font-semibold text-ink">100% private &amp; local.</strong>
        {{ meta.name }} runs directly inside your browser — your files are never uploaded to a server.
      </p>
    </div>

    <div v-if="meta.steps?.length">
      <h2 class="font-display text-3xl leading-tight text-ink">
        How to use {{ meta.name }}
      </h2>
      <ol class="mt-5 divide-y divide-line border-y border-line">
        <li
          v-for="(step, index) in meta.steps"
          :key="step"
          class="flex items-baseline gap-4 py-3.5 text-sm leading-6 text-ink/85"
        >
          <span class="font-mono text-xs text-muted">{{ String(index + 1).padStart(2, '0') }}</span>
          <span>{{ step }}</span>
        </li>
      </ol>
    </div>

    <div v-if="meta.faqs?.length">
      <h2 class="font-display text-3xl leading-tight text-ink">Frequently asked questions</h2>
      <div class="mt-5 divide-y divide-line border-y border-line">
        <details v-for="faq in meta.faqs" :key="faq.q" class="group py-4">
          <summary
            class="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink"
          >
            <span>{{ faq.q }}</span>
            <span class="font-mono text-xs text-muted transition group-open:rotate-45">+</span>
          </summary>
          <p class="mt-2.5 text-sm leading-6 text-muted">{{ faq.a }}</p>
        </details>
      </div>
    </div>

    <div v-if="relatedTools.length">
      <h2 class="font-display text-3xl leading-tight text-ink">Related PDF tools</h2>
      <ul class="mt-5 grid gap-3 sm:grid-cols-3">
        <li v-for="item in relatedTools" :key="item.key">
          <RouterLink
            :to="item.path"
            class="group flex h-full flex-col justify-between gap-3 rounded-md border border-line bg-sheet p-4 transition-colors hover:border-ink hover:bg-ink hover:text-paper"
          >
            <div class="flex items-start justify-between gap-2">
              <span class="font-display text-2xl leading-none">{{ item.name }}</span>
              <ArrowUpRight
                :size="16"
                class="shrink-0 text-muted transition group-hover:text-accent"
              />
            </div>
            <p class="text-xs leading-5 text-muted group-hover:text-paper/75">
              {{ item.cardDescription }}
            </p>
          </RouterLink>
        </li>
      </ul>
    </div>
  </section>
</template>
