<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronDown, Download, Menu, RefreshCw, Search, WifiOff, X } from '@lucide/vue'
import { usePwa } from '@/composables/usePwa'
import { SEO_ROUTES, TOOL_CATEGORIES } from '@/seo/routes'

const route = useRoute()
const { canInstall, isOffline, hasUpdate, installApp, applyUpdate } = usePwa()
const isMenuOpen = ref(false)
const openGroup = ref(null)
const navEl = ref(null)
const isApplePlatform =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
const searchShortcut = isApplePlatform ? '⌘ K' : 'Ctrl K'

const navGroups = computed(() =>
  TOOL_CATEGORIES.map((category) => ({
    label: category.label,
    items: category.tools.map((key) => SEO_ROUTES[key]).filter(Boolean),
  })),
)

function isGroupActive(group) {
  return group.items.some((item) => item.path === route.path)
}

function toggleGroup(label) {
  openGroup.value = openGroup.value === label ? null : label
}

function closeAll() {
  openGroup.value = null
  isMenuOpen.value = false
}

function openSearch() {
  closeAll()
  window.dispatchEvent(new CustomEvent('pdflab:open-palette'))
}

function handleOutsideClick(event) {
  if (openGroup.value && navEl.value && !navEl.value.contains(event.target)) {
    openGroup.value = null
  }
}

function handleKeydown(event) {
  if (event.key === 'Escape') closeAll()
}

watch(
  () => route.path,
  () => {
    closeAll()
  },
)

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-ink bg-paper">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-14 items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <RouterLink to="/" class="font-display text-2xl leading-none text-ink" @click="closeAll">
            pdflab<span class="text-accent">.</span>
          </RouterLink>
          <span
            v-if="isOffline"
            class="inline-flex items-center gap-1 rounded-full border border-line bg-sheet px-2 py-0.5 font-mono text-[11px] text-muted"
            title="Running locally offline"
          >
            <WifiOff :size="11" /> Offline
          </span>
          <button
            v-if="hasUpdate"
            type="button"
            class="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-accent transition-colors hover:bg-accent hover:text-paper"
            title="A new version of pdflab is ready — click to reload"
            @click="applyUpdate"
          >
            <RefreshCw :size="11" /> Update ready
          </button>
        </div>

        <nav ref="navEl" class="hidden items-center gap-1 text-sm lg:flex">
          <div v-for="group in navGroups" :key="group.label" class="relative">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md px-3 py-1.5 transition-colors hover:text-ink"
              :class="
                isGroupActive(group) || openGroup === group.label
                  ? 'font-medium text-ink'
                  : 'text-muted'
              "
              :aria-expanded="openGroup === group.label"
              @click="toggleGroup(group.label)"
            >
              {{ group.label }}
              <ChevronDown
                :size="14"
                class="transition-transform"
                :class="{ 'rotate-180': openGroup === group.label }"
              />
            </button>

            <div
              v-if="openGroup === group.label"
              class="absolute right-0 mt-2 w-52 rounded-md border border-ink bg-sheet p-1.5 shadow-lg"
            >
              <RouterLink
                v-for="item in group.items"
                :key="item.path"
                :to="item.path"
                class="block rounded px-3 py-2 text-sm text-ink/80 transition-colors hover:bg-ink hover:text-paper"
                active-class="bg-paper font-semibold text-ink"
                @click="closeAll"
              >
                {{ item.name }}
              </RouterLink>
            </div>
          </div>

          <button
            type="button"
            class="ml-2 inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-ink hover:text-ink"
            :title="`Search tools (${searchShortcut})`"
            @click="openSearch"
          >
            <Search :size="13" />
            <span>Search</span>
            <kbd class="rounded border border-line bg-paper px-1 font-mono text-[10px]">{{
              searchShortcut
            }}</kbd>
          </button>

          <button
            v-if="canInstall"
            type="button"
            class="ml-1 inline-flex items-center gap-1.5 rounded-md border border-ink px-2.5 py-1.5 font-mono text-xs font-medium text-ink transition-colors hover:bg-ink hover:text-paper"
            @click="installApp"
          >
            <Download :size="13" /> Install
          </button>
        </nav>

        <div class="flex items-center gap-1.5 lg:hidden">
          <button
            type="button"
            class="inline-flex items-center justify-center p-2 text-ink"
            title="Search tools"
            aria-label="Search tools"
            @click="openSearch"
          >
            <Search :size="19" />
          </button>
          <button
            v-if="canInstall"
            type="button"
            class="inline-flex items-center gap-1 rounded-md border border-ink px-2.5 py-1.5 font-mono text-xs font-medium text-ink"
            @click="installApp"
          >
            <Download :size="13" /> Install
          </button>
          <button
            type="button"
            class="inline-flex items-center justify-center p-2 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-controls="mobile-menu"
            :aria-expanded="isMenuOpen"
            @click="isMenuOpen = !isMenuOpen"
          >
            <span class="sr-only">Open menu</span>
            <Menu v-if="!isMenuOpen" :size="22" />
            <X v-else :size="22" />
          </button>
        </div>
      </div>
    </div>

    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-show="isMenuOpen"
        id="mobile-menu"
        class="max-h-[calc(100vh-3.5rem)] overflow-y-auto border-t border-line bg-paper lg:hidden"
      >
        <div class="grid gap-5 px-4 py-5 sm:grid-cols-2">
          <div v-for="group in navGroups" :key="group.label">
            <p class="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">
              {{ group.label }}
            </p>
            <div class="divide-y divide-line border-y border-line">
              <RouterLink
                v-for="item in group.items"
                :key="item.path"
                :to="item.path"
                class="block py-2.5 text-sm text-ink/80"
                active-class="!text-accent font-semibold"
                @click="closeAll"
              >
                {{ item.name }}
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </header>
</template>
