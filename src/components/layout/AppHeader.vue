<script setup>
import { ref } from 'vue'
import { FileStack, Menu, X } from '@lucide/vue'

const isMenuOpen = ref(false)

const navLinks = [
  { name: 'Split', path: '/split' },
  { name: 'Merge', path: '/merge' },
  { name: 'Organize', path: '/organize' },
  { name: 'Images', path: '/images-to-pdf' },
  { name: 'Watermark', path: '/watermark' },
  { name: 'Compress', path: '/compress' },
]
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-md">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center justify-between">
        <!-- Logo -->
        <RouterLink
          to="/"
          class="flex items-center gap-3 text-slate-950"
          @click="isMenuOpen = false"
        >
          <span
            class="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200"
          >
            <FileStack :size="21" />
          </span>
          <span class="text-xl font-bold tracking-tight"
            >pdflab<span class="text-indigo-600">.</span></span
          >
        </RouterLink>

        <!-- Desktop Navigation -->
        <nav class="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600">
          <RouterLink
            v-for="link in navLinks"
            :key="link.path"
            :to="link.path"
            class="rounded-lg px-3 py-2 transition hover:bg-indigo-50 hover:text-indigo-700"
            active-class="bg-indigo-50 text-indigo-700 font-semibold"
          >
            {{ link.name }}
          </RouterLink>
        </nav>

        <!-- Mobile Menu Button -->
        <div class="flex md:hidden">
          <button
            @click="isMenuOpen = !isMenuOpen"
            type="button"
            class="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            aria-controls="mobile-menu"
            :aria-expanded="isMenuOpen"
          >
            <span class="sr-only">Open main menu</span>
            <Menu v-if="!isMenuOpen" :size="24" />
            <X v-else :size="24" />
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Navigation Menu -->
    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="transform scale-95 opacity-0"
      enter-to-class="transform scale-100 opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="transform scale-100 opacity-100"
      leave-to-class="transform scale-95 opacity-0"
    >
      <div
        v-show="isMenuOpen"
        id="mobile-menu"
        class="md:hidden border-t border-slate-100 bg-white animate-fade-in"
      >
        <div class="space-y-1 px-4 py-3">
          <RouterLink
            v-for="link in navLinks"
            :key="link.path"
            :to="link.path"
            class="block rounded-lg px-3 py-2 text-base font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
            active-class="bg-indigo-50 text-indigo-700 font-semibold"
            @click="isMenuOpen = false"
          >
            {{ link.name }}
          </RouterLink>
        </div>
      </div>
    </transition>
  </header>
</template>
