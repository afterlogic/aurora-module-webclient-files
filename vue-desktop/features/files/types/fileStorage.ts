import type { FileStorageType } from '../config/fileStorageTypes'

export interface FileStorage {
  type: FileStorageType
  displayName: string
  isExternal: boolean
  isDroppable: boolean
  hideInList: boolean
}
