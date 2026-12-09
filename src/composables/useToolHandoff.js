import { onMounted } from 'vue'
import { useHandoffStore } from '@/stores/useHandoffStore'

export function useReceiveHandoff(onFile) {
  const handoff = useHandoffStore()

  onMounted(() => {
    const incoming = handoff.consumePending()
    if (incoming) onFile([incoming])
  })
}
