import { computed, ref } from 'vue'

import { DEFAULT_FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useFilesSettings } from './useFilesSettings'
import { useFilesStorages } from './useFilesStorages'

export function useFilesEmbeddedRoute() {
  const { defaultStorage } = useFilesSettings()
  const { storageTypes, checkStorageExists, getStorageDisplayName } = useFilesStorages()

  const selectedStorage = ref(defaultStorage.value || DEFAULT_FILE_STORAGE_TYPE)
  const currentPath = ref('')
  const searchPattern = ref('')

  const storageClass = computed(() => `storage_${selectedStorage.value}`)
  const storageDisplayName = computed(() => getStorageDisplayName(selectedStorage.value))

  function navigateToStorage(storageType: string): void {
    if (!checkStorageExists(storageType)) {
      return
    }

    selectedStorage.value = storageType
    currentPath.value = ''
    searchPattern.value = ''
  }

  function navigateToPath(path: string): void {
    currentPath.value = path
    searchPattern.value = ''
  }

  function navigateToFolder(fullPath: string): void {
    navigateToPath(fullPath.replace(/^\//, ''))
  }

  function navigateTo(options: {
    storage?: string
    path?: string
    search?: string
  }): void {
    if (options.storage && checkStorageExists(options.storage)) {
      selectedStorage.value = options.storage
    }

    if (options.path != null) {
      currentPath.value = options.path
    }

    if (options.search != null) {
      searchPattern.value = options.search
    }
  }

  if (!checkStorageExists(selectedStorage.value) && storageTypes.value.length > 0) {
    selectedStorage.value = storageTypes.value[0] ?? DEFAULT_FILE_STORAGE_TYPE
  }

  return {
    storageClass,
    selectedStorage,
    currentPath,
    searchPattern,
    storageDisplayName,
    navigateTo,
    navigateToStorage,
    navigateToPath,
    navigateToFolder,
  }
}

export type FilesRouteApi = ReturnType<typeof useFilesEmbeddedRoute>
