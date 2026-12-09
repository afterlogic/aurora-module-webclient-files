import { computed, ref } from 'vue'

import type { FilesSortFieldValue } from '../config/sortTypes'
import { useFilesSettings } from './useFilesSettings'
import {
  buildFilesSortList,
  getDefaultFilesSortField,
  getDefaultFilesSortOrder,
} from '../utils/resolveFilesSort'

export function useFilesListSort() {
  const { settings } = useFilesSettings()

  const sortBy = ref<FilesSortFieldValue | null>(null)
  const sortOrder = ref<'Asc' | 'Desc' | null>(null)

  const bSortEnabled = computed(
    () =>
      settings.value.filesSortBy.allow && settings.value.filesSortBy.displayOptions.length > 0,
  )

  const sortList = computed(() => buildFilesSortList(settings.value.filesSortBy.displayOptions))

  const resolvedSortBy = computed<FilesSortFieldValue>(() => {
    if (sortBy.value != null) {
      return sortBy.value
    }

    const defaultName = getDefaultFilesSortField(settings.value.filesSortBy)

    return defaultName === 'Size' ? 1 : defaultName === 'Modified' ? 2 : 0
  })

  const resolvedSortOrder = computed<'Asc' | 'Desc'>(() => {
    if (sortOrder.value != null) {
      return sortOrder.value
    }

    return getDefaultFilesSortOrder(settings.value.filesSortBy)
  })

  const sortOrderAsc = computed(() => resolvedSortOrder.value === 'Asc')
  const sortOrderDesc = computed(() => resolvedSortOrder.value === 'Desc')

  function executeSort(nextSortBy: FilesSortFieldValue): void {
    if (resolvedSortBy.value === nextSortBy) {
      sortOrder.value = resolvedSortOrder.value === 'Asc' ? 'Desc' : 'Asc'
      return
    }

    sortBy.value = nextSortBy
    sortOrder.value = getDefaultFilesSortOrder(settings.value.filesSortBy)
  }

  return {
    bSortEnabled,
    sortList,
    resolvedSortBy,
    resolvedSortOrder,
    sortOrderAsc,
    sortOrderDesc,
    executeSort,
  }
}
