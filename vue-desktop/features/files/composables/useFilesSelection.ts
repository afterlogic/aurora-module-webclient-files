import { computed, ref, watch, type Ref } from 'vue'

export interface SelectableListEntry {
  selectionKey: string
}

export function useFilesSelection(items: Ref<SelectableListEntry[]>) {
  const selectedKey = ref('')
  const checkedKeys = ref<Set<string>>(new Set())
  const lastClickedIndex = ref<number | null>(null)

  watch(items, (nextItems) => {
    const availableKeys = new Set(nextItems.map((item) => item.selectionKey))

    if (selectedKey.value !== '' && !availableKeys.has(selectedKey.value)) {
      selectedKey.value = ''
    }

    const nextChecked = new Set(
      [...checkedKeys.value].filter((key) => availableKeys.has(key)),
    )

    if (nextChecked.size !== checkedKeys.value.size) {
      checkedKeys.value = nextChecked
    }
  })

  function isSelected(selectionKey: string): boolean {
    return selectedKey.value === selectionKey
  }

  function isChecked(selectionKey: string): boolean {
    return checkedKeys.value.has(selectionKey)
  }

  function toggleChecked(selectionKey: string): void {
    const next = new Set(checkedKeys.value)

    if (next.has(selectionKey)) {
      next.delete(selectionKey)
    } else {
      next.add(selectionKey)
    }

    checkedKeys.value = next
  }

  function handleItemClick(selectionKey: string, index: number, event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey) {
      toggleChecked(selectionKey)
      lastClickedIndex.value = index
      return
    }

    if (event.shiftKey) {
      if (lastClickedIndex.value == null) {
        lastClickedIndex.value = index
      }

      const wasChecked = checkedKeys.value.has(selectionKey)
      const shouldCheck = !wasChecked
      const next = new Set(checkedKeys.value)

      if (wasChecked) {
        next.delete(selectionKey)
      } else {
        next.add(selectionKey)
      }

      const start = Math.min(lastClickedIndex.value, index)
      const end = Math.max(lastClickedIndex.value, index)

      for (let i = start; i <= end; i += 1) {
        const item = items.value[i]

        if (!item) {
          continue
        }

        if (shouldCheck) {
          next.add(item.selectionKey)
        } else {
          next.delete(item.selectionKey)
        }
      }

      checkedKeys.value = next
      selectedKey.value = selectionKey
      return
    }

    checkedKeys.value = new Set()
    lastClickedIndex.value = index
    selectedKey.value = selectionKey
  }

  const selectedFiles = computed(() =>
    items.value.filter((item) => checkedKeys.value.has(item.selectionKey)),
  )

  function clearChecked(): void {
    checkedKeys.value = new Set()
  }

  function clearSelection(): void {
    selectedKey.value = ''
    checkedKeys.value = new Set()
    lastClickedIndex.value = null
  }

  function selectByIndex(index: number): void {
    const item = items.value[index]

    if (!item) {
      return
    }

    selectedKey.value = item.selectionKey
    lastClickedIndex.value = index
    checkedKeys.value = new Set()
  }

  function getSelectedIndex(): number {
    if (selectedKey.value === '') {
      return -1
    }

    return items.value.findIndex((item) => item.selectionKey === selectedKey.value)
  }

  function toggleSelectAll(): void {
    const allKeys = items.value.map((item) => item.selectionKey)

    if (allKeys.length === 0) {
      return
    }

    const checkedCount = checkedKeys.value.size
    const allChecked = checkedCount === allKeys.length
    const hasAnyChecked = checkedCount > 0
    const isIncomplete = hasAnyChecked && !allChecked

    const shouldCheckAll = !(hasAnyChecked && !isIncomplete)

    if (shouldCheckAll) {
      checkedKeys.value = new Set(allKeys)
      return
    }

    checkedKeys.value = new Set()
  }

  function setCheckedRange(fromIndex: number, toIndex: number, shouldCheck: boolean): void {
    const start = Math.min(fromIndex, toIndex)
    const end = Math.max(fromIndex, toIndex)
    const next = new Set(checkedKeys.value)

    for (let i = start; i <= end; i += 1) {
      const item = items.value[i]

      if (!item) {
        continue
      }

      if (shouldCheck) {
        next.add(item.selectionKey)
      } else {
        next.delete(item.selectionKey)
      }
    }

    checkedKeys.value = next
  }

  function toggleCheckedAtIndex(index: number): void {
    const item = items.value[index]

    if (!item) {
      return
    }

    toggleChecked(item.selectionKey)
  }

  return {
    selectedKey,
    checkedKeys,
    isSelected,
    isChecked,
    toggleChecked,
    handleItemClick,
    selectedFiles,
    clearChecked,
    clearSelection,
    selectByIndex,
    getSelectedIndex,
    toggleSelectAll,
    setCheckedRange,
    toggleCheckedAtIndex,
  }
}
