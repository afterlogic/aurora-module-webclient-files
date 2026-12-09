import {
  computed,
  inject,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type MaybeRefOrGetter,
  type Ref,
  toValue,
} from 'vue'

import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { t } from '@/commons/i18n/i18n'

import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useCopyItemsMutation, useMoveItemsMutation } from '../queries/copyMoveItems.mutation'
import type { FileFileItem, FileFolderItem, FilePathBreadcrumb } from '../types/fileListItem'
import type { FileStorage } from '../types/fileStorage'
import {
  type FilesDragData,
  type FilesDragItemPayload,
  type FilesDropZoneData,
} from '../types/filesDragDrop'
import {
  buildMoveParamsFromDragItems,
  canMoveBetweenStorages,
  filterFolderIntoItselfItems,
  isFolderMovedIntoItselfOrChild,
  toFilesDragItem,
  wouldExceedPersonalQuota,
} from '../utils/filesMoveItems'
import {
  createFilesDragGhost,
  positionFilesDragGhost,
  removeFilesDragGhost,
  updateFilesDragGhost,
} from '../utils/filesDragHelper'
import { findSharedParentFolder } from '../utils/publicLinkAccess'
import { getFileExtension } from '../utils/getFileExtension'
import type { FilesListPanelContext } from './filesListPanelContext'
import { filesDragDropKey } from './filesDragDropContext'
import { isFilesReceivedAnim, triggerFilesReceivedAnim } from './filesReceivedAnim'
import { useFilesStorages } from './useFilesStorages'

function isZipFolder(currentPath: string): boolean {
  const pathPart = currentPath.split('$ZIP:')[0] ?? ''

  return getFileExtension(pathPart) === 'zip'
}

function isSelectableEntry(
  item: FilesListPanelContext['listCheckedAndSelected']['value'][number],
): item is FileFileItem | FileFolderItem {
  return item.kind === 'file' || item.kind === 'folder'
}

function isMacPlatform(): boolean {
  return navigator.platform.toUpperCase().includes('MAC')
}

function isCopyDragModifier(event: DragEvent | KeyboardEvent | MouseEvent): boolean {
  return isMacPlatform() ? event.metaKey : event.ctrlKey
}

function shouldBlockMacCtrlModifier(event: { ctrlKey: boolean }): boolean {
  return isMacPlatform() && event.ctrlKey
}

const POINTER_DRAG_DISTANCE_PX = 20

interface DropZoneRegistryEntry {
  zone: FilesDropZoneData
  disabled: () => boolean
}

interface PointerDragSession {
  item: FileFileItem | FileFolderItem
  startX: number
  startY: number
  pointerId: number
}

function getReceivedAnimTargetId(zone: FilesDropZoneData): string {
  if (zone.type === 'storage') {
    return `storage:${zone.storageType}`
  }

  if (zone.type === 'storage-root') {
    return `storage-root:${zone.storageType}`
  }

  if (zone.type === 'breadcrumb') {
    return `breadcrumb:${zone.storageType}:${zone.path}`
  }

  return `folder:${zone.storageType}:${zone.path}`
}

export function useFilesDragDrop(listPanel: FilesListPanelContext) {
  const modal = useModal()
  const { storages } = useFilesStorages()
  const moveMutation = useMoveItemsMutation()
  const copyMutation = useCopyItemsMutation()

  const dragActive = ref(false)
  const copyDragMode = ref(false)
  const dragSourceKey = ref<string | null>(null)
  const pointerHoverTargetId = ref<string | null>(null)
  let currentDragGhost: HTMLElement | null = null
  let currentDragItems: FilesDragItemPayload[] = []
  let pointerDragSession: PointerDragSession | null = null
  const dropZoneRegistry = new Map<HTMLElement, DropZoneRegistryEntry>()

  function updateDragGhostLabel(): void {
    if (!currentDragGhost || currentDragItems.length === 0) {
      return
    }

    updateFilesDragGhost(currentDragGhost, currentDragItems, copyDragMode.value)
  }

  function clearDragGhost(): void {
    removeFilesDragGhost(currentDragGhost)
    currentDragGhost = null
    currentDragItems = []
  }

  function syncCopyDragMode(event: DragEvent | KeyboardEvent | MouseEvent): void {
    copyDragMode.value = isCopyDragModifier(event)
    updateDragGhostLabel()
  }

  function onDocumentModifierKeyChange(event: KeyboardEvent): void {
    if (!dragActive.value) {
      return
    }

    if (event.key !== 'Control' && event.key !== 'Meta') {
      return
    }

    syncCopyDragMode(event)
  }

  function bindDragModifierListeners(): void {
    document.addEventListener('keydown', onDocumentModifierKeyChange)
    document.addEventListener('keyup', onDocumentModifierKeyChange)
  }

  function unbindDragModifierListeners(): void {
    document.removeEventListener('keydown', onDocumentModifierKeyChange)
    document.removeEventListener('keyup', onDocumentModifierKeyChange)
  }

  const isPickerMode = computed(() => listPanel.pickerMode === true)
  const isReadOnly = computed(() => listPanel.readOnly === true)
  const isZipFolderActive = computed(() => isZipFolder(listPanel.currentPath.value))
  const isTrashStorage = computed(
    () => listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Trash,
  )
  const isSharedStorage = computed(
    () => listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Shared,
  )

  const sharedParentFolder = computed(() => findSharedParentFolder(listPanel.breadcrumbs.value))

  const selectedHasShared = computed(() =>
    listPanel.listCheckedAndSelected.value.some(
      (item) => isSelectableEntry(item) && item.sharedWithMe,
    ),
  )

  const allSelectedFilesReady = computed(() =>
    listPanel.listCheckedAndSelected.value.every((item) => item.kind !== 'upload'),
  )

  const selectedEntries = computed(() =>
    listPanel.listCheckedAndSelected.value.filter(isSelectableEntry),
  )

  const isCutAllowed = computed(() => {
    const sharedParent = sharedParentFolder.value

    return (
      !isZipFolderActive.value &&
      !isTrashStorage.value &&
      !isPickerMode.value &&
      !isReadOnly.value &&
      ((!sharedParent && !isSharedStorage.value) ||
        (sharedParent != null && sharedParent.sharedWithMeAccessWrite)) &&
      allSelectedFilesReady.value &&
      selectedEntries.value.length > 0
    )
  })

  const isCopyAllowed = computed(
    () =>
      !isZipFolderActive.value &&
      !isTrashStorage.value &&
      !isPickerMode.value &&
      !isReadOnly.value &&
      allSelectedFilesReady.value &&
      selectedEntries.value.length > 0,
  )

  const isDragAllowed = computed(
    () => isCutAllowed.value || (copyDragMode.value && isCopyAllowed.value),
  )

  const isCurrentStorageDroppable = computed(() => {
    const sharedParent = sharedParentFolder.value

    return (
      sharedParent == null ||
      copyDragMode.value ||
      (sharedParent.sharedWithMeAccessWrite ?? false)
    )
  })

  function getStorageByType(storageType: string): FileStorage | undefined {
    return storages.value.find((entry) => entry.type === storageType)
  }

  function canFolderAcceptDrop(folder: FileFolderItem): boolean {
    if (isPickerMode.value || isReadOnly.value || folder.path.includes('$ZIP:')) {
      return false
    }

    const sharedParent = sharedParentFolder.value

    if (sharedParent) {
      return sharedParent.sharedWithMeAccessWrite
    }

    if (folder.storageType === FILE_STORAGE_TYPE.Shared) {
      return false
    }

    if (!folder.sharedWithMe) {
      return true
    }

    return (
      folder.sharedWithMeAccessWrite &&
      (!selectedHasShared.value || copyDragMode.value)
    )
  }

  function canBreadcrumbAcceptDrop(item: FilePathBreadcrumb): boolean {
    if (isPickerMode.value || isReadOnly.value) {
      return false
    }

    const sharedParent = sharedParentFolder.value

    if (sharedParent) {
      return sharedParent.sharedWithMeAccessWrite
    }

    if (item.storageType === FILE_STORAGE_TYPE.Shared) {
      return false
    }

    if (!item.sharedWithMe) {
      return true
    }

    return item.sharedWithMeAccessWrite && (!selectedHasShared.value || copyDragMode.value)
  }

  function canStorageAcceptDrop(storage: FileStorage): boolean {
    if (isPickerMode.value || isReadOnly.value) {
      return false
    }

    return storage.isDroppable && isCurrentStorageDroppable.value
  }

  function canStorageRootAcceptDrop(): boolean {
    if (isPickerMode.value || isReadOnly.value) {
      return false
    }

    const storage = getStorageByType(listPanel.selectedStorage.value)

    return storage != null && storage.isDroppable && isCurrentStorageDroppable.value
  }

  function canDropZoneAcceptDrop(zone: FilesDropZoneData): boolean {
    if (
      dragActive.value &&
      currentDragItems.some((item) => isFolderMovedIntoItselfOrChild(item, zone.path))
    ) {
      return false
    }

    if (zone.type === 'storage') {
      const storage = getStorageByType(zone.storageType)

      return storage != null && canStorageAcceptDrop(storage)
    }

    if (zone.type === 'storage-root') {
      return canStorageRootAcceptDrop()
    }

    if (zone.type === 'breadcrumb') {
      const breadcrumb = listPanel.breadcrumbs.value.find(
        (item) => item.fullPath === zone.path,
      )

      return breadcrumb != null && canBreadcrumbAcceptDrop(breadcrumb)
    }

    const folder = listPanel.folders.value.find((item) => item.fullPath === zone.path)

    return folder != null && canFolderAcceptDrop(folder)
  }

  function prepareDragItem(selectionKey: string): void {
    dragSourceKey.value = selectionKey

    if (!listPanel.isChecked(selectionKey) && !listPanel.isSelected(selectionKey)) {
      listPanel.onItemClick(selectionKey, new MouseEvent('click'))
    }
  }

  function finishDrag(): void {
    dragActive.value = false
    copyDragMode.value = false
    dragSourceKey.value = null
    pointerHoverTargetId.value = null
    pointerDragSession = null
    clearDragGhost()
    unbindDragModifierListeners()
    unbindPointerDragListeners()
    document.body.classList.remove('files-pointer-drag-active')
  }

  function registerDropZone(
    element: HTMLElement,
    zone: FilesDropZoneData,
    disabled: () => boolean,
  ): void {
    dropZoneRegistry.set(element, { zone, disabled })
  }

  function unregisterDropZone(element: HTMLElement): void {
    dropZoneRegistry.delete(element)
  }

  function findDropZoneAtPoint(clientX: number, clientY: number): FilesDropZoneData | null {
    const element = document.elementFromPoint(clientX, clientY)

    if (!element) {
      return null
    }

    for (const [zoneElement, entry] of dropZoneRegistry) {
      if (!zoneElement.contains(element) && zoneElement !== element) {
        continue
      }

      if (entry.disabled()) {
        continue
      }

      if (!canDropZoneAcceptDrop(entry.zone)) {
        continue
      }

      return entry.zone
    }

    return null
  }

  function updatePointerHover(clientX: number, clientY: number): void {
    const zone = findDropZoneAtPoint(clientX, clientY)
    pointerHoverTargetId.value = zone ? getReceivedAnimTargetId(zone) : null
  }

  function unbindPointerDragListeners(): void {
    document.removeEventListener('pointermove', onDocumentPointerMove)
    document.removeEventListener('pointerup', onDocumentPointerUp)
    document.removeEventListener('pointercancel', onDocumentPointerUp)
  }

  function bindPointerDragListeners(): void {
    document.addEventListener('pointermove', onDocumentPointerMove)
    document.addEventListener('pointerup', onDocumentPointerUp)
    document.addEventListener('pointercancel', onDocumentPointerUp)
  }

  function cancelPointerDragSession(): void {
    pointerDragSession = null
    unbindPointerDragListeners()
    finishDrag()
  }

  function startPointerDrag(event: PointerEvent): void {
    if (!pointerDragSession) {
      return
    }

    if (shouldBlockMacCtrlModifier(event)) {
      cancelPointerDragSession()
      return
    }

    prepareDragItem(pointerDragSession.item.selectionKey)
    syncCopyDragMode(event)

    if (!isDragAllowed.value) {
      cancelPointerDragSession()
      return
    }

    const dragData = buildDragData()

    dragActive.value = true
    document.body.classList.add('files-pointer-drag-active')
    bindDragModifierListeners()

    currentDragItems = dragData.items
    currentDragGhost = createFilesDragGhost(dragData.items, copyDragMode.value)
    positionFilesDragGhost(currentDragGhost, event.clientX, event.clientY)
    updatePointerHover(event.clientX, event.clientY)
  }

  function onDocumentPointerMove(event: PointerEvent): void {
    if (!pointerDragSession || event.pointerId !== pointerDragSession.pointerId) {
      return
    }

    if (!dragActive.value) {
      const deltaX = event.clientX - pointerDragSession.startX
      const deltaY = event.clientY - pointerDragSession.startY

      if (deltaX * deltaX + deltaY * deltaY < POINTER_DRAG_DISTANCE_PX * POINTER_DRAG_DISTANCE_PX) {
        return
      }

      startPointerDrag(event)
      return
    }

    syncCopyDragMode(event)

    if (currentDragGhost) {
      positionFilesDragGhost(currentDragGhost, event.clientX, event.clientY)
    }

    updatePointerHover(event.clientX, event.clientY)
  }

  async function onDocumentPointerUp(event: PointerEvent): Promise<void> {
    if (!pointerDragSession || event.pointerId !== pointerDragSession.pointerId) {
      return
    }

    if (dragActive.value) {
      syncCopyDragMode(event)

      const zone = findDropZoneAtPoint(event.clientX, event.clientY)

      if (zone) {
        const dragData: FilesDragData = {
          items: currentDragItems,
          copyMode: copyDragMode.value,
        }

        await executeDrop(zone, dragData)
      }
    }

    finishDrag()
  }

  function onDragHandlePointerDown(
    item: FileFileItem | FileFolderItem,
    event: PointerEvent,
  ): void {
    if (!canItemBeDragged(item) || event.button !== 0) {
      return
    }

    if (shouldBlockMacCtrlModifier(event)) {
      return
    }

    pointerDragSession = {
      item,
      startX: event.clientX,
      startY: event.clientY,
      pointerId: event.pointerId,
    }

    bindPointerDragListeners()
  }

  function buildDragData(): FilesDragData {
    const keys = new Set<string>()

    for (const item of listPanel.listCheckedAndSelected.value) {
      if (isSelectableEntry(item)) {
        keys.add(item.selectionKey)
      }
    }

    if (dragSourceKey.value !== null && dragSourceKey.value !== '') {
      keys.add(dragSourceKey.value)
    }

    const items: Array<FileFileItem | FileFolderItem> = []

    for (const key of keys) {
      const folder = listPanel.folders.value.find((entry) => entry.selectionKey === key)
      const file = listPanel.files.value.find((entry) => entry.selectionKey === key)
      const entry = folder ?? file

      if (entry) {
        items.push(entry)
      }
    }

    return {
      items: items.map(toFilesDragItem),
      copyMode: copyDragMode.value,
    }
  }

  function canItemBeDragged(item: FileFileItem | FileFolderItem): boolean {
    if (isPickerMode.value || isReadOnly.value || isTrashStorage.value) {
      return false
    }

    if (item.kind === 'folder' && item.path.includes('$ZIP:')) {
      return false
    }

    return true
  }

  function invalidateFilesList(): void {
    void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
  }

  async function executeDrop(zone: FilesDropZoneData, dragData: FilesDragData): Promise<void> {
    if (!canDropZoneAcceptDrop(zone) || dragData.items.length === 0) {
      return
    }

    const filteredItems = filterFolderIntoItselfItems(dragData.items, zone.path)

    if (filteredItems.length === 0) {
      return
    }

    const fromType = filteredItems[0]?.fromType ?? ''
    const toType = zone.storageType
    const fromStorage = getStorageByType(fromType)
    const toStorage = getStorageByType(toType)

    if (!fromStorage || !toStorage) {
      return
    }

    if (
      !canMoveBetweenStorages(
        fromType,
        toType,
        fromStorage.isExternal,
        toStorage.isExternal,
      )
    ) {
      return
    }

    const quotaFromListPanel =
      'filesListQuota' in listPanel ? listPanel.filesListQuota.value : null

    if (
      !dragData.copyMode &&
      wouldExceedPersonalQuota(
        filteredItems,
        [...listPanel.files.value, ...listPanel.folders.value],
        toType,
        fromType,
        quotaFromListPanel,
      )
    ) {
      await modal.alert({
        message: t(
          'FILESWEBCLIENT/ERROR_CANT_MOVE_FILES_QUOTA_PLURAL',
          {},
          undefined,
          filteredItems.length,
        ),
      })
      return
    }

    triggerFilesReceivedAnim(getReceivedAnimTargetId(zone))

    const params = buildMoveParamsFromDragItems(filteredItems, toType, zone.path)

    try {
      if (dragData.copyMode) {
        await copyMutation.mutateAsync(params)
      } else {
        await moveMutation.mutateAsync(params)
      }

      invalidateFilesList()
    } catch {
      invalidateFilesList()
    }
  }

  function openSelectedItem(): void {
    const selected = listPanel.listCheckedAndSelected.value.find(isSelectableEntry)

    if (!selected) {
      return
    }

    if (selected.kind === 'folder') {
      listPanel.onFolderDblClick(selected.fullPath, new MouseEvent('dblclick'))
      return
    }

    listPanel.onFileDblClick(selected)
  }

  return {
    dragActive,
    copyDragMode,
    pointerHoverTargetId,
    isDragAllowed,
    canItemBeDragged,
    canFolderAcceptDrop,
    canBreadcrumbAcceptDrop,
    canStorageAcceptDrop,
    canStorageRootAcceptDrop,
    canDropZoneAcceptDrop,
    onDragHandlePointerDown,
    registerDropZone,
    unregisterDropZone,
    openSelectedItem,
    getReceivedAnimTargetId,
  }
}

export function useFilesDropZone(
  elementRef: Ref<HTMLElement | null>,
  options: {
    zoneData: MaybeRefOrGetter<FilesDropZoneData>
    disabled?: MaybeRefOrGetter<boolean>
  },
) {
  const dragDrop = inject(filesDragDropKey, null)

  const isDragOver = computed(() => {
    if (!dragDrop?.dragActive.value) {
      return false
    }

    const targetKey = dragDrop.getReceivedAnimTargetId(toValue(options.zoneData))

    return dragDrop.pointerHoverTargetId.value === targetKey
  })

  const showReceivedAnim = computed(() => {
    if (!dragDrop) {
      return false
    }

    const targetKey = dragDrop.getReceivedAnimTargetId(toValue(options.zoneData))

    return isFilesReceivedAnim(targetKey)
  })

  function registerElement(element: HTMLElement): void {
    if (!dragDrop) {
      return
    }

    dragDrop.registerDropZone(element, toValue(options.zoneData), () =>
      toValue(options.disabled) ?? false,
    )
  }

  function unregisterElement(element: HTMLElement): void {
    dragDrop?.unregisterDropZone(element)
  }

  onMounted(() => {
    const element = elementRef.value

    if (element) {
      registerElement(element)
    }
  })

  onUnmounted(() => {
    const element = elementRef.value

    if (element) {
      unregisterElement(element)
    }
  })

  watch(elementRef, (nextElement, previousElement) => {
    if (previousElement) {
      unregisterElement(previousElement)
    }

    if (nextElement) {
      registerElement(nextElement)
    }
  })

  watch(
    () => toValue(options.zoneData),
    () => {
      const element = elementRef.value

      if (element) {
        unregisterElement(element)
        registerElement(element)
      }
    },
  )

  return {
    isDragOver,
    showReceivedAnim,
  }
}
