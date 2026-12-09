import { useModal } from '@/commons/composables/useModal'

import FilesInitializationVectorPopup from '../components/FilesInitializationVectorPopup.vue'
import type { FileFileItem } from '../types/fileListItem'

export function useFileSecureIcon() {
  const modal = useModal()

  function onSecureIconClick(file: FileFileItem, event?: MouseEvent): void {
    event?.stopPropagation()

    if (file.initializationVector === '') {
      return
    }

    modal.openModalWithoutPromise(
      FilesInitializationVectorPopup,
      { file },
      {
        rootClass: 'popup paranoid_encryption_popup',
        closeOnBackdropClick: true,
        closeOnEscape: true,
      },
    )
  }

  return {
    onSecureIconClick,
  }
}
