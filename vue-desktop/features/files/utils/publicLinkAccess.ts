import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { isExternalFileStorageType } from './isExternalFileStorage'
import { SHARED_FILE_ACCESS } from '../config/sharedFileAccess'
import type {
  FileFileItem,
  FileFolderItem,
  FileListEntry,
  FilePathBreadcrumb,
} from '../types/fileListItem'

function readSharedWithMeAccess(value: unknown): number | null {
  if (value == null || value === '' || value === false) {
    return null
  }

  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : null
}

function readSharedAccessFlags(sharedWithMeAccess: number | null): {
  sharedWithMe: boolean
  sharedWithMeAccessReshare: boolean
  sharedWithMeAccessWrite: boolean
} {
  if (sharedWithMeAccess == null || sharedWithMeAccess === SHARED_FILE_ACCESS.NoAccess) {
    return {
      sharedWithMe: false,
      sharedWithMeAccessReshare: false,
      sharedWithMeAccessWrite: false,
    }
  }

  const isWrite = sharedWithMeAccess === SHARED_FILE_ACCESS.Write
  const isReshare = sharedWithMeAccess === SHARED_FILE_ACCESS.Reshare
  const isRead = sharedWithMeAccess === SHARED_FILE_ACCESS.Read

  return {
    sharedWithMe: isWrite || isReshare || isRead,
    sharedWithMeAccessReshare: isReshare,
    sharedWithMeAccessWrite: isWrite || isReshare,
  }
}

export function findSharedParentFolder(
  breadcrumbs: FilePathBreadcrumb[],
): FilePathBreadcrumb | null {
  return breadcrumbs.find((item) => item.sharedWithMe) ?? null
}

export function areSelectedShareFilesReady(entries: FileListEntry[]): boolean {
  return entries.every((entry) => entry.kind !== 'upload' || entry.uploaded)
}

export function isPublicLinkAllowed(options: {
  isZipFolder: boolean
  storageType: string
  allSelectedFilesReady: boolean
  selectedEntries: Array<FileFileItem | FileFolderItem>
  breadcrumbs: FilePathBreadcrumb[]
}): boolean {
  const {
    isZipFolder,
    storageType,
    allSelectedFilesReady,
    selectedEntries,
    breadcrumbs,
  } = options

  if (
    isZipFolder ||
    isExternalFileStorageType(storageType) ||
    !allSelectedFilesReady ||
    selectedEntries.length !== 1
  ) {
    return false
  }

  const selectedItem = selectedEntries[0]

  if (!selectedItem) {
    return false
  }

  if (selectedItem.kind === 'file' && selectedItem.isLink) {
    return false
  }

  const sharedParentFolder = findSharedParentFolder(breadcrumbs)

  if (
    sharedParentFolder &&
    !sharedParentFolder.sharedWithMeAccessReshare &&
    !selectedItem.sharedWithMeAccessReshare
  ) {
    return false
  }

  if (selectedItem.kind === 'folder' && storageType === FILE_STORAGE_TYPE.Encrypted) {
    return false
  }

  if (selectedItem.sharedWithMe && !selectedItem.sharedWithMeAccessReshare) {
    return false
  }

  return true
}

export function isSecureShareAllowed(options: {
  isZipFolder: boolean
  allSelectedFilesReady: boolean
  selectedEntries: Array<FileFileItem | FileFolderItem>
  breadcrumbs: FilePathBreadcrumb[]
}): boolean {
  const { isZipFolder, allSelectedFilesReady, selectedEntries, breadcrumbs } = options

  if (isZipFolder || !allSelectedFilesReady || selectedEntries.length !== 1) {
    return false
  }

  const selectedItem = selectedEntries[0]

  if (!selectedItem) {
    return false
  }

  if (selectedItem.kind === 'file' && selectedItem.isLink) {
    return false
  }

  const sharedParentFolder = findSharedParentFolder(breadcrumbs)

  if (sharedParentFolder && !sharedParentFolder.sharedWithMeAccessReshare) {
    return false
  }

  if (selectedItem.sharedWithMe && !selectedItem.sharedWithMeAccessReshare) {
    return false
  }

  return true
}

export function shouldUseOpenPgpSharePopup(
  storageType: string,
  item: FileFileItem | FileFolderItem,
): boolean {
  return (
    storageType === FILE_STORAGE_TYPE.Personal ||
    storageType === FILE_STORAGE_TYPE.Corporate ||
    (storageType === FILE_STORAGE_TYPE.Encrypted && item.kind === 'file')
  )
}

export { readSharedWithMeAccess, readSharedAccessFlags }
