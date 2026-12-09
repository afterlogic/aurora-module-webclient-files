import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import { useModal } from '@/commons/composables/useModal'
import { t } from '@/commons/i18n/i18n'
import { useAppHeaderStore } from '@/commons/store/appHeader.store'
import { getAppEntry } from '@/commons/utils/appEntry'

import type { FileFileItem, FileListEntry, FilePathBreadcrumb } from '../types/fileListItem'
import {
  type GetPublicFilesParams,
  useGetPublicFilesQuery,
} from '../queries/getPublicFiles.query'
import { useFilesListSort } from './useFilesListSort'
import { useFilesSelection } from './useFilesSelection'
import { useFilesSettings } from './useFilesSettings'
import { useFilesFolderStats } from './useFilesFolderStats'
import { getFileMainAction } from '../utils/fileItemActions'
import { normalizeFilesApiPath } from '../utils/filesApiPath'
import { sortFileListItems } from '../utils/sortFileList'
import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { buildFilesBreadcrumbsFromPath } from '../utils/buildFilesBreadcrumbsFromPath'
import {
  getLastPublicFilesPathSegment,
  parsePublicFilesPathFromHash,
  setPublicFilesHash,
} from '../utils/publicFilesHash'
import {
  executeFileMainAction,
  type FileActionHandlers,
} from '../utils/fileViewActions'

const PUBLIC_ROOT_FALLBACK_KEY = 'FILESWEBCLIENT/LABEL_PERSONAL_STORAGE'

function resolvePublicHash(): string {
  const entry = getAppEntry()

  if (entry.kind === 'public-files' && entry.hash !== '') {
    return entry.hash
  }

  return ''
}

function resolvePublicRootDisplayName(bootstrapFolderName: string): string {
  if (bootstrapFolderName.trim() !== '') {
    return bootstrapFolderName
  }

  return t(PUBLIC_ROOT_FALLBACK_KEY)
}

export function usePublicFilesScreen() {
  const headerStore = useAppHeaderStore()
  const modal = useModal()
  const { settings: filesSettings } = useFilesSettings()
  const listSort = useFilesListSort()

  const publicHash = computed(() => {
    const fromEntry = resolvePublicHash()

    if (fromEntry !== '') {
      return fromEntry
    }

    return filesSettings.value.publicHash
  })

  const bootstrapPublicFolderName = computed(() => filesSettings.value.publicFolderName)

  const currentPath = ref(parsePublicFilesPathFromHash(window.location.hash))
  const breadcrumbs = ref<FilePathBreadcrumb[]>([])

  const storageDisplayName = computed(() =>
    resolvePublicRootDisplayName(bootstrapPublicFolderName.value),
  )

  const publicHeaderTitle = computed(() => {
    const fromBootstrap = bootstrapPublicFolderName.value.trim()

    if (fromBootstrap !== '') {
      return fromBootstrap
    }

    const path = currentPath.value

    if (path !== '') {
      return getLastPublicFilesPathSegment(path)
    }

    return t(PUBLIC_ROOT_FALLBACK_KEY)
  })

  const displayBreadcrumbs = computed(() => {
    if (breadcrumbs.value.length > 0) {
      return breadcrumbs.value
    }

    if (currentPath.value === '') {
      return []
    }

    return buildFilesBreadcrumbsFromPath(FILE_STORAGE_TYPE.Personal, currentPath.value)
  })

  const queryParams = computed<GetPublicFilesParams | null>(() => {
    const hash = publicHash.value

    if (hash === '') {
      return null
    }

    return {
      Hash: hash,
      Path: normalizeFilesApiPath(currentPath.value),
    }
  })

  const filesQuery = useGetPublicFilesQuery(queryParams)

  const rawFolders = computed(() => filesQuery.data.value?.folders ?? [])
  const rawFiles = computed(() => filesQuery.data.value?.files ?? [])

  const folders = computed(() =>
    sortFileListItems(
      { folders: rawFolders.value, files: [] },
      listSort.resolvedSortBy.value,
      listSort.resolvedSortOrder.value,
    ).folders,
  )

  const files = computed(() =>
    sortFileListItems(
      { folders: [], files: rawFiles.value },
      listSort.resolvedSortBy.value,
      listSort.resolvedSortOrder.value,
    ).files,
  )

  const selectableItems = computed(() => [...folders.value, ...files.value])

  const selection = useFilesSelection(selectableItems)

  const isLoading = computed(
    () =>
      filesQuery.isFetching.value &&
      (filesQuery.isPending.value || filesQuery.isPlaceholderData.value),
  )
  const hasError = computed(() => filesQuery.isError.value)
  const isEmpty = computed(
    () =>
      !isLoading.value &&
      !hasError.value &&
      folders.value.length === 0 &&
      files.value.length === 0,
  )

  const folderStatsString = useFilesFolderStats(folders, files, selection.checkedKeys)

  const listCheckedAndSelected = computed<FileListEntry[]>(() => {
    const result: FileListEntry[] = []
    const includedKeys = new Set<string>()

    for (const key of selection.checkedKeys.value) {
      const item = selectableItems.value.find((entry) => entry.selectionKey === key)

      if (item) {
        result.push(item)
        includedKeys.add(key)
      }
    }

    if (
      selection.selectedKey.value !== '' &&
      !includedKeys.has(selection.selectedKey.value)
    ) {
      const selectedItem = selectableItems.value.find(
        (entry) => entry.selectionKey === selection.selectedKey.value,
      )

      if (selectedItem) {
        result.push(selectedItem)
      }
    }

    return result
  })

  const firstSelectedFile = computed<FileFileItem | null>(() => {
    const file = listCheckedAndSelected.value.find(
      (item): item is FileFileItem => item.kind === 'file',
    )

    return file ?? null
  })

  const listInfoText = computed(() => {
    if (isLoading.value && folders.value.length === 0 && files.value.length === 0) {
      return t('COREWEBCLIENT/INFO_LOADING')
    }

    if (hasError.value) {
      return t('FILESWEBCLIENT/ERROR_FILES_NOT_RECEIVED')
    }

    if (isEmpty.value) {
      return t('FILESWEBCLIENT/INFO_FOLDER_IS_EMPTY')
    }

    return ''
  })

  function updatePublicHeader(folderName: string): void {
    headerStore.registerItem({
      moduleId: 'files',
      type: 'link',
      linkText: folderName,
      hash: '',
      className: 'files',
      allowChangeTitle: false,
    })

    if (folderName !== '') {
      document.title = folderName
    }
  }

  function syncPathFromHash(): void {
    currentPath.value = parsePublicFilesPathFromHash(window.location.hash)
  }

  function navigateToPath(path: string): void {
    const normalizedPath = path.replace(/^\//, '')

    if (normalizedPath === currentPath.value) {
      void filesQuery.refetch()
      return
    }

    setPublicFilesHash(normalizedPath)
  }

  function navigateToFolder(fullPath: string): void {
    navigateToPath(fullPath.replace(/^\//, ''))
  }

  const fileActionHandlers: FileActionHandlers = {
    navigateToFolder: (fullPath: string) => {
      navigateToFolder(fullPath)
    },
  }

  function getItemIndex(selectionKey: string): number {
    return selectableItems.value.findIndex((item) => item.selectionKey === selectionKey)
  }

  function onItemClick(selectionKey: string, event: MouseEvent): void {
    const index = getItemIndex(selectionKey)

    if (index === -1) {
      return
    }

    selection.handleItemClick(selectionKey, index, event)
  }

  function onFolderClick(fullPath: string, event: MouseEvent): void {
    const folder = folders.value.find((item) => item.fullPath === fullPath)

    if (folder) {
      onItemClick(folder.selectionKey, event)
    }
  }

  function onFolderDblClick(fullPath: string, event: MouseEvent): void {
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) {
      return
    }

    event.preventDefault()
    navigateToFolder(fullPath)
  }

  function onFileDblClick(file: FileFileItem): void {
    const mainAction = getFileMainAction(file)

    if (mainAction === '') {
      return
    }

    executeFileMainAction(file, mainAction, files.value, modal, fileActionHandlers)
  }

  function onBreadcrumbStorageClick(): void {
    navigateToPath('')
  }

  function onBreadcrumbClick(fullPath: string): void {
    navigateToPath(fullPath.replace(/^\//, ''))
  }

  async function refreshFilesList(): Promise<void> {
    await filesQuery.refetch()
  }

  function onHashChange(): void {
    syncPathFromHash()
  }

  watch(
    () => filesQuery.data.value?.breadcrumbs,
    (nextBreadcrumbs) => {
      if (nextBreadcrumbs) {
        breadcrumbs.value = nextBreadcrumbs
      }
    },
    { immediate: true },
  )

  watch(currentPath, () => {
    selection.clearChecked()
  })

  watch(
    publicHeaderTitle,
    (title) => {
      updatePublicHeader(title)
    },
    { immediate: true },
  )

  onMounted(() => {
    window.addEventListener('hashchange', onHashChange)
  })

  onUnmounted(() => {
    window.removeEventListener('hashchange', onHashChange)
  })

  const searchInput = ref('')
  const isSearchFocused = ref(false)

  return {
    selectedStorage: computed(() => 'personal'),
    currentPath,
    searchPattern: computed(() => ''),
    storageDisplayName,
    isSearch: computed(() => false),
    searchInput,
    isSearchFocused,
    onSearchSubmit: () => undefined,
    onClearSearch: () => undefined,
    focusSearch: () => undefined,
    setSearchInputRef: () => undefined,
    refreshFilesList,
    breadcrumbs: displayBreadcrumbs,
    folders,
    files,
    uploadingFiles: computed(() => []),
    isLoading,
    hasError,
    isEmpty,
    listInfoText,
    folderStatsString,
    showQuotaBar: computed(() => false),
    showQuotaBarTextAsTooltip: computed(() => false),
    quotaState: computed(() => ({ proc: -1, description: '' })),
    allowFavorites: computed(() => false),
    allowUpload: computed(() => false),
    addFiles: () => undefined,
    addUploadPlaceholder: () => undefined,
    setUploadProgress: () => undefined,
    completeUploadPlaceholder: () => undefined,
    clearUploadPlaceholders: () => undefined,
    dragActiveVisible: computed(() => false),
    isSelected: selection.isSelected,
    isChecked: selection.isChecked,
    clearSelection: selection.clearSelection,
    selectByIndex: selection.selectByIndex,
    getSelectedIndex: selection.getSelectedIndex,
    toggleSelectAll: selection.toggleSelectAll,
    setCheckedRange: selection.setCheckedRange,
    toggleCheckedAtIndex: selection.toggleCheckedAtIndex,
    onItemClick,
    onFavoriteClick: async () => undefined,
    onFolderClick,
    onFolderDblClick,
    onFileDblClick,
    fileActionHandlers,
    onBreadcrumbStorageClick,
    onBreadcrumbClick,
    onStorageClick: () => undefined,
    navigateToPath,
    navigateToStorage: () => undefined,
    cancelUpload: () => undefined,
    onDragEnter: () => undefined,
    onDragLeave: () => undefined,
    onDragOver: (event: DragEvent) => event.preventDefault(),
    onDrop: () => undefined,
    isFavorite: () => false,
    firstSelectedFile,
    listCheckedAndSelected,
    getSelectedPickerFiles: () => [] as FileFileItem[],
    pickerMode: false as const,
    readOnly: true as const,
    publicLayout: true as const,
    markDeleted: () => undefined,
    clearDeleted: () => undefined,
    clearAllDeleted: () => undefined,
    isDeleted: () => false,
    ...listSort,
  }
}

export type PublicFilesScreenContext = ReturnType<typeof usePublicFilesScreen>
