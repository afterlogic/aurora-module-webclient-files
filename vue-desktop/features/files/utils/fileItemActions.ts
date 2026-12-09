import type { FileFileItem } from '../types/fileListItem'

import {
  getLinkActionLabel,
  getLinkIconAction,
} from './fileLinkActions'
import {
  getPrimaryLinkAction,
  getSecondaryLinkAction,
  hasHtmlEmbed,
} from './fileLinkDisplay'
import { getEffectiveViewUrl, isEncryptedImageViewable, isViewSupported } from './fileViewSupport'
import { hasZipListAction, isZipFolderBrowsingEnabled } from './zipFolderSupport'
import { isPgpSupported } from '@/features/openpgp/utils/isPgpSupported'

export type FileItemActionId =
  | 'view'
  | 'open'
  | 'download'
  | 'import'
  | 'edit'
  | 'convert'
  | 'list'

const ACTION_LABELS: Partial<Record<FileItemActionId, string>> = {
  import: 'OPENPGPWEBCLIENT/ACTION_FILE_IMPORT_KEY',
  download: 'COREWEBCLIENT/ACTION_DOWNLOAD_FILE',
  edit: 'OFFICEDOCUMENTEDITOR/ACTION_EDIT_FILE',
  convert: 'OFFICEDOCUMENTEDITOR/ACTION_EDIT_FILE',
  list: 'COREWEBCLIENT/ACTION_VIEW_FILE',
}

function hasActionUrl(file: FileFileItem, action: FileItemActionId): boolean {
  if (action === 'import') {
    return canImportAscKey(file)
  }

  if (action === 'list') {
    return isZipFolderBrowsingEnabled() && hasZipListAction(file.actions)
  }

  return file.actions[action] !== ''
}

function getOrderedActions(file: FileFileItem): FileItemActionId[] {
  const actions: FileItemActionId[] = []

  for (const actionName of file.actions.order) {
    if (
      actionName === 'view' ||
      actionName === 'open' ||
      actionName === 'download' ||
      actionName === 'edit' ||
      actionName === 'convert' ||
      actionName === 'list'
    ) {
      if (hasActionUrl(file, actionName)) {
        actions.push(actionName)
      }
    }
  }

  return actions
}

export function canImportAscKey(
  file: Pick<FileFileItem, 'extension' | 'content'>,
): boolean {
  return (
    isPgpSupported() &&
    file.extension.toLowerCase() === 'asc' &&
    file.content.trim() !== ''
  )
}

export function getFileItemActions(file: FileFileItem): FileItemActionId[] {
  const actions: FileItemActionId[] = []

  if (canImportAscKey(file)) {
    actions.push('import')
  }

  if (file.isLink) {
    if (getEffectiveViewUrl(file) !== '' || hasHtmlEmbed(file)) {
      actions.push('view')
    }

    if (file.actions.open !== '') {
      actions.push('open')
    }

    return actions
  }

  const orderedActions = getOrderedActions(file)

  for (const action of orderedActions) {
    if (action === 'view') {
      const viewUrl = getEffectiveViewUrl(file)

      if (viewUrl !== '' || hasHtmlEmbed(file) || isEncryptedImageViewable(file)) {
        actions.push('view')
      }

      continue
    }

    actions.push(action)
  }

  if (actions.length === 0) {
    if (getEffectiveViewUrl(file) !== '' || hasHtmlEmbed(file) || isEncryptedImageViewable(file)) {
      actions.push('view')
    }

    if (file.actions.download !== '') {
      actions.push('download')
    }
  }

  return actions
}

export function getFileMainAction(file: FileFileItem): FileItemActionId | '' {
  const actions = getFileItemActions(file)

  return actions[0] ?? ''
}

export function getFilePrimaryAction(file: FileFileItem): FileItemActionId | '' {
  if (file.isLink) {
    return getPrimaryLinkAction(file) || ''
  }

  const actions = getFileItemActions(file)

  return actions.length > 1 ? actions[0] ?? '' : ''
}

export function getFileSecondaryAction(file: FileFileItem): FileItemActionId | '' {
  if (file.isLink) {
    return getSecondaryLinkAction(file) || ''
  }

  const actions = getFileItemActions(file)

  if (actions.length === 1) {
    return actions[0] ?? ''
  }

  return actions.length > 1 ? actions[1] ?? '' : ''
}

export function getFileIconAction(file: FileFileItem): FileItemActionId | '' {
  if (file.isLink) {
    return getLinkIconAction(file)
  }

  const primary = getFilePrimaryAction(file)
  const secondary = getFileSecondaryAction(file)

  const preferredActions: FileItemActionId[] = ['view', 'edit', 'convert', 'list', 'import', 'download']

  for (const action of preferredActions) {
    if (primary === action || secondary === action) {
      return action
    }
  }

  return ''
}

export function getFileActionLabel(action: FileItemActionId | ''): string {
  if (action === '') {
    return ''
  }

  if (action === 'view' || action === 'open') {
    return getLinkActionLabel(action)
  }

  return ACTION_LABELS[action] ?? ''
}

export function hasFileViewPreview(file: FileFileItem | null): boolean {
  if (!file || file.kind !== 'file') {
    return false
  }

  return getEffectiveViewUrl(file) !== '' || hasHtmlEmbed(file) || isEncryptedImageViewable(file)
}

export function shouldShowFileMainAction(file: FileFileItem): boolean {
  return getFilePrimaryAction(file) !== ''
}

export function shouldShowFileActionButtons(file: FileFileItem): boolean {
  if (file.isLink) {
    return (
      getPrimaryLinkAction(file) !== '' ||
      getSecondaryLinkAction(file) !== '' ||
      file.actions.download !== ''
    )
  }

  return getFileSecondaryAction(file) !== '' || file.actions.download !== ''
}

export { isViewSupported }
