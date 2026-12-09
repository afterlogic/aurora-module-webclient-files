import { computed, ref, watch } from 'vue'

import { useModal } from '@/commons/composables/useModal'

import { t } from '@/commons/i18n/i18n'
import { useReportPanel } from '@/commons/composables/useReportPanel'
import { useSettingsStore } from '@/commons/store'

import type { FileFileItem, FileFolderItem, FileListEntry, FilePathBreadcrumb } from '../types/fileListItem'
import type { GetFilesParams } from '../queries/getFiles.query'
import { useGetFilesQuery } from '../queries/getFiles.query'
import {
  mergeAccessInfoIntoBreadcrumbs,
  useGetAccessInfoForPathQuery,
} from '../queries/getAccessInfoForPath.query'
import { useToggleFavoriteMutation } from '../queries/toggleFavorite.mutation'
import { buildFilesBreadcrumbsFromPath } from '../utils/buildFilesBreadcrumbsFromPath'
import { formatFileSize } from '../utils/formatFileSize'
import { normalizeFilesApiPath } from '../utils/filesApiPath'
import { getFileMainAction } from '../utils/fileItemActions'
import { sortFileListItems } from '../utils/sortFileList'
import type { FileStorageType } from '../config/fileStorageTypes'
import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import {
  executeFileMainAction,
  type FileActionHandlers,
} from '../utils/fileViewActions'

import { useFilesFavoriteState, useFilesFolderStats } from './useFilesFolderStats'
import { useFilesListSort } from './useFilesListSort'
import { useFilesEmbeddedRoute, type FilesRouteApi } from './useFilesEmbeddedRoute'
import { useFilesRoute } from './useFilesRoute'
import { useFilesSearch } from './useFilesSearch'
import { useFilesSelection } from './useFilesSelection'
import { useFilesSettings } from './useFilesSettings'
import { useFilesDeletedItems } from './useFilesDeletedItems'
import { useFilesUpload } from './useFilesUpload'

export interface UseFilesListPanelOptions {
  /** Legacy `bInPopup`: file picker embedded in a popup (compose attach, save attachments, etc.). */
  pickerMode?: boolean
  route?: FilesRouteApi
  onPickerSelect?: (files: FileFileItem[]) => void
}

export function useFilesListPanel(options: UseFilesListPanelOptions = {}) {
  const isPickerMode = options.pickerMode ?? false
  const settingsStore = useSettingsStore()
  const modal = useModal()
  const { settings: filesSettings } = useFilesSettings()
  const { showError } = useReportPanel()
  const favoriteMutation = useToggleFavoriteMutation()
  const listSort = useFilesListSort()
  const deletedItems = useFilesDeletedItems()

  const routeApi = options.route ?? useFilesRoute()

  const {
    selectedStorage,
    currentPath,
    searchPattern,
    storageDisplayName,
    navigateTo,
    navigateToFolder,
    navigateToPath,
    navigateToStorage,
  } = routeApi

  const search = useFilesSearch({
    selectedStorage,
    currentPath,
    searchPattern,
    navigateTo,
  })

  const breadcrumbs = ref<FilePathBreadcrumb[]>([])
  const accessInfoBreadcrumbs = ref<FilePathBreadcrumb[]>([])

  const pathDerivedBreadcrumbs = computed(() => {
    if (currentPath.value === '') {
      return []
    }

    return buildFilesBreadcrumbsFromPath(
      selectedStorage.value as FileStorageType,
      currentPath.value,
    )
  })

  const needsAccessInfo = computed(() => {
    if (selectedStorage.value === FILE_STORAGE_TYPE.GoogleDrive && currentPath.value !== '') {
      return false
    }

    if (currentPath.value === '') {
      return false
    }

    return breadcrumbs.value.length === 0
  })

  const accessInfoParams = computed(() => {
    if (!needsAccessInfo.value) {
      return null
    }

    return {
      Type: selectedStorage.value,
      Path: normalizeFilesApiPath(currentPath.value),
    }
  })

  const accessInfoQuery = useGetAccessInfoForPathQuery(accessInfoParams, needsAccessInfo)

  const displayBreadcrumbs = computed(() => {
    if (breadcrumbs.value.length > 0) {
      return breadcrumbs.value
    }

    if (accessInfoBreadcrumbs.value.length > 0) {
      return accessInfoBreadcrumbs.value
    }

    return pathDerivedBreadcrumbs.value
  })

  const queryParams = computed<GetFilesParams | null>(() => ({
    Type: selectedStorage.value,
    Path: normalizeFilesApiPath(currentPath.value),
    Pattern: searchPattern.value,
    PathRequired: currentPath.value !== '' && displayBreadcrumbs.value.length === 0,
  }))

  const filesQuery = useGetFilesQuery(queryParams)

  const rawFolders = computed(() => filesQuery.data.value?.folders ?? [])
  const rawFiles = computed(() => filesQuery.data.value?.files ?? [])

  const existingFileNames = computed(() => {
    const names = new Set<string>()

    for (const folder of rawFolders.value) {
      names.add(folder.name)
    }

    for (const file of rawFiles.value) {
      names.add(file.name)
    }

    return names
  })

  const upload = useFilesUpload({
    storageType: selectedStorage,
    currentPath,
    searchPattern,
    existingFileNames,
    quota: computed(() => filesQuery.data.value?.quota ?? null),
  })

  function createVirtualUploadFolder(
    folderName: string,
    uploadingFilesCount: number,
    uploadedFilesCount: number,
  ): FileFolderItem {
    const path = normalizeFilesApiPath(currentPath.value)
    const fullPath = path === '' ? folderName : `${path}/${folderName}`

    return {
      kind: 'folder',
      selectionKey: `upload-folder-${fullPath}`,
      id: '',
      name: folderName,
      path,
      fullPath,
      storageType: selectedStorage.value as FileStorageType,
      lastModified: 0,
      lastModifiedLabel: '',
      isFavorite: false,
      isPublished: false,
      sharedWithMe: false,
      sharedWithOthers: false,
      sharedWithMeAccessReshare: false,
      sharedWithMeAccessWrite: false,
      ownerName: '',
      shares: [],
      publicLink: '',
      passwordForSharing: '',
      initializationVector: '',
      paranoidKey: '',
      isSecure: false,
      trashOriginalPath: '',
      uploadingFilesCount,
      uploadedFilesCount,
    }
  }

  const folders = computed(() => {
    const sorted = sortFileListItems(
      { folders: rawFolders.value, files: [] },
      listSort.resolvedSortBy.value,
      listSort.resolvedSortOrder.value,
    ).folders
    const uploadStates = upload.folderUploadStates.value
    const existingNames = new Set(sorted.map((folder) => folder.name))
    const virtualFolders: FileFolderItem[] = []

    for (const [folderName, state] of Object.entries(uploadStates)) {
      if (!existingNames.has(folderName)) {
        virtualFolders.push(
          createVirtualUploadFolder(folderName, state.uploadingCount, state.uploadedCount),
        )
      }
    }

    const mergedFolders = sorted.map((folder) => {
      const state = uploadStates[folder.name]

      if (!state) {
        return folder
      }

      return {
        ...folder,
        uploadingFilesCount: state.uploadingCount,
        uploadedFilesCount: state.uploadedCount,
      }
    })

    return sortFileListItems(
      { folders: [...virtualFolders, ...mergedFolders], files: [] },
      listSort.resolvedSortBy.value,
      listSort.resolvedSortOrder.value,
    ).folders
  })

  const files = computed(() =>
    sortFileListItems(
      { folders: [], files: rawFiles.value },
      listSort.resolvedSortBy.value,
      listSort.resolvedSortOrder.value,
    ).files,
  )

  const selectableItems = computed(() => [
    ...folders.value,
    ...files.value,
    ...upload.uploadingFiles.value,
  ])

  const selection = useFilesSelection(selectableItems)
  const favorites = useFilesFavoriteState(files)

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
      files.value.length === 0 &&
      upload.uploadingFiles.value.length === 0,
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

  const showQuotaBar = computed(() => settingsStore.getBool('CoreWebclient.ShowQuotaBar', false))

  const showQuotaBarTextAsTooltip = computed(() =>
    settingsStore.getBool('CoreWebclient.ShowQuotaBarTextAsTooltip', false),
  )

  const quotaState = computed(() => {
    const quota = filesQuery.data.value?.quota

    if (!showQuotaBar.value || !quota) {
      return {
        proc: -1,
        description: '',
      }
    }

    const proc =
      quota.limit > 0 ? Math.min(100, Math.round((quota.used / quota.limit) * 100)) : -1

    return {
      proc,
      description:
        proc >= 0
          ? t('COREWEBCLIENT/INFO_QUOTA', {
              PROC: String(proc),
              QUOTA: formatFileSize(quota.limit),
            })
          : '',
    }
  })

  const quotaWarningPerc = computed(() =>
    settingsStore.getNumber('CoreWebclient.QuotaWarningPerc', 0),
  )

  watch(
    () => quotaState.value,
    (state) => {
      const warningPerc = quotaWarningPerc.value

      if (warningPerc > 0 && state.proc !== -1 && warningPerc > 100 - state.proc) {
        showError(t('COREWEBCLIENT/WARNING_QUOTA_ALMOST_REACHED'), true)
      }
    },
  )

  const listInfoText = computed(() => {
    if (isLoading.value && folders.value.length === 0 && files.value.length === 0) {
      return t('COREWEBCLIENT/INFO_LOADING')
    }

    if (hasError.value) {
      return t('FILESWEBCLIENT/ERROR_FILES_NOT_RECEIVED')
    }

    if (isEmpty.value) {
      if (searchPattern.value !== '') {
        return t('FILESWEBCLIENT/INFO_NOTHING_FOUND')
      }

      if (upload.allowUpload.value) {
        return t('FILESWEBCLIENT/INFO_DRAGNDROP_FILES_OR_CREATE_FOLDER')
      }

      return t('FILESWEBCLIENT/INFO_FOLDER_IS_EMPTY')
    }

    return ''
  })

  watch(
    () => filesQuery.data.value?.breadcrumbs,
    (nextBreadcrumbs) => {
      if (nextBreadcrumbs) {
        breadcrumbs.value = nextBreadcrumbs
      }
    },
    { immediate: true },
  )

  watch(
    [pathDerivedBreadcrumbs, () => accessInfoQuery.data.value],
    ([nextPathBreadcrumbs, accessInfo]) => {
      if (breadcrumbs.value.length > 0) {
        accessInfoBreadcrumbs.value = []
        return
      }

      if (!accessInfo || Object.keys(accessInfo).length === 0) {
        accessInfoBreadcrumbs.value = nextPathBreadcrumbs
        return
      }

      accessInfoBreadcrumbs.value = mergeAccessInfoIntoBreadcrumbs(
        nextPathBreadcrumbs,
        accessInfo,
      )
    },
    { immediate: true },
  )

  watch(selectedStorage, () => {
    breadcrumbs.value = []
    accessInfoBreadcrumbs.value = []
    selection.clearChecked()
    deletedItems.clearAllDeleted()
  })

  watch(currentPath, () => {
    accessInfoBreadcrumbs.value = []
    deletedItems.clearAllDeleted()
  })

  watch(
    () => filesQuery.dataUpdatedAt.value,
    () => {
      deletedItems.clearAllDeleted()
    },
  )

  watch(searchPattern, () => {
    selection.clearChecked()
  })

  function getItemIndex(selectionKey: string): number {
    return selectableItems.value.findIndex((item) => item.selectionKey === selectionKey)
  }

  function onItemClick(selectionKey: string, event: MouseEvent): void {
    const index = getItemIndex(selectionKey)

    if (index === -1) {
      return
    }

    selection.handleItemClick(selectionKey, index, event)

    if (isPickerMode && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      const item = selectableItems.value[index]

      if (item?.kind === 'file') {
        selection.checkedKeys.value = new Set([selectionKey])
      } else if (item?.kind === 'folder') {
        selection.checkedKeys.value = new Set()
      }
    }
  }

  async function onFavoriteClick(file: FileFileItem): Promise<void> {
    if (!filesSettings.value.allowFavorites) {
      return
    }

    const currentState = favorites.isFavorite(file)
    const nextState = !currentState

    favorites.setFavorite(file, nextState)

    try {
      const result = await favoriteMutation.mutateAsync({
        isFavorite: currentState,
        item: {
          storageType: file.storageType,
          path: file.path,
          name: file.name,
        },
      })

      const success = result === true || result === 1

      if (!success) {
        favorites.setFavorite(file, currentState)
        showError(t('FILESWEBCLIENT/ERROR_FAVORITE_NOT_SET'))
        return
      }

      favorites.refreshFilesList()
    } catch {
      favorites.setFavorite(file, currentState)
      showError(t('FILESWEBCLIENT/ERROR_FAVORITE_NOT_SET'))
    }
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

  const fileActionHandlers: FileActionHandlers = {
    navigateToFolder: (fullPath: string) => {
      navigateToFolder(fullPath.replace(/^\//, ''))
    },
  }

  function onFileDblClick(file: FileFileItem): void {
    if (isPickerMode) {
      options.onPickerSelect?.([file])
      return
    }

    const mainAction = getFileMainAction(file)

    if (mainAction === '') {
      return
    }

    executeFileMainAction(file, mainAction, files.value, modal, fileActionHandlers)
  }

  function getSelectedPickerFiles(): FileFileItem[] {
    return listCheckedAndSelected.value.filter(
      (item): item is FileFileItem => item.kind === 'file',
    )
  }

  function onBreadcrumbStorageClick(): void {
    navigateToPath('')
  }

  function onBreadcrumbClick(fullPath: string): void {
    navigateToPath(fullPath.replace(/^\//, ''))
  }

  function onStorageClick(storageType: string): void {
    navigateToStorage(storageType)
  }

  async function refreshFilesList(): Promise<void> {
    await filesQuery.refetch()
  }

  return {
    selectedStorage,
    currentPath,
    searchPattern,
    storageDisplayName,
    isSearch: search.isSearch,
    searchInput: search.searchInput,
    isSearchFocused: search.isSearchFocused,
    onSearchSubmit: search.onSearchSubmit,
    onClearSearch: search.onClearSearch,
    focusSearch: search.focusSearch,
    setSearchInputRef: search.setSearchInputRef,
    refreshFilesList,
    breadcrumbs: displayBreadcrumbs,
    folders,
    files,
    uploadingFiles: upload.uploadingFiles,
    isLoading,
    hasError,
    isEmpty,
    listInfoText,
    folderStatsString,
    showQuotaBar,
    showQuotaBarTextAsTooltip,
    quotaState,
    allowFavorites: computed(() => filesSettings.value.allowFavorites),
    allowUpload: upload.allowUpload,
    addFiles: upload.addFiles,
    addUploadPlaceholder: upload.addUploadPlaceholder,
    setUploadProgress: upload.setUploadProgress,
    completeUploadPlaceholder: upload.completeUploadPlaceholder,
    clearUploadPlaceholders: upload.clearUploadPlaceholders,
    dragActiveVisible: upload.dragActiveVisible,
    isSelected: selection.isSelected,
    isChecked: selection.isChecked,
    clearSelection: selection.clearSelection,
    selectByIndex: selection.selectByIndex,
    getSelectedIndex: selection.getSelectedIndex,
    toggleSelectAll: selection.toggleSelectAll,
    setCheckedRange: selection.setCheckedRange,
    toggleCheckedAtIndex: selection.toggleCheckedAtIndex,
    onItemClick,
    onFavoriteClick,
    onFolderClick,
    onFolderDblClick,
    onFileDblClick,
    fileActionHandlers,
    onBreadcrumbStorageClick,
    onBreadcrumbClick,
    onStorageClick,
    navigateToPath,
    navigateToStorage,
    cancelUpload: upload.cancelUpload,
    onDragEnter: upload.onDragEnter,
    onDragLeave: upload.onDragLeave,
    onDragOver: upload.onDragOver,
    onDrop: upload.onDrop,
    isFavorite: favorites.isFavorite,
    firstSelectedFile,
    listCheckedAndSelected,
    getSelectedPickerFiles,
    filesListQuota: computed(() => filesQuery.data.value?.quota ?? null),
    ...listSort,
    pickerMode: isPickerMode,
    readOnly: false as const,
    publicLayout: false as const,
    markDeleted: deletedItems.markDeleted,
    clearDeleted: deletedItems.clearDeleted,
    clearAllDeleted: deletedItems.clearAllDeleted,
    isDeleted: deletedItems.isDeleted,
  }
}
