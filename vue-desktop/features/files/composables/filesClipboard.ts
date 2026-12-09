import { computed, ref } from 'vue'

import type { FilesClipboardItem } from '../types/filesClipboardItem'

const copiedItems = ref<FilesClipboardItem[]>([])
const cutItems = ref<FilesClipboardItem[]>([])

export function useFilesClipboard() {
  const savedItemsCount = computed(() => copiedItems.value.length + cutItems.value.length)

  function setCopied(items: FilesClipboardItem[]): void {
    cutItems.value = []
    copiedItems.value = items
  }

  function setCut(items: FilesClipboardItem[]): void {
    copiedItems.value = []
    cutItems.value = items
  }

  function clearCopied(): void {
    copiedItems.value = []
  }

  function clearCut(): void {
    cutItems.value = []
  }

  return {
    copiedItems,
    cutItems,
    savedItemsCount,
    setCopied,
    setCut,
    clearCopied,
    clearCut,
  }
}
