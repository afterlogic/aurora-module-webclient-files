import { t } from '@/commons/i18n/i18n'
import {
  createDraggableItemsGhost,
  positionDraggableItemsGhostAtCursor,
  removeDraggableItemsGhost,
} from '@/commons/utils/draggableItemsGhost'

import type { FilesDragItemPayload } from '../types/filesDragDrop'

function countDragItems(items: FilesDragItemPayload[]): { fileCount: number; folderCount: number } {
  let fileCount = 0
  let folderCount = 0

  for (const item of items) {
    if (item.isFolder) {
      folderCount += 1
    } else {
      fileCount += 1
    }
  }

  return { fileCount, folderCount }
}

export function getFilesDragHelperLabel(
  items: FilesDragItemPayload[],
  copyMode: boolean,
): string {
  const { fileCount, folderCount } = countDragItems(items)
  const plusPrefix = copyMode ? '+ ' : ''

  if (folderCount > 0 && fileCount === 0) {
    return t(
      'FILESWEBCLIENT/LABEL_DRAG_FOLDERS_PLURAL',
      { COUNT: `${plusPrefix}${folderCount}` },
      undefined,
      folderCount,
    )
  }

  if (fileCount > 0 && folderCount === 0) {
    return t(
      'FILESWEBCLIENT/LABEL_DRAG_FILES_PLURAL',
      { COUNT: `${plusPrefix}${fileCount}` },
      undefined,
      fileCount,
    )
  }

  const totalCount = items.length

  return t(
    'FILESWEBCLIENT/LABEL_DRAG_ITEMS_PLURAL',
    { COUNT: `${plusPrefix}${totalCount}` },
    undefined,
    totalCount,
  )
}

export function createFilesDragGhost(
  items: FilesDragItemPayload[],
  copyMode: boolean,
): HTMLElement {
  const draggable = createDraggableItemsGhost(getFilesDragHelperLabel(items, copyMode))
  draggable.classList.add('files-drag-ghost')
  document.body.appendChild(draggable)

  return draggable
}

export function positionFilesDragGhost(
  ghost: HTMLElement,
  clientX: number,
  clientY: number,
): void {
  positionDraggableItemsGhostAtCursor(ghost, clientX, clientY)
}

export function updateFilesDragGhost(
  ghost: HTMLElement,
  items: FilesDragItemPayload[],
  copyMode: boolean,
): void {
  const countText = ghost.querySelector('.aurora-drag-preview-count')

  if (countText) {
    countText.textContent = getFilesDragHelperLabel(items, copyMode)
  }
}

export function removeFilesDragGhost(ghost: HTMLElement | null): void {
  removeDraggableItemsGhost(ghost)
}
