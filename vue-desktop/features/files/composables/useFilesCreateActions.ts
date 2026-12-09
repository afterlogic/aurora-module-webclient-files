import { computed, ref } from 'vue'

import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { t } from '@/commons/i18n/i18n'
import { ModalDismissedError } from '@/commons/store/modal.types'

import FilesCreateFolderPopup from '../components/FilesCreateFolderPopup.vue'
import FilesCreateShortcutPopup from '../components/FilesCreateShortcutPopup.vue'
import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useCreateFolderMutation } from '../queries/createFolder.mutation'
import { useCreateLinkMutation } from '../queries/createLink.mutation'
import { findSharedParentFolder } from '../utils/publicLinkAccess'
import { normalizeFilesApiPath } from '../utils/filesApiPath'
import { validateFileOrFolderName } from '../utils/validateFileOrFolderName'
import { isZipFolder } from '../utils/zipFolderSupport'

import { injectFilesListPanel } from './filesListPanelContext'
import { useFilesSettings } from './useFilesSettings'
import { useFilesStorages } from './useFilesStorages'
import { isExternalFileStorage } from '../utils/isExternalFileStorage'
import { useOfficeDocumentCreateActions } from '@/features/office-document-editor/composables/useOfficeDocumentCreateActions'

export function useFilesCreateActions() {
  const listPanel = injectFilesListPanel()
  const { settings: filesSettings } = useFilesSettings()
  const { storages } = useFilesStorages()
  const modal = useModal()
  const createFolderMutation = useCreateFolderMutation()
  const createLinkMutation = useCreateLinkMutation()
  const officeDocumentCreateActions = useOfficeDocumentCreateActions()

  const fileInputRef = ref<HTMLInputElement | null>(null)

  const isExternalStorage = computed(() =>
    isExternalFileStorage(listPanel.selectedStorage.value, storages.value),
  )

  const isCreateAllowed = computed(() => {
    if (
      listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Trash ||
      isZipFolder(listPanel.currentPath.value)
    ) {
      return false
    }

    const sharedParentFolder = findSharedParentFolder(listPanel.breadcrumbs.value)

    if (sharedParentFolder) {
      return sharedParentFolder.sharedWithMeAccessWrite
    }

    return listPanel.selectedStorage.value !== FILE_STORAGE_TYPE.Shared
  })

  const isCreateShortcutAllowed = computed(
    () =>
      isCreateAllowed.value &&
      !isExternalStorage.value &&
      listPanel.selectedStorage.value !== FILE_STORAGE_TYPE.Encrypted,
  )

  const isUploadAllowed = computed(
    () => isCreateAllowed.value && listPanel.searchPattern.value === '',
  )

  function invalidateFilesList(): void {
    void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
  }

  function triggerUpload(): void {
    if (!isUploadAllowed.value) {
      return
    }

    fileInputRef.value?.click()
  }

  function onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement

    if (input.files?.length) {
      listPanel.addFiles(input.files)
    }

    input.value = ''
  }

  function validateFolderName(name: string): string {
    const trimmed = name.trim()

    if (!validateFileOrFolderName(trimmed)) {
      return t('FILESWEBCLIENT/ERROR_INVALID_FOLDER_NAME')
    }

    return ''
  }

  async function executeCreateFolder(): Promise<void> {
    if (!isCreateAllowed.value) {
      return
    }

    try {
      const { promise } = modal.openModal<string>(
        FilesCreateFolderPopup,
        {
          validateName: validateFolderName,
        },
        {
          rootClass: 'popup files_popup create_folder_popup',
          closeOnBackdropClick: true,
          closeOnEscape: true,
        },
      )

      const folderName = await promise

      if (typeof folderName !== 'string' || folderName === '') {
        return
      }

      await createFolderMutation.mutateAsync({
        Type: listPanel.selectedStorage.value,
        Path: normalizeFilesApiPath(listPanel.currentPath.value),
        FolderName: folderName,
      })

      invalidateFilesList()
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        return
      }

      // API errors are shown by postFilesMethod.
    }
  }

  async function executeCreateShortcut(): Promise<void> {
    if (!isCreateShortcutAllowed.value) {
      return
    }

    try {
      const { promise } = modal.openModal<{ linkUrl: string; name: string }>(
        FilesCreateShortcutPopup,
        {},
        {
          rootClass: 'popup files_popup create_link_popup',
          closeOnBackdropClick: true,
          closeOnEscape: true,
        },
      )

      const result = await promise

      if (!result?.linkUrl || !result.name) {
        return
      }

      await createLinkMutation.mutateAsync({
        Type: listPanel.selectedStorage.value,
        Path: normalizeFilesApiPath(listPanel.currentPath.value),
        Link: result.linkUrl,
        Name: result.name,
      })

      invalidateFilesList()
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        return
      }

      // API errors are shown by postFilesMethod.
    }
  }

  function onMenuSelect(itemId: string): void {
    switch (itemId) {
      case 'upload':
        triggerUpload()
        break
      case 'folder':
        void executeCreateFolder()
        break
      case 'shortcut':
        void executeCreateShortcut()
        break
      default:
        officeDocumentCreateActions.onMenuSelect(itemId)
        break
    }
  }

  const menuItems = computed(() => {
    const items = [
      {
        id: 'upload',
        label: t('FILESWEBCLIENT/ACTION_UPLOAD_FILES'),
        disabled: !isUploadAllowed.value,
        testId: 'files-upload',
      },
      {
        id: 'folder',
        label: t('FILESWEBCLIENT/ACTION_NEW_FOLDER'),
        disabled: !isCreateAllowed.value,
        testId: 'files-create-folder',
      },
    ]

    if (!filesSettings.value.disableShortcuts) {
      items.push({
        id: 'shortcut',
        label: t('FILESWEBCLIENT/ACTION_CREATE_SHORTCUT'),
        disabled: !isCreateShortcutAllowed.value,
        testId: 'files-create-shortcut',
      })
    }

    items.push(...officeDocumentCreateActions.menuItems.value)

    return items
  })

  return {
    fileInputRef,
    isCreateAllowed,
    menuItems,
    onMenuSelect,
    onFileInputChange,
  }
}
