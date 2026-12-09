import { computed } from 'vue'

import { injectFilesDragDrop } from '../composables/filesDragDropContext'
import type { FileFileItem, FileFolderItem } from '../types/fileListItem'

export function useFilesDraggableItem(item: () => FileFileItem | FileFolderItem | null) {
  const dragDrop = injectFilesDragDrop()

  const canUseDragHandle = computed(() => {
    const dragItem = item()

    if (!dragItem) {
      return false
    }

    return dragDrop?.canItemBeDragged(dragItem) ?? false
  })

  function onDragHandlePointerDown(event: PointerEvent): void {
    const dragItem = item()

    if (!dragItem || event.button !== 0) {
      return
    }

    event.preventDefault()
    dragDrop?.onDragHandlePointerDown(dragItem, event)
  }

  return {
    canUseDragHandle,
    onDragHandlePointerDown,
  }
}
