import type { CopyMoveItemsParams } from '../queries/copyMoveItems.mutation'
import type { FileFileItem, FileFolderItem } from '../types/fileListItem'
import type { FilesDragItemPayload } from '../types/filesDragDrop'
import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'

function getItemName(item: FileFileItem | FileFolderItem): string {
  return item.id !== '' ? item.id : item.name
}

export function normalizeFilesPath(path: string): string {
  return path.replace(/^\/+/, '').replace(/\/+$/, '')
}

function getFolderFullPath(item: Pick<FilesDragItemPayload, 'fromPath' | 'name' | 'fullPath'>): string {
  if (item.fullPath !== '') {
    return normalizeFilesPath(item.fullPath)
  }

  if (item.fromPath === '') {
    return normalizeFilesPath(item.name)
  }

  return normalizeFilesPath(`${item.fromPath}/${item.name}`)
}

export function isFolderMovedIntoItselfOrChild(
  item: Pick<FilesDragItemPayload, 'fromPath' | 'name' | 'fullPath' | 'isFolder'>,
  toPath: string,
): boolean {
  if (!item.isFolder) {
    return false
  }

  const folderPath = getFolderFullPath(item)

  if (folderPath === '') {
    return false
  }

  const targetPath = normalizeFilesPath(toPath)

  return targetPath === folderPath || targetPath.startsWith(`${folderPath}/`)
}

export function toFilesDragItem(item: FileFileItem | FileFolderItem): FilesDragItemPayload {
  return {
    fromType: item.storageType,
    fromPath: item.path,
    fullPath: item.fullPath,
    name: getItemName(item),
    isFolder: item.kind === 'folder',
  }
}

export function buildMoveParamsFromDragItems(
  items: FilesDragItemPayload[],
  toType: string,
  toPath: string,
): CopyMoveItemsParams {
  let fromType = items[0]?.fromType ?? ''
  let fromPath = items[0]?.fromPath ?? ''
  const allSameSource = items.every(
    (item) => item.fromType === fromType && item.fromPath === fromPath,
  )

  if (!allSameSource) {
    fromType = ''
    fromPath = ''
  }

  return {
    FromType: fromType,
    ToType: toType,
    FromPath: fromPath,
    ToPath: toPath,
    Files: items.map((item) => ({
      FromType: item.fromType,
      FromPath: item.fromPath,
      Name: item.name,
      IsFolder: item.isFolder,
    })),
  }
}

export function filterFolderIntoItselfItems<
  T extends Pick<FilesDragItemPayload, 'fromPath' | 'name' | 'fullPath' | 'isFolder'>,
>(items: T[], toPath: string): T[] {
  return items.filter((item) => !isFolderMovedIntoItselfOrChild(item, toPath))
}

export interface MoveQuotaState {
  used: number
  limit: number
}

export function wouldExceedPersonalQuota(
  items: FilesDragItemPayload[],
  allItems: Array<FileFileItem | FileFolderItem>,
  toType: string,
  fromType: string,
  quota: MoveQuotaState | null,
): boolean {
  if (toType !== FILE_STORAGE_TYPE.Personal || fromType === FILE_STORAGE_TYPE.Personal) {
    return false
  }

  if (!quota || quota.limit <= 0) {
    return false
  }

  let used = quota.used

  for (const dragItem of items) {
    if (dragItem.isFolder) {
      continue
    }

    const file = allItems.find(
      (entry) =>
        entry.kind === 'file' &&
        entry.storageType === dragItem.fromType &&
        entry.path === dragItem.fromPath &&
        getItemName(entry) === dragItem.name,
    )

    if (!file || file.kind !== 'file') {
      continue
    }

    if (used + file.size > quota.limit) {
      return true
    }

    used += file.size
  }

  return false
}

export function canMoveBetweenStorages(
  fromType: string,
  toType: string,
  fromIsExternal: boolean,
  toIsExternal: boolean,
): boolean {
  if (fromType === toType) {
    return true
  }

  return !fromIsExternal && !toIsExternal && toType !== FILE_STORAGE_TYPE.Shared
}
