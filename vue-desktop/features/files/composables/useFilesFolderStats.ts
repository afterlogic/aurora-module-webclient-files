import { computed, ref, watch, type Ref } from 'vue'

import { queryClient } from '@/api-client'
import { t } from '@/commons/i18n/i18n'

import type { FileFileItem, FileFolderItem } from '../types/fileListItem'
import { formatFileSize } from '../utils/formatFileSize'

export function useFilesFolderStats(
  folders: Ref<FileFolderItem[]>,
  files: Ref<FileFileItem[]>,
  checkedKeys: Ref<Set<string>>,
) {
  return computed(() => {
    if (files.value.length === 0 && folders.value.length === 0) {
      return ''
    }

    const sizeOverall = files.value.reduce((sum, file) => sum + file.size, 0)
    let output =
      files.value.length === 0 && folders.value.length === 0
        ? ''
        : t('FILESWEBCLIENT/CURRENT_FOLDER_STATS', {
            SIZE_OVERAL: formatFileSize(sizeOverall),
            FILES_OVERAL: String(files.value.length),
            FOLDERS_OVERAL: String(folders.value.length),
          })

    const selectedFiles = files.value.filter((file) => checkedKeys.value.has(file.selectionKey))
    const selectedFolders = folders.value.filter((folder) =>
      checkedKeys.value.has(folder.selectionKey),
    )

    if (selectedFiles.length > 0) {
      const selectedSize = selectedFiles.reduce((sum, file) => sum + file.size, 0)

      output += ` | ${t('FILESWEBCLIENT/CURRENT_FOLDER_STATS_SELECTED_FILES', {
        SIZE_SELECTED: formatFileSize(selectedSize),
        FILES_SELECTED: String(selectedFiles.length),
      })}`
    }

    if (selectedFolders.length > 0) {
      output += ` | ${t('FILESWEBCLIENT/CURRENT_FOLDER_STATS_SELECTED_FOLDERS', {
        FOLDERS_SELECTED: String(selectedFolders.length),
      })}`
    }

    return output
  })
}

export function useFilesFavoriteState(files: Ref<FileFileItem[]>) {
  const favoriteOverrides = ref<Record<string, boolean>>({})

  watch(files, (nextFiles) => {
    const nextKeys = new Set(nextFiles.map((file) => file.selectionKey))
    const nextOverrides: Record<string, boolean> = {}

    for (const [key, value] of Object.entries(favoriteOverrides.value)) {
      if (nextKeys.has(key)) {
        nextOverrides[key] = value
      }
    }

    favoriteOverrides.value = nextOverrides
  })

  function isFavorite(file: FileFileItem): boolean {
    return favoriteOverrides.value[file.selectionKey] ?? file.isFavorite
  }

  function setFavorite(file: FileFileItem, value: boolean): void {
    favoriteOverrides.value = {
      ...favoriteOverrides.value,
      [file.selectionKey]: value,
    }
  }

  function clearFavoriteOverride(selectionKey: string): void {
    const next = { ...favoriteOverrides.value }
    delete next[selectionKey]
    favoriteOverrides.value = next
  }

  function refreshFilesList(): void {
    void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
  }

  return {
    isFavorite,
    setFavorite,
    clearFavoriteOverride,
    refreshFilesList,
  }
}
