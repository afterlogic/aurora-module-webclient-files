import { ref } from 'vue'

export function useFilesDeletedItems() {
  const deletedKeys = ref(new Set<string>())

  function markDeleted(keys: string[]): void {
    if (keys.length === 0) {
      return
    }

    const next = new Set(deletedKeys.value)

    for (const key of keys) {
      next.add(key)
    }

    deletedKeys.value = next
  }

  function clearDeleted(keys: string[]): void {
    if (keys.length === 0) {
      return
    }

    const next = new Set(deletedKeys.value)

    for (const key of keys) {
      next.delete(key)
    }

    deletedKeys.value = next
  }

  function clearAllDeleted(): void {
    if (deletedKeys.value.size === 0) {
      return
    }

    deletedKeys.value = new Set()
  }

  function isDeleted(key: string): boolean {
    return deletedKeys.value.has(key)
  }

  return {
    markDeleted,
    clearDeleted,
    clearAllDeleted,
    isDeleted,
  }
}
