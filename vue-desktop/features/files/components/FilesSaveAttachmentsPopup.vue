<script setup lang="ts">
import { computed, provide, ref } from 'vue'

import { useModal } from '@/commons/composables/useModal'
import { useModalInstance } from '@/commons/composables/useModalInstance'
import { useReportPanel } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { useAppHeaderStore } from '@/commons/store/appHeader.store'
import { ModalDismissedError } from '@/commons/store/modal.types'
import type { FilesMailAttachment } from '@/commons/types/filesMailIntegration'
import { shouldOfferParanoidUpload } from '@/features/paranoid-encryption/utils/paranoidSettings'

import FilesCreateFolderPopup from './FilesCreateFolderPopup.vue'
import FilesPickerPanels from './FilesPickerPanels.vue'
import { filesListPanelKey } from '../composables/filesListPanelContext'
import { filesRouteKey } from '../composables/filesRouteContext'
import { useFilesEmbeddedRoute } from '../composables/useFilesEmbeddedRoute'
import { useFilesListPanel } from '../composables/useFilesListPanel'
import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useCreateFolderMutation } from '../queries/createFolder.mutation'
import { useSaveAttachmentsToFilesMutation } from '../queries/saveAttachmentsToFiles.mutation'
import { downloadAttachmentBlob } from '../utils/downloadAttachmentBlob'
import { findSharedParentFolder } from '../utils/publicLinkAccess'
import { normalizeFilesApiPath } from '../utils/filesApiPath'
import {
  resolveParanoidUploadBatchDecision,
  uploadEncryptedFile,
  type ParanoidUploadEntry,
} from '../utils/paranoidUpload'
import { validateFileOrFolderName } from '../utils/validateFileOrFolderName'
import { isZipFolder } from '../utils/zipFolderSupport'

const props = defineProps<{
  accountId: number
  attachments: FilesMailAttachment[]
}>()

const { resolve, reject } = useModalInstance()
const modal = useModal()
const { showLoading, hideLoading, showReport, showError } = useReportPanel()
const headerStore = useAppHeaderStore()
const createFolderMutation = useCreateFolderMutation()
const saveMutation = useSaveAttachmentsToFilesMutation()

const embeddedRoute = useFilesEmbeddedRoute()
const isSaving = ref(false)

const listPanel = useFilesListPanel({
  pickerMode: true,
  route: embeddedRoute,
})

provide(filesRouteKey, embeddedRoute)
provide(filesListPanelKey, listPanel)

const SAVE_POPUP_CLOSE_DELAY_MS = 1000
const ENCRYPT_UPLOAD_CONCURRENCY = 2

const savableAttachments = computed(() =>
  props.attachments.filter((attachment) => attachment.hash !== ''),
)

const isSaveFolderAllowed = computed(() => {
  if (isSaving.value) {
    return false
  }

  const storage = listPanel.selectedStorage.value
  const path = listPanel.currentPath.value

  if (
    storage === FILE_STORAGE_TYPE.Trash ||
    storage === FILE_STORAGE_TYPE.Favorites ||
    isZipFolder(path)
  ) {
    return false
  }

  if (storage === FILE_STORAGE_TYPE.Shared && path === '') {
    return false
  }

  const sharedParentFolder = findSharedParentFolder(listPanel.breadcrumbs.value)

  if (sharedParentFolder && !sharedParentFolder.sharedWithMeAccessWrite) {
    return false
  }

  return savableAttachments.value.length > 0
})

const isCreateFolderAllowed = computed(() => {
  if (isSaving.value) {
    return false
  }

  const storage = listPanel.selectedStorage.value

  if (
    storage === FILE_STORAGE_TYPE.Trash ||
    storage === FILE_STORAGE_TYPE.Favorites ||
    storage === FILE_STORAGE_TYPE.Shared ||
    isZipFolder(listPanel.currentPath.value)
  ) {
    return false
  }

  const sharedParentFolder = findSharedParentFolder(listPanel.breadcrumbs.value)

  if (sharedParentFolder) {
    return sharedParentFolder.sharedWithMeAccessWrite
  }

  return true
})

function validateFolderName(name: string): string {
  const trimmed = name.trim()

  if (!validateFileOrFolderName(trimmed)) {
    return t('FILESWEBCLIENT/ERROR_INVALID_FOLDER_NAME')
  }

  return ''
}

async function executeCreateFolder(): Promise<void> {
  if (!isCreateFolderAllowed.value) {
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

    await listPanel.refreshFilesList()
  } catch (error) {
    if (error instanceof ModalDismissedError) {
      return
    }

    throw error
  }
}

function startPseudoProgress(attachments: FilesMailAttachment[], progressPercent: number): void {
  for (const attachment of attachments) {
    listPanel.addUploadPlaceholder({
      uploadUid: attachment.hash,
      name: attachment.fileName,
      size: attachment.size,
      progressPercent,
    })
  }
}

function finishPseudoProgress(attachments: FilesMailAttachment[], success: boolean): void {
  for (const attachment of attachments) {
    listPanel.completeUploadPlaceholder(attachment.hash, success)
  }
}

function showSavedReport(count: number): void {
  showReport(
    t(
      'MAILSAVEATTACHMENTSTOFILESPLUGIN/REPORT_FILES_SAVED_SUCCESSFULLY_PLURAL',
      undefined,
      'File saved successfully|Files saved successfully',
      count,
    ),
  )
}

async function closeAfterSuccess(count: number): Promise<void> {
  showSavedReport(count)
  // Legacy SelectFilesPopup.onFileUploadComplete → Files header `recivedAnim`
  headerStore.triggerReceivedAnim('files')

  // Do not await refresh — picker GetFiles can hang/stall and would block popup close.
  // Legacy closes without refreshing the embedded list first.
  void listPanel.refreshFilesList()

  // Legacy closes after 1s so list progress / report remain visible briefly.
  await new Promise<void>((resolveDelay) => {
    window.setTimeout(resolveDelay, SAVE_POPUP_CLOSE_DELAY_MS)
  })

  resolve()
}

/**
 * Legacy `saveToFolder`: fake 20% upload rows + MailSaveAttachmentsToFilesPlugin::Save.
 */
async function saveToFolderPlain(attachments: FilesMailAttachment[]): Promise<void> {
  startPseudoProgress(attachments, 20)

  showLoading()
  isSaving.value = true

  try {
    const success = await saveMutation.mutateAsync({
      AccountID: props.accountId,
      Attachments: attachments.map((attachment) => attachment.hash),
      Storage: listPanel.selectedStorage.value,
      Path: normalizeFilesApiPath(listPanel.currentPath.value),
    })

    if (!success) {
      finishPseudoProgress(attachments, false)
      return
    }

    finishPseudoProgress(attachments, true)
    await closeAfterSuccess(attachments.length)
  } catch {
    finishPseudoProgress(attachments, false)
  } finally {
    isSaving.value = false
    hideLoading()
  }
}

async function mapPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items]
  const runners = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length > 0) {
      const item = queue.shift()

      if (!item) {
        return
      }

      await worker(item)
    }
  })

  await Promise.all(runners)
}

/**
 * Legacy `encryptAndSaveToFolder` + `encryptBlob`:
 * download attachment → encrypt upload (EncryptWithoutConfirm) with list progress.
 */
async function encryptAndSaveToFolder(attachments: FilesMailAttachment[]): Promise<void> {
  startPseudoProgress(attachments, 10)

  showLoading()
  isSaving.value = true

  const storage = listPanel.selectedStorage.value
  const path = normalizeFilesApiPath(listPanel.currentPath.value)
  let failed = false

  try {
    await mapPool(attachments, ENCRYPT_UPLOAD_CONCURRENCY, async (attachment) => {
      try {
        const blob = await downloadAttachmentBlob(attachment.downloadUrl)
        listPanel.setUploadProgress(attachment.hash, 20)

        const file = new File([blob], attachment.fileName, {
          type: attachment.mimeType || blob.type || 'application/octet-stream',
        })

        await uploadEncryptedFile({
          file,
          fileName: attachment.fileName,
          storageType: storage,
          path,
          onProgress: (uploadedBytes, totalBytes) => {
            const ratio = totalBytes > 0 ? uploadedBytes / totalBytes : 0
            const percent = Math.max(20, Math.min(99, Math.round(ratio * 100)))
            listPanel.setUploadProgress(attachment.hash, percent)
          },
        })

        listPanel.completeUploadPlaceholder(attachment.hash, true)
      } catch {
        failed = true
        listPanel.completeUploadPlaceholder(attachment.hash, false)
      }
    })

    if (failed) {
      showError(t('COREWEBCLIENT/ERROR_UPLOAD_UNKNOWN'))
      return
    }

    await closeAfterSuccess(attachments.length)
  } finally {
    isSaving.value = false
    hideLoading()
  }
}

/**
 * Legacy `selectFolder` encryption branch:
 * encrypted → always encrypt; personal+paranoid → ConfirmEncryptionPopup; else plain Save.
 */
async function saveHere(): Promise<void> {
  if (!isSaveFolderAllowed.value) {
    return
  }

  const attachments = savableAttachments.value

  if (attachments.length === 0) {
    return
  }

  const storage = listPanel.selectedStorage.value

  if (!shouldOfferParanoidUpload(storage)) {
    await saveToFolderPlain(attachments)
    return
  }

  const decisionEntries: ParanoidUploadEntry[] = attachments.map((attachment) => ({
    uploadUid: attachment.hash,
    file: new File([], attachment.fileName, {
      type: attachment.mimeType || 'application/octet-stream',
    }),
    fileName: attachment.fileName,
  }))

  const decision = await resolveParanoidUploadBatchDecision(modal, storage, decisionEntries)

  if (decision === 'cancel') {
    // Legacy ConfirmEncryptionPopup cancel closes SelectFilesPopup entirely.
    reject()
    return
  }

  if (decision === 'encrypt') {
    await encryptAndSaveToFolder(attachments)
    return
  }

  await saveToFolderPlain(attachments)
}

function close(): void {
  if (isSaving.value) {
    return
  }

  listPanel.clearUploadPlaceholders()
  reject()
}
</script>

<template>
  <FilesPickerPanels />

  <div class="buttons">
    <span
      class="button"
      :class="{ disabled: !isCreateFolderAllowed }"
      @click="executeCreateFolder"
    >
      {{ t('FILESWEBCLIENT/ACTION_NEW_FOLDER') }}
    </span>
    <span
      class="button"
      :class="{ disabled: !isSaveFolderAllowed }"
      @click="saveHere"
    >
      {{
        t(
          'MAILSAVEATTACHMENTSTOFILESPLUGIN/ACTION_SAVE_HERE',
          undefined,
          'Save here',
        )
      }}
    </span>
    <span class="button secondary_button" :class="{ disabled: isSaving }" @click="close">
      {{ t('COREWEBCLIENT/ACTION_CLOSE') }}
    </span>
  </div>
</template>
