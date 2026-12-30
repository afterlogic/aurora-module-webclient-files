import { useModal } from '@/commons/composables/useModal'
import { ModalDismissedError } from '@/commons/store/modal.types'
import type { FilesMailAttachment } from '@/commons/types/filesMailIntegration'

import FilesSaveAttachmentsPopup from '../components/FilesSaveAttachmentsPopup.vue'

export function useSaveAttachmentsToFilesPopup() {
  const modal = useModal()

  async function openSaveAttachmentsToFilesPopup(
    accountId: number,
    attachments: FilesMailAttachment[],
  ): Promise<void> {
    try {
      await modal.openModal<void>(
        FilesSaveAttachmentsPopup,
        {
          accountId,
          attachments,
        },
        {
          rootClass: 'popup files popup_save_to_files',
          rootTestId: 'mail-save-to-files-dialog',
          closeOnBackdropClick: true,
          closeOnEscape: true,
        },
      ).promise
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        return
      }

      throw error
    }
  }

  return {
    openSaveAttachmentsToFilesPopup,
  }
}
