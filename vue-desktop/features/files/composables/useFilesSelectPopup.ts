import { useModal } from '@/commons/composables/useModal'
import { ModalDismissedError } from '@/commons/store/modal.types'

import FilesSelectFilesPopup from '../components/FilesSelectFilesPopup.vue'
import type { FileFileItem } from '../types/fileListItem'

export function useFilesSelectPopup() {
  const modal = useModal()

  async function openFilesSelectPopup(): Promise<FileFileItem[]> {
    try {
      const { promise } = modal.openModal<FileFileItem[]>(
        FilesSelectFilesPopup,
        {},
        {
          rootClass: 'popup files select_from_files_popup',
          closeOnBackdropClick: true,
          closeOnEscape: true,
        },
      )

      const result = await promise

      return Array.isArray(result) ? result : []
    } catch (error) {
      if (error instanceof ModalDismissedError) {
        return []
      }

      throw error
    }
  }

  return {
    openFilesSelectPopup,
  }
}
