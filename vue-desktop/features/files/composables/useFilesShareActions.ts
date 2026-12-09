import { computed } from 'vue'

import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { useSettingsStore } from '@/commons/store'
import { t } from '@/commons/i18n/i18n'
import { ModalDismissedError } from '@/commons/store/modal.types'
import FilesCreatePublicLinkPopup from '@/features/openpgp-files/components/FilesCreatePublicLinkPopup.vue'
import FilesEncryptFilePopup from '@/features/openpgp-files/components/FilesEncryptFilePopup.vue'
import FilesOpenPgpSharePopup from '@/features/openpgp-files/components/FilesOpenPgpSharePopup.vue'

import FilesSharePopup from '../components/FilesSharePopup.vue'
import type { FileFileItem, FileFolderItem } from '../types/fileListItem'
import { getFileExtension } from '../utils/getFileExtension'
import {
  isPublicLinkAllowed,
  isSecureShareAllowed,
  areSelectedShareFilesReady,
  shouldUseOpenPgpSharePopup,
} from '../utils/publicLinkAccess'

import type { FilesListPanelContext } from './filesListPanelContext'

type ShareableItem = FileFileItem | FileFolderItem

interface CreatedPublicLinkResult {
  link: string
  password: string
}

function isZipFolder(currentPath: string): boolean {
  const pathPart = currentPath.split('$ZIP:')[0] ?? ''

  return getFileExtension(pathPart) === 'zip'
}

function applyCreatedLink(
  item: ShareableItem,
  link: string,
  password: string,
): ShareableItem {
  return {
    ...item,
    isPublished: true,
    publicLink: link,
    passwordForSharing: password,
  }
}

export function useFilesShareActions(listPanel: FilesListPanelContext) {
  const modal = useModal()
  const settingsStore = useSettingsStore()

  const isOpenPgpFilesAvailable = computed(
    () => settingsStore.openPgpFilesModuleSettings.isAvailable,
  )

  function invalidateFilesList(): void {
    void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
  }

  async function openModalAndRefresh(
    component: Parameters<typeof modal.openModal>[0],
    props: Record<string, unknown>,
    rootClass: string,
  ): Promise<void> {
    try {
      const { promise } = modal.openModal<void>(component, props, {
        rootClass,
        closeOnBackdropClick: true,
        closeOnEscape: true,
      })

      await promise
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        invalidateFilesList()
        return
      }

      throw error
    }

    invalidateFilesList()
  }

  async function openBasicSharePopup(item: ShareableItem): Promise<void> {
    await openModalAndRefresh(
      FilesSharePopup,
      { item },
      'popup files_popup share_popup',
    )
  }

  async function openOpenPgpSharePopup(item: ShareableItem): Promise<void> {
    await openModalAndRefresh(
      FilesOpenPgpSharePopup,
      { item },
      'popup files_popup share_popup',
    )
  }

  async function openEncryptFilePopup(item: ShareableItem): Promise<void> {
    if (item.kind !== 'file') {
      return
    }

    try {
      const { promise } = modal.openModal<CreatedPublicLinkResult | void>(
        FilesEncryptFilePopup,
        { file: item },
        {
          rootClass: 'popup files_popup share_popup',
          closeOnBackdropClick: true,
          closeOnEscape: true,
        },
      )

      await promise
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        invalidateFilesList()
        return
      }

      throw error
    }

    invalidateFilesList()
  }

  async function openCreatePublicLinkPopup(item: ShareableItem): Promise<void> {
    try {
      const { promise } = modal.openModal<CreatedPublicLinkResult>(
        FilesCreatePublicLinkPopup,
        { item },
        {
          rootClass: 'popup files_popup share_popup',
          closeOnBackdropClick: true,
          closeOnEscape: true,
        },
      )

      const result = await promise

      if (result) {
        await openOpenPgpSharePopup(applyCreatedLink(item, result.link, result.password))
        return
      }
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        invalidateFilesList()
        return
      }

      throw error
    }

    invalidateFilesList()
  }

  async function openShareIconPopup(item: ShareableItem): Promise<void> {
    if (
      isOpenPgpFilesAvailable.value &&
      shouldUseOpenPgpSharePopup(listPanel.selectedStorage.value, item)
    ) {
      await openOpenPgpSharePopup(item)
      return
    }

    await openBasicSharePopup(item)
  }

  async function executeCreatePublicLink(item: ShareableItem): Promise<void> {
    await openBasicSharePopup(item)
  }

  async function executeSecureShare(item: ShareableItem): Promise<void> {
    if (!isOpenPgpFilesAvailable.value) {
      return
    }

    if (item.isPublished) {
      await openOpenPgpSharePopup(item)
      return
    }

    if (item.kind === 'file' && item.initializationVector !== '' && item.paranoidKey === '') {
      await modal.alert({
        message: t('OPENPGPFILESWEBCLIENT/INFO_SHARING_NOT_SUPPORTED'),
        heading: t('OPENPGPFILESWEBCLIENT/HEADING_SEND_ENCRYPTED_FILE'),
      })
      return
    }

    if (item.kind === 'file' && item.initializationVector !== '') {
      await openEncryptFilePopup(item)
      return
    }

    await openCreatePublicLinkPopup(item)
  }

  function getShareAccessContext() {
    const selectedEntries = listPanel.listCheckedAndSelected.value.filter(
      (entry): entry is ShareableItem => entry.kind === 'file' || entry.kind === 'folder',
    )

    return {
      isZipFolder: isZipFolder(listPanel.currentPath.value),
      storageType: listPanel.selectedStorage.value,
      allSelectedFilesReady: areSelectedShareFilesReady(listPanel.listCheckedAndSelected.value),
      selectedEntries,
      breadcrumbs: listPanel.breadcrumbs.value,
    }
  }

  return {
    isOpenPgpFilesAvailable,
    isPublicLinkAllowed: computed(() => isPublicLinkAllowed(getShareAccessContext())),
    isSecureShareAllowed: computed(() => isSecureShareAllowed(getShareAccessContext())),
    openShareIconPopup,
    executeCreatePublicLink,
    executeSecureShare,
  }
}
