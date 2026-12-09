import { ref } from 'vue'

const RECEIVED_ANIM_DURATION_MS = 500

export const filesReceivedAnimTargets = ref<Record<string, boolean>>({})

export function triggerFilesReceivedAnim(targetId: string): void {
  filesReceivedAnimTargets.value = {
    ...filesReceivedAnimTargets.value,
    [targetId]: true,
  }

  window.setTimeout(() => {
    const next = { ...filesReceivedAnimTargets.value }
    delete next[targetId]
    filesReceivedAnimTargets.value = next
  }, RECEIVED_ANIM_DURATION_MS)
}

export function isFilesReceivedAnim(targetId: string): boolean {
  return filesReceivedAnimTargets.value[targetId] === true
}
