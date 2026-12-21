<script setup>
import { ArrowLeft, BarChart3, HardDrive, Lock, ShieldCheck } from '@lucide/vue'

const sections = [
  {
    icon: ShieldCheck,
    title: '100% client-side processing',
    body: 'Every PDF you open in pdflab is read, rendered, edited, and exported strictly inside your browser using JavaScript and WebAssembly (pdf.js and pdf-lib). Your documents, form answers, signatures, and PDF passwords are never transmitted to any server.',
  },
  {
    icon: HardDrive,
    title: 'Local browser storage',
    body: 'pdflab uses browser storage only for features you explicitly enable: optional saved signatures in Sign PDF (stored in localStorage and deletable anytime) and offline app assets cached by the Progressive Web App service worker.',
  },
  {
    icon: Lock,
    title: 'Memory cleanup & offline verification',
    body: 'Opened files and preview images live in temporary in-memory object URLs and are revoked as soon as you reset a tool or leave the page. You can disconnect from the internet after loading pdflab and verify that every tool still works offline.',
  },
  {
    icon: BarChart3,
    title: 'Privacy-friendly analytics',
    body: 'pdflab loads a lightweight aggregate page-view script (webanalytics.adides.org) to understand which tools are most useful. It does not use cross-site tracking cookies and never has access to your files, filenames, or document contents.',
  },
]
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
    <RouterLink
      to="/"
      class="inline-flex items-center gap-1.5 font-mono text-xs text-muted transition-colors hover:text-ink"
    >
      <ArrowLeft :size="14" /> All PDF tools
    </RouterLink>

    <h1 class="mt-6 font-display text-5xl leading-none tracking-tight sm:text-6xl">
      Privacy &amp; Security<span class="text-accent">.</span>
    </h1>
    <p class="mt-4 max-w-2xl text-base leading-7 text-muted">
      pdflab is built around a simple rule: your PDF files never leave your device.
    </p>

    <div class="mt-10 grid gap-5 sm:grid-cols-2">
      <article
        v-for="item in sections"
        :key="item.title"
        class="rounded-md border border-line bg-sheet p-5 sm:p-6"
      >
        <component :is="item.icon" :size="20" class="text-accent" />
        <h2 class="mt-4 font-display text-2xl leading-tight text-ink">{{ item.title }}</h2>
        <p class="mt-2.5 text-sm leading-6 text-muted">{{ item.body }}</p>
      </article>
    </div>

    <section class="mt-10 rounded-md border border-line bg-sheet p-6">
      <h2 class="font-display text-3xl leading-tight text-ink">Open source &amp; contact</h2>
      <p class="mt-3 text-sm leading-6 text-muted">
        pdflab is dual-licensed under MIT and GPL-3.0 so anyone can inspect how documents are
        handled in the browser. If you have a security question or privacy concern, reach out at
        <a
          href="mailto:fakhricoffe@gmail.com"
          class="font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-accent"
        >
          fakhricoffe@gmail.com </a
        >.
      </p>
    </section>
  </div>
</template>
