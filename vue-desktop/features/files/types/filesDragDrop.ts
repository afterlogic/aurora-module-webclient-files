export interface FilesDragItemPayload {
  fromType: string
  fromPath: string
  fullPath: string
  name: string
  isFolder: boolean
}

export interface FilesDragData {
  items: FilesDragItemPayload[]
  copyMode: boolean
}

export type FilesDropZoneType = 'storage' | 'storage-root' | 'breadcrumb' | 'folder'

export interface FilesDropZoneData {
  type: FilesDropZoneType
  storageType: string
  path: string
}

export const FILES_INTERNAL_DRAG_MIME = 'application/x-aurora-files'
