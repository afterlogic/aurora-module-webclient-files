import { useModal } from '@/commons/composables/useModal'
import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'

import FilesEmbedHtmlPopup from '../components/FilesEmbedHtmlPopup.vue'
import type { FileFileItem } from '../types/fileListItem'

import {
  type FileLinkActionId,
  getPrimaryLinkAction,
  getSecondaryLinkAction,
  hasHtmlEmbed,
} from './fileLinkDisplay'

type ModalApi = ReturnType<typeof useModal>

export function getLinkActionLabel(action: FileLinkActionId | ''): string {
  if (action === 'view') {
    return 'COREWEBCLIENT/ACTION_VIEW_FILE'
  }

  if (action === 'open') {
    return 'COREWEBCLIENT/ACTION_OPEN_LINK'
  }

  return ''
}

export function executeFileLinkAction(
  file: FileFileItem,
  action: FileLinkActionId,
  modal: ModalApi,
): void {
  if (action === 'open') {
    if (file.linkUrl !== '') {
      window.open(file.linkUrl, '_blank', 'noopener,noreferrer')
    }

    return
  }

  if (hasHtmlEmbed(file)) {
    modal.openModalWithoutPromise(
      FilesEmbedHtmlPopup,
      { html: file.oembedHtml },
      {
        rootClass: 'popup player_popup',
        closeOnBackdropClick: true,
        closeOnEscape: true,
      },
    )

    return
  }

  if (file.isLink && file.linkUrl !== '') {
    const viewUrl = resolveWebclientActionUrl(file.actions.view || file.linkUrl)

    if (viewUrl !== '') {
      window.open(viewUrl, '_blank', 'noopener,noreferrer')
    }

    return
  }

  const viewUrl = resolveWebclientActionUrl(file.actions.view)

  if (viewUrl !== '') {
    window.open(viewUrl, '_blank', 'noopener,noreferrer')
  }
}

export function executePrimaryLinkAction(file: FileFileItem, modal: ModalApi): void {
  const action = getPrimaryLinkAction(file)

  if (action !== '') {
    executeFileLinkAction(file, action, modal)
  }
}

export function executeSecondaryLinkAction(file: FileFileItem, modal: ModalApi): void {
  const action = getSecondaryLinkAction(file)

  if (action !== '') {
    executeFileLinkAction(file, action, modal)
  }
}

export function getLinkIconAction(file: FileFileItem): FileLinkActionId | '' {
  if (hasHtmlEmbed(file)) {
    return 'view'
  }

  return getPrimaryLinkAction(file) || getSecondaryLinkAction(file)
}
