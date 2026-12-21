<script setup>
import { onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LockOpen,
  RotateCcw,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import ToolSeoSection from '@/components/shared/ToolSeoSection.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { useUnlockStore } from '@/stores/useUnlockStore'
import { useReceiveHandoff } from '@/composables/useToolHandoff'
import { pluralize } from '@/utils/format'

const store = useUnlockStore()
useReceiveHandoff(store.addFile)

const showPassword = ref(false)
const qualityOptions = [
  { value: 150, label: 'Standard', hint: '150 dpi' },
  { value: 200, label: 'Sharp', hint: '200 dpi' },
  { value: 300, label: 'Print', hint: '300 dpi' },
]

onUnmounted(store.reset)
</script>

<template>
  <div :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl">
        <h1 class="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          Unlock PDF<span class="text-accent">.</span>
        </h1>
        <p class="mt-4 text-base leading-7 text-muted">
          Open password-protected PDFs or remove printing and copying restrictions locally in your
          browser.
        </p>
        <div class="mt-10"><UploadZone :multiple="false" @files="store.addFile" /></div>
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-accent"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
      </section>
      <ToolSeoSection tool="unlock" />
    </template>

    <template v-else>
      <div class="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="font-display text-4xl leading-none">Unlock PDF</h1>
            <p class="mt-2 truncate font-mono text-xs text-muted">
              {{ store.file.name }}<template v-if="store.pageCount">
                · {{ pluralize(store.pageCount, 'page') }}</template
              >
            </p>
          </div>
          <button
            class="inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-3 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-ink"
            :disabled="store.isProcessing"
            @click="store.reset"
          >
            <RotateCcw :size="16" /> Change PDF
          </button>
        </div>

        <div v-if="store.isLoading" class="rounded-md border border-line bg-sheet p-10">
          <Loader label="Checking PDF protection..." />
        </div>

        <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section
            class="flex min-h-[420px] flex-col items-center justify-center gap-4 rounded-md border border-line bg-line/25 p-6"
          >
            <template v-if="store.preview">
              <img
                :src="store.preview"
                alt="First page preview"
                class="max-h-[580px] max-w-full border border-line bg-white object-contain"
              />
              <p class="font-mono text-xs text-muted">Page 1 preview · unlocked</p>
            </template>
            <div v-else class="max-w-xs text-center">
              <div
                class="mx-auto mb-4 grid size-14 place-items-center rounded-full border border-line bg-sheet text-accent"
              >
                <Lock :size="24" />
              </div>
              <p class="font-display text-2xl text-ink">Password required</p>
              <p class="mt-2 text-sm leading-6 text-muted">
                Enter the PDF password on the right to decrypt and preview this document locally.
              </p>
            </div>
          </section>

          <section class="space-y-5 self-start rounded-md border border-line bg-sheet p-5 sm:p-6">
            <div
              v-if="store.status === 'owner-locked'"
              class="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
            >
              <LockOpen :size="18" class="mt-0.5 shrink-0" />
              <div>
                <p class="font-semibold">Permission lock detected</p>
                <p class="mt-0.5 text-xs leading-5">
                  No open password is needed. Restrictions can be removed losslessly while keeping
                  text selectable.
                </p>
              </div>
            </div>

            <div
              v-else-if="store.status === 'unlocked'"
              class="flex items-start gap-2.5 rounded-md border border-line bg-paper p-3.5 text-sm text-ink/85"
            >
              <CheckCircle2 :size="18" class="mt-0.5 shrink-0 text-emerald-700" />
              <div>
                <p class="font-semibold">Not password-protected</p>
                <p class="mt-0.5 text-xs leading-5 text-muted">
                  This PDF has no password lock. You can still save a clean copy or send it to
                  another tool.
                </p>
              </div>
            </div>

            <form
              v-else-if="!store.verified"
              class="space-y-4"
              @submit.prevent="store.submitPassword"
            >
              <label class="block text-sm font-medium text-ink/80">
                PDF password
                <div class="relative mt-1.5">
                  <input
                    v-model="store.password"
                    :type="showPassword ? 'text' : 'password'"
                    autocomplete="off"
                    placeholder="Enter document password"
                    class="w-full rounded-md border border-line bg-sheet py-2.5 pl-3 pr-10 text-sm outline-none focus:border-ink"
                  />
                  <button
                    type="button"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    @click="showPassword = !showPassword"
                  >
                    <EyeOff v-if="showPassword" :size="16" />
                    <Eye v-else :size="16" />
                  </button>
                </div>
              </label>

              <button
                type="submit"
                :disabled="!store.password || store.isVerifying"
                class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:opacity-50"
              >
                <KeyRound :size="16" />
                {{ store.isVerifying ? 'Unlocking...' : 'Unlock & Preview' }}
              </button>
            </form>

            <template v-else>
              <div
                class="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
              >
                <CheckCircle2 :size="18" class="mt-0.5 shrink-0" />
                <div>
                  <p class="font-semibold">Password accepted</p>
                  <p class="mt-0.5 text-xs leading-5">
                    Ready to export an unlocked copy without a password prompt.
                  </p>
                </div>
              </div>

              <fieldset>
                <legend class="mb-2 text-sm font-medium text-ink/80">Export quality</legend>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    v-for="item in qualityOptions"
                    :key="item.value"
                    type="button"
                    class="rounded-md border px-2 py-2 text-sm font-medium transition-colors"
                    :class="
                      store.dpi === item.value
                        ? 'border-ink bg-ink text-paper'
                        : 'border-line text-ink/75 hover:border-ink'
                    "
                    @click="store.dpi = item.value"
                  >
                    {{ item.label }}
                    <span class="block font-mono text-[10px] opacity-65">{{ item.hint }}</span>
                  </button>
                </div>
                <p class="mt-2 text-xs leading-5 text-muted">
                  Password-encrypted PDFs are decrypted locally and re-rendered as page images at
                  your selected resolution (text will no longer be selectable).
                </p>
              </fieldset>
            </template>

            <ProgressBar
              v-if="store.isProcessing"
              :value="store.progress"
              label="Creating unlocked PDF..."
            />

            <div
              v-if="store.error"
              class="flex items-start gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent"
              role="alert"
            >
              <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
            </div>

            <button
              v-if="store.canProcess || store.isProcessing"
              type="button"
              :disabled="!store.canProcess"
              class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.process"
            >
              <Download :size="18" />
              {{ store.isProcessing ? 'Unlocking...' : 'Download Unlocked PDF' }}
            </button>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>
