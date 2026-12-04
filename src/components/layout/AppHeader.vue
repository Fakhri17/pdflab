<script setup>
import { ref } from 'vue'
import { Menu, X } from '@lucide/vue'

const isMenuOpen = ref(false)

const navLinks = [
  { name: 'Split', path: '/split' },
  { name: 'Merge', path: '/merge' },
  { name: 'Organize', path: '/organize' },
  { name: 'Compress', path: '/compress' },
  { name: 'Crop', path: '/crop' },
  { name: 'Resize', path: '/resize' },
  { name: 'Watermark', path: '/watermark' },
  { name: 'Numbers', path: '/page-numbers' },
  { name: 'Sign', path: '/sign' },
  { name: 'Forms', path: '/forms' },
  { name: 'Images', path: '/images-to-pdf' },
  { name: 'To Image', path: '/pdf-to-image' },
  { name: 'Text', path: '/extract-text' },
  { name: 'Metadata', path: '/metadata' },
]
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-ink bg-paper">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-14 items-center justify-between">
        <RouterLink
          to="/"
          class="font-display text-2xl leading-none text-ink"
          @click="isMenuOpen = false"
        >
          pdflab<span class="text-accent">.</span>
        </RouterLink>

        <nav class="hidden items-center gap-5 text-sm text-muted xl:flex">
          <RouterLink
            v-for="link in navLinks"
            :key="link.path"
            :to="link.path"
            class="border-b border-transparent py-1 transition-colors hover:text-ink"
            active-class="!border-accent text-ink"
          >
            {{ link.name }}
          </RouterLink>
        </nav>

        <div class="flex xl:hidden">
          <button
            @click="isMenuOpen = !isMenuOpen"
            type="button"
            class="inline-flex items-center justify-center p-2 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-controls="mobile-menu"
            :aria-expanded="isMenuOpen"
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
      <div v-show="isMenuOpen" id="mobile-menu" class="border-t border-line bg-paper xl:hidden">
        <div class="divide-y divide-line px-4">
          <RouterLink
            v-for="link in navLinks"
            :key="link.path"
            :to="link.path"
            class="block py-3 text-base text-muted"
            active-class="!text-ink font-medium"
            @click="isMenuOpen = false"
          >
            {{ link.name }}
          </RouterLink>
        </div>
      </div>
    </transition>
  </header>
</template>
