import { useModal } from '@/commons/composables/useModal'
import { useReportPanel } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { getNumberSetting } from '@/commons/utils/settings'
import ParanoidConfirmEncryptionModal from '@/features/paranoid-encryption/components/modals/ParanoidConfirmEncryptionModal.vue'
import ParanoidConfirmUploadModal from '@/features/paranoid-encryption/components/modals/ParanoidConfirmUploadModal.vue'
import {
  createEncryptedUploadState,
  readEncryptedUploadChunk,
  validateEncryptedUploadFileSize,
} from '@/features/paranoid-encryption/utils/paranoidCrypto'
import {
  isHttpsEnabled,
  shouldAlwaysEncryptUpload,
  shouldAskEncryptionOnUpload,
  shouldOfferParanoidUpload,
} from '@/features/paranoid-encryption/utils/paranoidSettings'

import { uploadFile } from '../queries/uploadFile.mutation'

export type ParanoidUploadDecision = 'encrypt' | 'upload' | 'cancel'

export interface ParanoidUploadEntry {
  uploadUid: string
  file: File
  fileName: string
}

async function showEncryptionConfirmation(
  modal: ReturnType<typeof useModal>,
  entries: ParanoidUploadEntry[],
): Promise<ParanoidUploadDecision> {
  const fileNames = entries.map((entry) => entry.fileName)

  try {
    const decision = await modal.openModal<ParanoidUploadDecision>(
      ParanoidConfirmEncryptionModal,
      {
        fileNames,
        pendingCount: entries.length,
      },
      {
        rootClass: 'popup paranoid_encryption_popup confirm_encryption_popup',
        closeOnBackdropClick: true,
        closeOnEscape: true,
      },
    ).promise

    return decision ?? 'cancel'
  } catch {
    return 'cancel'
  }
}

async function showUploadWithoutEncryptionConfirmation(
  modal: ReturnType<typeof useModal>,
  entries: ParanoidUploadEntry[],
  errorText = '',
): Promise<ParanoidUploadDecision> {
  const fileNames = entries.map((entry) => entry.fileName)

  try {
    const decision = await modal.openModal<ParanoidUploadDecision>(
      ParanoidConfirmUploadModal,
      {
        fileNames,
        pendingCount: entries.length,
        errorText,
      },
      {
        rootClass: 'popup paranoid_encryption_popup confirm_upload_popup',
        closeOnBackdropClick: true,
        closeOnEscape: true,
      },
    ).promise

    return decision ?? 'cancel'
  } catch {
    return 'cancel'
  }
}

export async function resolveParanoidUploadBatchDecision(
  modal: ReturnType<typeof useModal>,
  storageType: string,
  entries: ParanoidUploadEntry[],
): Promise<ParanoidUploadDecision> {
  if (!shouldOfferParanoidUpload(storageType) || entries.length === 0) {
    return 'upload'
  }

  if (!isHttpsEnabled()) {
    if (shouldAskEncryptionOnUpload(storageType)) {
      const decision = await showUploadWithoutEncryptionConfirmation(
        modal,
        entries,
        t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_HTTPS_NEEDED'),
      )

      return decision === 'upload' ? 'upload' : 'cancel'
    }

    return 'cancel'
  }

  if (shouldAlwaysEncryptUpload(storageType)) {
    return 'encrypt'
  }

  const decision = await showEncryptionConfirmation(modal, entries)

  if (decision === 'encrypt' || decision === 'upload') {
    return decision
  }

  return 'cancel'
}

export async function uploadEncryptedFile(options: {
  file: File
  fileName?: string
  storageType: string
  path: string
  signal?: AbortSignal
  onProgress?: (uploadedBytes: number, totalBytes: number) => void
}): Promise<void> {
  const { showError } = useReportPanel()

  if (!validateEncryptedUploadFileSize(options.file)) {
    const chunkSizeMb = getNumberSetting('CoreParanoidEncryptionWebclientPlugin.ChunkSizeMb', 5)

    showError(
      t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_FILE_SIZE_LIMIT', {
        VALUE: String(chunkSizeMb),
      }),
    )
    throw new Error('Encrypted upload file is too large')
  }

  const state = await createEncryptedUploadState(options.file)

  if (!state) {
    showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_ENCRYPTION'))
    throw new Error('Encrypted upload initialization failed')
  }

  while (state.currentChunk < state.chunkCount) {
    if (options.signal?.aborted) {
      throw new DOMException('Upload aborted', 'AbortError')
    }

    const chunk = await readEncryptedUploadChunk(state)

    if (!chunk) {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_ENCRYPTION'))
      throw new Error('Encrypted chunk preparation failed')
    }

    await uploadFile({
      Type: options.storageType,
      Path: options.path,
      SubPath: '',
      file: chunk.blob,
      fileName: state.fileName,
      signal: options.signal,
      progressOffset: chunk.progressOffset,
      totalBytes: options.file.size,
      onProgress: options.onProgress,
      ...chunk.parameters,
    })
  }
}
