import type { FileStorageType } from '../config/fileStorageTypes'
import type { FileStorage } from '../types/fileStorage'

function readString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function readBool(value: unknown, fallback = false): boolean {
  if (value === true || value === 'true' || value === 'True' || value === 1 || value === '1') {
    return true
  }

  if (value === false || value === 'false' || value === 'False' || value === 0 || value === '0') {
    return false
  }

  return fallback
}

export function parseFileStorageEntry(entry: unknown): FileStorage | null {
  if (!entry || typeof entry !== 'object') {
    return null
  }

  const record = entry as Record<string, unknown>
  const type = readString(record.Type)

  if (type === '') {
    return null
  }

  return {
    type: type as FileStorageType,
    displayName: readString(record.DisplayName, type),
    isExternal: readBool(record.IsExternal),
    isDroppable: readBool(record.IsDroppable, true),
    hideInList: readBool(record.HideInList),
  }
}

export function parseFileStoragesResponse(result: unknown): FileStorage[] {
  if (!Array.isArray(result)) {
    return []
  }

  return result
    .map(parseFileStorageEntry)
    .filter((entry): entry is FileStorage => entry != null)
}
