import { nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

import { useModalStore } from '@/commons/store/modal.store'

import type { FilesListPanelContext } from './filesListPanelContext'

export interface FilesHotkeysOptions {
  openSelectedItem: () => void
  executeDelete: () => Promise<void>
  isDeleteAllowed: () => boolean
}

function isTextFieldFocused(): boolean {
  const element = document.activeElement

  if (!element) {
    return false
  }

  const tagName = element.tagName
  const tagType = element instanceof HTMLInputElement ? element.type.toLowerCase() : null
  const contentEditable = element instanceof HTMLElement ? element.contentEditable : null

  return (
    (tagName === 'INPUT' &&
      (tagType === 'text' ||
        tagType === 'password' ||
        tagType === 'email' ||
        tagType === 'search')) ||
    tagName === 'TEXTAREA' ||
    tagName === 'IFRAME' ||
    contentEditable === 'true'
  )
}

function hasModifierKey(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.altKey || event.metaKey
}

const GRID_SELECTOR = '.panel.files .items_sub_list > .large.attachments'

function isGridView(): boolean {
  return document.querySelector(GRID_SELECTOR) !== null
}

function getGridColumnCount(): number {
  const subList = document.querySelector(GRID_SELECTOR)

  if (!subList) {
    return 1
  }

  const item = subList.querySelector('.item:not(.helper)')

  if (!item) {
    return 1
  }

  const itemWidth = item.getBoundingClientRect().width
  const containerWidth = subList.getBoundingClientRect().width

  if (itemWidth <= 0 || containerWidth <= 0) {
    return 1
  }

  return Math.max(1, Math.floor(containerWidth / itemWidth))
}

function scrollToSelectedItem(): void {
  void nextTick(() => {
    const selected = document.querySelector(
      '.panel.files .items_sub_list .item.selected',
    ) as HTMLElement | null

    if (!selected) {
      return
    }

    const scrollContainer = selected.closest('.scroll-inner') as HTMLElement | null

    if (!scrollContainer) {
      selected.scrollIntoView({ block: 'nearest' })
      return
    }

    const offset = 20
    const selectedTop = selected.offsetTop
    const selectedHeight = selected.offsetHeight
    const visibleHeight = scrollContainer.clientHeight
    const scrollTop = scrollContainer.scrollTop
    const isVisible =
      selectedTop >= scrollTop &&
      selectedTop <= scrollTop + visibleHeight - selectedHeight

    if (isVisible) {
      return
    }

    if (
      selectedTop < scrollTop + visibleHeight &&
      selectedTop + selectedHeight > scrollTop + visibleHeight
    ) {
      scrollContainer.scrollTop = selectedTop + selectedHeight + offset - visibleHeight
      return
    }

    scrollContainer.scrollTop = selectedTop - offset
  })
}

export function useFilesHotkeys(listPanel: FilesListPanelContext, options: FilesHotkeysOptions): void {
  const route = useRoute()
  const modalStore = useModalStore()

  function isFilesRouteActive(): boolean {
    return route.path.includes('/files') || route.hash.includes('/files')
  }

  function getItemCount(): number {
    return listPanel.folders.value.length + listPanel.files.value.length + listPanel.uploadingFiles.value.length
  }

  function getItemKeyAt(index: number): string {
    const items = [
      ...listPanel.folders.value,
      ...listPanel.files.value,
      ...listPanel.uploadingFiles.value,
    ]

    return items[index]?.selectionKey ?? ''
  }

  function navigateToIndex(targetIndex: number, shiftKey: boolean, currentIndex: number): void {
    const itemCount = getItemCount()

    if (itemCount === 0 || targetIndex < 0 || targetIndex >= itemCount) {
      return
    }

    if (shiftKey && currentIndex !== -1) {
      listPanel.toggleCheckedAtIndex(currentIndex)
    }

    listPanel.selectByIndex(targetIndex)
    scrollToSelectedItem()
  }

  function handleArrowNavigation(key: string, shiftKey: boolean): void {
    const itemCount = getItemCount()

    if (itemCount === 0) {
      return
    }

    const currentIndex = listPanel.getSelectedIndex()
    const gridView = isGridView()
    const columnCount = gridView ? getGridColumnCount() : 1
    let targetIndex = currentIndex

    if (currentIndex === -1) {
      if (key === 'ArrowDown' || key === 'ArrowRight' || key === 'PageDown' || key === 'Home') {
        targetIndex = 0
      } else {
        targetIndex = itemCount - 1
      }

      navigateToIndex(targetIndex, false, currentIndex)
      return
    }

    switch (key) {
      case 'ArrowDown':
        targetIndex = gridView
          ? Math.min(currentIndex + columnCount, itemCount - 1)
          : Math.min(currentIndex + 1, itemCount - 1)
        break
      case 'ArrowUp':
        targetIndex = gridView
          ? Math.max(currentIndex - columnCount, 0)
          : Math.max(currentIndex - 1, 0)
        break
      case 'ArrowRight':
        targetIndex = gridView
          ? Math.min(currentIndex + 1, itemCount - 1)
          : Math.min(currentIndex + 1, itemCount - 1)
        break
      case 'ArrowLeft':
        targetIndex = gridView
          ? Math.max(currentIndex - 1, 0)
          : Math.max(currentIndex - 1, 0)
        break
      case 'Home':
        targetIndex = 0

        if (shiftKey && currentIndex !== -1) {
          const shouldCheck = !listPanel.isChecked(getItemKeyAt(currentIndex))
          listPanel.setCheckedRange(0, currentIndex, shouldCheck)
        }
        break
      case 'End':
        targetIndex = itemCount - 1

        if (shiftKey && currentIndex !== -1) {
          const shouldCheck = !listPanel.isChecked(getItemKeyAt(currentIndex))
          listPanel.setCheckedRange(currentIndex, itemCount - 1, shouldCheck)
        }
        break
      case 'PageDown': {
        const pageStep = gridView ? columnCount : 1
        targetIndex = Math.min(currentIndex + pageStep, itemCount - 1)

        if (shiftKey && currentIndex !== -1) {
          const shouldCheck = !listPanel.isChecked(getItemKeyAt(currentIndex))
          listPanel.setCheckedRange(currentIndex, targetIndex, shouldCheck)
        }
        break
      }
      case 'PageUp': {
        const pageStep = gridView ? columnCount : 1
        targetIndex = Math.max(currentIndex - pageStep, 0)

        if (shiftKey && currentIndex !== -1) {
          const shouldCheck = !listPanel.isChecked(getItemKeyAt(currentIndex))
          listPanel.setCheckedRange(targetIndex, currentIndex, shouldCheck)
        }
        break
      }
      default:
        return
    }

    navigateToIndex(targetIndex, key === 'ArrowDown' || key === 'ArrowUp' || key === 'ArrowLeft' || key === 'ArrowRight' ? shiftKey : false, currentIndex)
  }

  function hasBlockingPopup(): boolean {
    if (modalStore.stack.some((entry) => entry.visible)) {
      return true
    }

    return document.querySelector('.popup.compose.visible:not(.minimized)') !== null
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!isFilesRouteActive() || hasBlockingPopup()) {
      return
    }

    if (listPanel.pickerMode) {
      return
    }

    if (
      (event.key === 's' || event.key === 'S') &&
      !hasModifierKey(event) &&
      !event.shiftKey
    ) {
      if (isTextFieldFocused()) {
        return
      }

      event.preventDefault()
      listPanel.focusSearch()
      return
    }

    if (isTextFieldFocused() || listPanel.isSearchFocused.value) {
      return
    }

    const key = event.key
    const ctrl = event.ctrlKey || event.metaKey

    if ((key === 'Delete' || key === 'Backspace') && !ctrl && !event.shiftKey) {
      if (getItemCount() === 0 || !options.isDeleteAllowed()) {
        return
      }

      event.preventDefault()
      void options.executeDelete()
      return
    }

    if (key === 'a' && ctrl && !event.altKey && !event.shiftKey) {
      if (getItemCount() === 0) {
        return
      }

      event.preventDefault()
      listPanel.toggleSelectAll()
      return
    }

    if (key === 'Enter' && !hasModifierKey(event) && !event.shiftKey) {
      const hasSelection = listPanel.listCheckedAndSelected.value.some(
        (item) => item.kind === 'file' || item.kind === 'folder',
      )

      if (!hasSelection) {
        return
      }

      event.preventDefault()
      options.openSelectedItem()
      return
    }

    if (
      !ctrl &&
      (key === 'ArrowDown' ||
        key === 'ArrowUp' ||
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        key === 'PageDown' ||
        key === 'PageUp' ||
        key === 'Home' ||
        key === 'End')
    ) {
      event.preventDefault()
      handleArrowNavigation(key, event.shiftKey)
    }
  }

  onMounted(() => {
    document.addEventListener('keydown', onKeydown)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', onKeydown)
  })
}
