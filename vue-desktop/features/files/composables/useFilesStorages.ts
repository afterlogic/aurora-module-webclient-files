import { computed } from 'vue'

import type { FileStorage } from '../types/fileStorage'
import { parseFileStorageEntry } from '../utils/parseFileStorages'

import { useFilesSettings } from './useFilesSettings'
import { useGetFileStoragesQuery } from '../queries/getStorages.query'

function mergeStorages(bootstrapStorages: FileStorage[], apiStorages: FileStorage[]): FileStorage[] {
  const merged = new Map<string, FileStorage>()

  for (const storage of bootstrapStorages) {
    merged.set(storage.type, storage)
  }

  for (const storage of apiStorages) {
    merged.set(storage.type, storage)
  }

  return [...merged.values()]
}

export function useFilesStorages() {
  const { settings } = useFilesSettings()
  const storagesQuery = useGetFileStoragesQuery(settings.value.storagesCount > 0)

  const bootstrapStorages = computed(() =>
    settings.value.storages
      .map((entry) =>
        parseFileStorageEntry({
          Type: entry.Type,
          DisplayName: entry.DisplayName,
          IsDroppable: true,
        }),
      )
      .filter((entry): entry is FileStorage => entry != null),
  )

  const apiStorages = computed(() => storagesQuery.data.value ?? [])

  const storages = computed(() => {
    if (apiStorages.value.length > 0) {
      return mergeStorages(bootstrapStorages.value, apiStorages.value)
    }

    return bootstrapStorages.value
  })

  const visibleStorages = computed(() => storages.value.filter((storage) => !storage.hideInList))

  const storageTypes = computed(() => storages.value.map((storage) => storage.type))

  function checkStorageExists(storageType: string): boolean {
    return storages.value.some((storage) => storage.type === storageType)
  }

  function getStorageDisplayName(storageType: string): string {
    const storage = storages.value.find((entry) => entry.type === storageType)

    return storage?.displayName ?? storageType
  }

  return {
    storages,
    visibleStorages,
    storageTypes,
    checkStorageExists,
    getStorageDisplayName,
    storagesQuery,
  }
}
