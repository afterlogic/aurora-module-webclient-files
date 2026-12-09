import { computed, nextTick, ref, watch, type Ref } from 'vue'

import { queryClient } from '@/api-client'

export function useFilesSearch(options: {
  selectedStorage: Ref<string>
  currentPath: Ref<string>
  searchPattern: Ref<string>
  navigateTo: (options: { search?: string }) => void
}) {
  const searchInput = ref('')
  const isSearchFocused = ref(false)
  const searchInputRef = ref<HTMLInputElement | null>(null)

  const isSearch = computed(() => options.searchPattern.value !== '')

  watch(
    () => options.searchPattern.value,
    (pattern) => {
      if (searchInput.value !== pattern) {
        searchInput.value = pattern
      }
    },
    { immediate: true },
  )

  function onSearchSubmit(): void {
    const nextSearch = searchInput.value.trim()

    if (nextSearch === options.searchPattern.value) {
      void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
      return
    }

    options.navigateTo({ search: nextSearch })
  }

  function onClearSearch(): void {
    if (options.searchPattern.value === '') {
      return
    }

    options.navigateTo({ search: '' })
  }

  function setSearchInputRef(element: HTMLInputElement | null): void {
    searchInputRef.value = element
  }

  function focusSearch(): void {
    void nextTick(() => {
      searchInputRef.value?.focus()
    })
  }

  return {
    searchInput,
    isSearchFocused,
    searchInputRef,
    setSearchInputRef,
    focusSearch,
    isSearch,
    onSearchSubmit,
    onClearSearch,
  }
}
