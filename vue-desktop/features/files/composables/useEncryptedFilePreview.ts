import { onUnmounted, ref, watch, type Ref } from 'vue'

import { useModal } from '@/commons/composables/useModal'
import { useReportPanel } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'
import { viewEncryptedImage } from '@/features/paranoid-encryption/utils/paranoidCrypto'
import {
  confirmOutdatedEncryptionMethod,
  promptJscryptoDecryptPassword,
  promptJscryptoTemporaryKey,
} from '@/features/paranoid-encryption/utils/paranoidKeyPrompts'

import type { FileFileItem } from '../types/fileListItem'
import { isEncryptedImageViewable } from '../utils/fileViewSupport'

export function useEncryptedFilePreview(file: Ref<FileFileItem | null>) {
  const modal = useModal()
  const { showError } = useReportPanel()
  const decryptedImageUrl = ref('')
  const isDecrypting = ref(false)
  let objectUrlToRevoke = ''

  function clearDecryptedImage(): void {
    if (objectUrlToRevoke !== '') {
      URL.revokeObjectURL(objectUrlToRevoke)
      objectUrlToRevoke = ''
    }

    decryptedImageUrl.value = ''
    isDecrypting.value = false
  }

  async function loadEncryptedImagePreview(nextFile: FileFileItem): Promise<void> {
    if (!isEncryptedImageViewable(nextFile) || nextFile.initializationVector === '') {
      clearDecryptedImage()
      return
    }

    isDecrypting.value = true

    try {
      const objectUrl = await viewEncryptedImage(
        {
          downloadUrl: resolveWebclientActionUrl(nextFile.actions.download),
          fileName: nextFile.name,
          fileSize: nextFile.size,
          initializationVector: nextFile.initializationVector,
          paranoidKey: nextFile.paranoidKey,
        },
        {
          prompts: {
            promptDecryptPassword: () => promptJscryptoDecryptPassword(modal),
            promptTemporaryKey: () => promptJscryptoTemporaryKey(modal),
            confirmOutdatedEncryption: (fileName) =>
              confirmOutdatedEncryptionMethod(modal, fileName),
          },
        },
      )

      clearDecryptedImage()

      if (objectUrl) {
        objectUrlToRevoke = objectUrl
        decryptedImageUrl.value = objectUrl
      } else {
        showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_DECRYPTION'))
      }
    } catch {
      clearDecryptedImage()
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_DECRYPTION'))
    } finally {
      isDecrypting.value = false
    }
  }

  watch(
    file,
    (nextFile) => {
      if (!nextFile || nextFile.kind !== 'file') {
        clearDecryptedImage()
        return
      }

      void loadEncryptedImagePreview(nextFile)
    },
    { immediate: true },
  )

  onUnmounted(() => {
    clearDecryptedImage()
  })

  return {
    decryptedImageUrl,
    isDecrypting,
  }
}
