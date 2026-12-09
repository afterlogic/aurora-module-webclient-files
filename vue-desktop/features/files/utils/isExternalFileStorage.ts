import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import type { FileStorage } from '../types/fileStorage'

const EXTERNAL_FILE_STORAGE_TYPES = new Set<string>([
  FILE_STORAGE_TYPE.GoogleDrive,
  FILE_STORAGE_TYPE.Dropbox,
])

export function isExternalFileStorageType(storageType: string): boolean {
  return EXTERNAL_FILE_STORAGE_TYPES.has(storageType)
}

export function isExternalFileStorage(
  storageType: string,
  storages: readonly FileStorage[],
): boolean {
  if (isExternalFileStorageType(storageType)) {
    return true
  }

  const storage = storages.find((entry) => entry.type === storageType)

  return storage?.isExternal ?? false
}
