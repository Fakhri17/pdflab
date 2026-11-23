<script setup>
import {
  ArrowRight,
  Droplets,
  FileImage,
  FileStack,
  LockKeyhole,
  RotateCw,
  Scissors,
  ShieldCheck,
  Zap,
} from '@lucide/vue'

const tools = [
  {
    name: 'Split PDF',
    description: 'Pisahkan halaman PDF, atur ulang urutannya, lalu unduh hasilnya dengan mudah.',
    href: '/split',
    icon: Scissors,
    available: true,
    label: 'Mulai gunakan',
    tone: 'indigo',
  },
  {
    name: 'Merge PDF',
    description: 'Gabungkan beberapa file PDF menjadi satu dokumen yang rapi.',
    icon: FileStack,
    href: '/merge',
    available: true,
    label: 'Mulai gunakan',
    tone: 'indigo',
  },
  {
    name: 'Organize PDF',
    description: 'Putar, hapus, dan susun ulang halaman dalam satu file PDF.',
    icon: RotateCw,
    href: '/organize',
    available: true,
    label: 'Mulai gunakan',
    tone: 'indigo',
  },
  {
    name: 'Images to PDF',
    description: 'Konversi PNG dan JPEG menjadi PDF, atur urutan, dan pilih ukuran halaman.',
    icon: FileImage,
    href: '/images-to-pdf',
    available: true,
    label: 'Mulai gunakan',
    tone: 'indigo',
  },
  {
    name: 'Add Watermark',
    description:
      'Tambahkan watermark teks atau gambar dengan posisi, opacity, dan halaman yang fleksibel.',
    icon: Droplets,
    href: '/watermark',
    available: true,
    label: 'Mulai gunakan',
    tone: 'indigo',
  },
  {
    name: 'Compress PDF',
    description: 'Kurangi ukuran PDF dengan mengkompres ulang gambar langsung di browser.',
    icon: Zap,
    href: '/compress',
    available: true,
    label: 'Mulai gunakan',
    tone: 'indigo',
  },
]
</script>

<template>
  <main class="overflow-hidden">
    <section class="relative px-4 pb-16 pt-16 sm:px-6 sm:pb-20 sm:pt-24 lg:px-8">
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-110"
        style="background: radial-gradient(circle at top, #e0e7ff, transparent 68%)"
        aria-hidden="true"
      />
      <div class="relative z-10 mx-auto max-w-4xl text-center">
        <span
          class="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
        >
          <FileStack :size="14" /> PDF TOOLS · CEPAT & PRIVAT
        </span>
        <h1 class="mt-6 text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
          Semua tools PDF yang kamu butuhkan.
        </h1>
        <p class="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-500 sm:text-lg">
          Kelola file PDF langsung dari browser. Sederhana, cepat, dan file tetap berada di
          perangkat kamu.
        </p>
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
      <div class="mb-7 flex items-end justify-between gap-4">
        <div>
          <p class="text-sm font-semibold text-indigo-600">Pilih kebutuhanmu</p>
          <h2 class="mt-1 text-2xl font-bold tracking-tight text-slate-950">PDF tools</h2>
        </div>
        <span class="hidden text-sm text-slate-400 sm:block">Semua proses berjalan di browser</span>
      </div>

      <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="tool in tools"
          :key="tool.name"
          class="group relative flex min-h-64 flex-col overflow-hidden rounded-2xl border bg-white p-6 shadow-sm transition"
          :class="
            tool.available
              ? 'border-indigo-100 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-100/60'
              : 'border-slate-200'
          "
        >
          <RouterLink
            v-if="tool.available"
            :to="tool.href"
            :aria-label="`Buka ${tool.name}`"
            class="absolute inset-0 z-0 rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200"
          />
          <div class="pointer-events-none relative z-10 flex items-start justify-between">
            <span
              class="grid size-12 place-items-center rounded-2xl"
              :class="
                tool.available
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                  : 'bg-slate-100 text-slate-400'
              "
            >
              <component :is="tool.icon" :size="23" />
            </span>
            <span
              class="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              :class="
                tool.available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
              "
            >
              {{ tool.label }}
            </span>
          </div>
          <h3 class="pointer-events-none relative z-10 mt-7 text-xl font-bold text-slate-900">
            {{ tool.name }}
          </h3>
          <p class="pointer-events-none relative z-10 mt-2 text-sm leading-6 text-slate-500">
            {{ tool.description }}
          </p>
          <span
            v-if="tool.available"
            class="pointer-events-none relative z-10 mt-auto inline-flex w-fit items-center gap-2 pt-6 text-sm font-semibold text-indigo-700 transition group-hover:gap-3"
          >
            Buka tool <ArrowRight :size="16" />
          </span>
        </article>
      </div>
    </section>

    <section class="border-y border-slate-200 bg-white px-4 py-10 sm:px-6 lg:px-8">
      <div class="mx-auto grid max-w-5xl gap-6 text-center sm:grid-cols-3">
        <div class="flex flex-col items-center gap-2">
          <ShieldCheck :size="21" class="text-emerald-500" />
          <h3 class="font-semibold text-slate-800">Privat secara default</h3>
          <p class="text-sm text-slate-500">File tidak diunggah ke server.</p>
        </div>
        <div class="flex flex-col items-center gap-2">
          <Zap :size="21" class="text-amber-500" />
          <h3 class="font-semibold text-slate-800">Praktis dan ringan</h3>
          <p class="text-sm text-slate-500">Tidak perlu install aplikasi tambahan.</p>
        </div>
        <div class="flex flex-col items-center gap-2">
          <LockKeyhole :size="21" class="text-indigo-500" />
          <h3 class="font-semibold text-slate-800">Tetap di perangkatmu</h3>
          <p class="text-sm text-slate-500">Kamu memegang kendali atas file.</p>
        </div>
      </div>
    </section>
  </main>
</template>
