import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { t } from '@/commons/i18n/i18n'
import { ModalDismissedError } from '@/commons/store/modal.types'
import { sendStorageFilesToComposeMessage } from '@/features/mail-compose/utils/composePublicApi'
import type { StorageFileForCompose } from '@/features/mail-compose/types/storageFileForCompose'

import FilesRenamePopup from '../components/FilesRenamePopup.vue'
import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useDeleteItemsMutation } from '../queries/deleteItems.mutation'
import { useRenameItemMutation } from '../queries/renameItem.mutation'
import { useRestoreItemsMutation } from '../queries/restoreItems.mutation'
import type { FileFileItem, FileFolderItem, FileListEntry } from '../types/fileListItem'
import { downloadFileListItem } from '../utils/fileDownload'
import { normalizeFilesApiPath } from '../utils/filesApiPath'
import { getFileExtension } from '../utils/getFileExtension'
import { getFileNameWithoutExtension } from '../utils/getFileNameWithoutExtension'
import { validateFileOrFolderName } from '../utils/validateFileOrFolderName'
import { findSharedParentFolder } from '../utils/publicLinkAccess'
import { FILES_DELETE_ANIMATION_MS } from '../utils/filesListCache'

import type { FilesListPanelContext } from './filesListPanelContext'
import { useFilesSettings } from './useFilesSettings'

const TRASH_SUPPORTED_STORAGES = new Set<string>([
  FILE_STORAGE_TYPE.Personal,
  FILE_STORAGE_TYPE.Shared,
  FILE_STORAGE_TYPE.Corporate,
  FILE_STORAGE_TYPE.Encrypted,
])

function isZipFolder(currentPath: string): boolean {
  const pathPart = currentPath.split('$ZIP:')[0] ?? ''

  return getFileExtension(pathPart) === 'zip'
}

function isSelectableEntry(item: FileListEntry): item is FileFileItem | FileFolderItem {
  return item.kind === 'file' || item.kind === 'folder'
}

function getItemName(item: FileFileItem | FileFolderItem): string {
  return item.id !== '' ? item.id : item.name
}

export function useFilesToolbarActions(listPanel: FilesListPanelContext) {
  const router = useRouter()
  const modal = useModal()
  const { settings: filesSettings } = useFilesSettings()
  const renameMutation = useRenameItemMutation()
  const deleteMutation = useDeleteItemsMutation()
  const restoreMutation = useRestoreItemsMutation()

  const selectedEntries = computed(() =>
    listPanel.listCheckedAndSelected.value.filter(isSelectableEntry),
  )

  const selectedFiles = computed(() =>
    selectedEntries.value.filter((item): item is FileFileItem => item.kind === 'file'),
  )

  const selectedOwnItems = computed(() =>
    selectedEntries.value.filter((item) => !item.sharedWithMe),
  )

  const allSelectedFilesReady = computed(() =>
    listPanel.listCheckedAndSelected.value.every((item) => item.kind !== 'upload'),
  )

  const isZipFolderActive = computed(() => isZipFolder(listPanel.currentPath.value))

  const isDownloadAllowed = computed(() => {
    const files = selectedFiles.value

    return (
      files.length === 1 &&
      files[0]?.actions.download !== '' &&
      allSelectedFilesReady.value
    )
  })

  const isSendAllowed = computed(
    () =>
      !isZipFolderActive.value &&
      selectedFiles.value.length > 0 &&
      allSelectedFilesReady.value,
  )

  const isRenameAllowed = computed(
    () =>
      !isZipFolderActive.value &&
      selectedEntries.value.length === 1 &&
      allSelectedFilesReady.value,
  )

  const sharedParentFolder = computed(() =>
    findSharedParentFolder(listPanel.breadcrumbs.value),
  )

  const itemsToDeleteCount = computed(() => {
    if (sharedParentFolder.value?.sharedWithMeAccessWrite) {
      return selectedEntries.value.length
    }

    return selectedOwnItems.value.length
  })

  const isDeleteAllowed = computed(
    () =>
      !isZipFolderActive.value &&
      itemsToDeleteCount.value > 0 &&
      allSelectedFilesReady.value,
  )

  const isTrashStorage = computed(
    () => listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Trash,
  )

  const itemsToRestoreCount = computed(() => selectedEntries.value.length)

  const isRestoreAllowed = computed(
    () =>
      isTrashStorage.value &&
      itemsToRestoreCount.value > 0 &&
      allSelectedFilesReady.value,
  )

  function invalidateFilesList(): void {
    void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
  }

  function executeDownload(): void {
    if (!isDownloadAllowed.value) {
      return
    }

    const file = selectedFiles.value[0]

    if (!file || file.actions.download === '') {
      return
    }

    void downloadFileListItem(file, modal, file.extension === 'eml')
  }

  async function executeSend(): Promise<void> {
    if (!isSendAllowed.value) {
      return
    }

    const files: StorageFileForCompose[] = selectedFiles.value.map((file) => ({
      Storage: file.storageType,
      Path: file.path,
      Name: getItemName(file),
      IsEncrypted: file.isEncrypted,
    }))

    await sendStorageFilesToComposeMessage(router, files)
  }

  function buildRenameValidationError(
    item: FileFileItem | FileFolderItem,
    namePart: string,
    extension: string,
  ): string {
    const newName = extension === '' ? namePart : `${namePart}.${extension}`

    if (!validateFileOrFolderName(newName)) {
      return item.kind === 'folder'
        ? t('FILESWEBCLIENT/ERROR_INVALID_FOLDER_NAME')
        : t('FILESWEBCLIENT/ERROR_INVALID_FILE_NAME')
    }

    return ''
  }

  async function executeRename(): Promise<void> {
    if (!isRenameAllowed.value) {
      return
    }

    const item = selectedEntries.value[0]

    if (!item) {
      return
    }

    const separateExtension =
      filesSettings.value.editFileNameWithoutExtension && item.kind === 'file'
    const extension = separateExtension ? getFileExtension(item.name) : ''
    const initialName = separateExtension
      ? getFileNameWithoutExtension(item.name)
      : item.name

    try {
      const { promise } = modal.openModal<string>(
        FilesRenamePopup,
        {
          initialName,
          validateName: (namePart: string) => buildRenameValidationError(item, namePart, extension),
        },
        {
          rootClass: 'popup files_popup rename_popup',
          closeOnBackdropClick: true,
          closeOnEscape: true,
        },
      )

      const namePart = await promise

      if (typeof namePart !== 'string' || namePart === '') {
        return
      }

      const newName = extension === '' ? namePart : `${namePart}.${extension}`

      if (newName === item.name) {
        return
      }

      await renameMutation.mutateAsync({
        Type: item.storageType,
        Path: item.path,
        Name: getItemName(item),
        NewName: newName,
        IsLink: item.kind === 'file' ? item.isLink : false,
        IsFolder: item.kind === 'folder',
      })

      invalidateFilesList()
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        return
      }

      // API errors are shown by postFilesMethod.
    }
  }

  async function confirmAction(
    message: string,
    okText: string,
  ): Promise<boolean> {
    try {
      await modal.confirm({
        message,
        okText,
      })

      return true
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        return false
      }

      throw error
    }
  }

  async function confirmDelete(message: string): Promise<boolean> {
    return confirmAction(message, t('COREWEBCLIENT/ACTION_DELETE'))
  }

  function buildDeleteConfirmMessage(itemsToDelete: Array<FileFileItem | FileFolderItem>): string {
    const allItems = selectedEntries.value
    const hasFolder = itemsToDelete.some((item) => item.kind === 'folder')
    const hasFile = itemsToDelete.some((item) => item.kind === 'file')
    const count = itemsToDelete.length

    if (allItems.length !== itemsToDelete.length) {
      return t('FILESWEBCLIENT/CONFIRM_NOT_ALL_ITEMS_OWN')
    }

    if (hasFolder && hasFile) {
      return t('FILESWEBCLIENT/CONFIRM_DELETE_ITEMS_PLURAL', { COUNT: String(count) }, undefined, count)
    }

    if (hasFolder) {
      return t('FILESWEBCLIENT/CONFIRM_DELETE_FOLDERS_PLURAL', { COUNT: String(count) }, undefined, count)
    }

    return t('FILESWEBCLIENT/CONFIRM_DELETE_FILES_PLURAL', { COUNT: String(count) }, undefined, count)
  }

  async function deleteItems(itemsToDelete: Array<FileFileItem | FileFolderItem>): Promise<void> {
    if (itemsToDelete.length === 0) {
      return
    }

    const deletedKeys = itemsToDelete.map((item) => item.selectionKey)

    const apiItems = itemsToDelete
      .map((item) => {
        const name = getItemName(item)

        if (name === '') {
          return null
        }

        return {
          Path: item.path,
          Name: name,
          IsFolder: item.kind === 'folder',
        }
      })
      .filter((item): item is NonNullable<typeof item> => item != null)

    if (apiItems.length === 0) {
      return
    }

    listPanel.markDeleted(deletedKeys)
    const clearAnimationTimer = setTimeout(() => {
      listPanel.clearDeleted(deletedKeys)
    }, FILES_DELETE_ANIMATION_MS)

    try {
      await deleteMutation.mutateAsync({
        Type: listPanel.selectedStorage.value,
        Path: normalizeFilesApiPath(listPanel.currentPath.value),
        Items: apiItems,
      })

      listPanel.clearSelection()
    } catch {
      clearTimeout(clearAnimationTimer)
      listPanel.clearDeleted(deletedKeys)
    }
  }

  async function executeDelete(): Promise<void> {
    if (!isDeleteAllowed.value) {
      return
    }

    const allowDeleteSharedItems =
      sharedParentFolder.value?.sharedWithMeAccessWrite === true
    const itemsToDelete = allowDeleteSharedItems
      ? selectedEntries.value
      : selectedOwnItems.value

    if (itemsToDelete.length === 0) {
      return
    }

    const allowTrash =
      filesSettings.value.allowTrash &&
      TRASH_SUPPORTED_STORAGES.has(listPanel.selectedStorage.value)

    if (allowTrash) {
      const hasSharedWithOthers = itemsToDelete.some((item) => item.sharedWithOthers)

      if (hasSharedWithOthers) {
        const confirmed = await confirmDelete(t('FILESWEBCLIENT/CONFIRM_SOME_ITEMS_SHARED_WITH_OTHERS'))

        if (confirmed) {
          await deleteItems(itemsToDelete)
        }

        return
      }

      await deleteItems(itemsToDelete)
      return
    }

    const confirmed = await confirmDelete(buildDeleteConfirmMessage(itemsToDelete))

    if (confirmed) {
      await deleteItems(itemsToDelete)
    }
  }

  function buildRestoreConfirmMessage(itemsToRestore: Array<FileFileItem | FileFolderItem>): string {
    const count = itemsToRestore.length
    let message = t('FILESWEBCLIENT/CONFIRM_RESTORE_ITEMS_PLURAL', { COUNT: String(count) }, undefined, count)

    const originalPaths = itemsToRestore
      .map((item) => item.trashOriginalPath)
      .filter((path) => path !== '')

    if (originalPaths.length === 0) {
      return message
    }

    const uniquePaths = [...new Set(originalPaths)].slice(0, 3)
    const pathsHtml = uniquePaths
      .map((path) => `${t('FILESWEBCLIENT/LABEL_PERSONAL_STORAGE')}${path}`)
      .join('<br>')

    message += `<br><br>${pathsHtml}`

    if (originalPaths.length > 3) {
      message += '<br>...'
    }

    return message
  }

  async function executeRestore(): Promise<void> {
    if (!isRestoreAllowed.value) {
      return
    }

    const itemsToRestore = selectedEntries.value

    if (itemsToRestore.length === 0) {
      return
    }

    const confirmed = await confirmAction(
      buildRestoreConfirmMessage(itemsToRestore),
      t('FILESWEBCLIENT/ACTION_RESTORE'),
    )

    if (!confirmed) {
      return
    }

    const restoreIds = itemsToRestore
      .map((item) => getItemName(item))
      .filter((name) => name !== '')

    if (restoreIds.length === 0) {
      return
    }

    const deletedKeys = itemsToRestore.map((item) => item.selectionKey)
    listPanel.markDeleted(deletedKeys)
    const clearAnimationTimer = setTimeout(() => {
      listPanel.clearDeleted(deletedKeys)
    }, FILES_DELETE_ANIMATION_MS)

    try {
      await restoreMutation.mutateAsync({ Items: restoreIds })
      listPanel.clearSelection()
    } catch {
      clearTimeout(clearAnimationTimer)
      listPanel.clearDeleted(deletedKeys)
    }
  }

  return {
    isDownloadAllowed,
    isSendAllowed,
    isRenameAllowed,
    isDeleteAllowed,
    isRestoreAllowed,
    itemsToDeleteCount,
    itemsToRestoreCount,
    executeDownload,
    executeSend,
    executeRename,
    executeDelete,
    executeRestore,
  }
}
