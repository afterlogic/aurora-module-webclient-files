import type { useModal } from '@/commons/composables/useModal'
import { showError } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { downloadByUrl } from '@/commons/utils/downloadByUrl'
import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'
import {
  canDecryptEncryptedFile,
  downloadEncryptedFile,
} from '@/features/paranoid-encryption/utils/paranoidCrypto'
import {
  confirmOutdatedEncryptionMethod,
  promptJscryptoDecryptPassword,
  promptJscryptoTemporaryKey,
} from '@/features/paranoid-encryption/utils/paranoidKeyPrompts'
import { isHttpsEnabled } from '@/features/paranoid-encryption/utils/paranoidSettings'

import type { FileFileItem } from '../types/fileListItem'

type ModalApi = ReturnType<typeof useModal>

export function downloadFileByActionUrl(actionUrl: string, isEml = false): void {
  const resolvedUrl = resolveWebclientActionUrl(actionUrl)

  if (resolvedUrl === '') {
    return
  }

  const cacheBuster = Math.floor(Date.now() / 1000)
  const separator = resolvedUrl.includes('?') ? '&' : '/'
  const url = resolvedUrl.endsWith('/')
    ? `${resolvedUrl}${cacheBuster}`
    : `${resolvedUrl}${separator}${cacheBuster}`

  downloadByUrl(url, isEml)
}

export async function downloadFileListItem(
  file: FileFileItem,
  modal: ModalApi,
  isEml = false,
): Promise<void> {
  if (file.actions.download === '') {
    return
  }

  if (
    file.isSecure &&
    file.initializationVector !== '' &&
    canDecryptEncryptedFile(file)
  ) {
    if (!isHttpsEnabled()) {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_HTTPS_NEEDED'))
      return
    }

    const downloaded = await downloadEncryptedFile(
      {
        downloadUrl: resolveWebclientActionUrl(file.actions.download),
        fileName: file.name,
        fileSize: file.size,
        initializationVector: file.initializationVector,
        paranoidKey: file.paranoidKey,
      },
      {
        promptDecryptPassword: () => promptJscryptoDecryptPassword(modal),
        promptTemporaryKey: () => promptJscryptoTemporaryKey(modal),
        confirmOutdatedEncryption: (fileName) => confirmOutdatedEncryptionMethod(modal, fileName),
      },
    )

    if (!downloaded) {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_DECRYPTION'))
    }

    return
  }

  downloadFileByActionUrl(file.actions.download, isEml)
}
