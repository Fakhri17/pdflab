<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertCircle, ArrowRight, LockOpen } from '@lucide/vue'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { isPasswordError } from '@/utils/file'

const props = defineProps({
  message: { type: String, default: '' },
  compact: { type: Boolean, default: false },
  file: { type: Object, default: null },
})

const route = useRoute()
const router = useRouter()
const handoff = useHandoffStore()

const showUnlockCta = computed(() => route.path !== '/unlock' && isPasswordError(props.message))

function openUnlock() {
  const targetFile = props.file || handoff.lastAttemptedPdf
  if (targetFile) handoff.sendTo('/unlock', router, targetFile)
  else router.push('/unlock')
}
</script>

<template>
  <div
    v-if="message"
    class="flex items-start rounded-md border border-accent/30 bg-accent/5 text-left text-sm text-accent"
    :class="compact ? 'gap-2 p-3' : 'gap-3 p-4'"
    role="alert"
  >
    <AlertCircle :size="compact ? 17 : 19" class="mt-0.5 shrink-0" />
    <div class="min-w-0 flex-1 space-y-2">
      <p>{{ message }}</p>
      <button
        v-if="showUnlockCta"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-md border border-accent/40 bg-sheet px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        @click="openUnlock"
      >
        <LockOpen :size="13" /> Open in Unlock PDF <ArrowRight :size="12" />
      </button>
    </div>
  </div>
</template>
