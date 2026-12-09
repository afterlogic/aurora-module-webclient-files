import type { FileStorageType } from '../config/fileStorageTypes'
import type { FileShareApiEntry } from '@/features/shared-files/types/fileShare'

export interface FilePathBreadcrumb {
  name: string
  path: string
  fullPath: string
  storageType: FileStorageType
  sharedWithMe: boolean
  sharedWithMeAccessReshare: boolean
  sharedWithMeAccessWrite: boolean
}

import type { FileActions } from '../utils/parseFileActions'

export interface FileFolderItem {
  kind: 'folder'
  selectionKey: string
  id: string
  name: string
  path: string
  fullPath: string
  storageType: FileStorageType
  lastModified: number
  lastModifiedLabel: string
  isFavorite: boolean
  isPublished: boolean
  sharedWithMe: boolean
  sharedWithOthers: boolean
  sharedWithMeAccessReshare: boolean
  sharedWithMeAccessWrite: boolean
  ownerName: string
  shares: FileShareApiEntry[]
  publicLink: string
  passwordForSharing: string
  initializationVector: string
  paranoidKey: string
  isSecure: boolean
  trashOriginalPath: string
  uploadingFilesCount?: number
  uploadedFilesCount?: number
}

export interface FileFileItem {
  kind: 'file'
  selectionKey: string
  id: string
  name: string
  path: string
  fullPath: string
  storageType: FileStorageType
  size: number
  sizeLabel: string
  lastModified: number
  lastModifiedLabel: string
  extension: string
  contentType: string
  content: string
  thumbnailUrl: string
  isLink: boolean
  linkUrl: string
  linkType: string
  oembedHtml: string
  isFavorite: boolean
  isPublished: boolean
  sharedWithMe: boolean
  sharedWithOthers: boolean
  sharedWithMeAccessReshare: boolean
  isEncrypted: boolean
  ownerName: string
  shares: FileShareApiEntry[]
  publicLink: string
  passwordForSharing: string
  initializationVector: string
  paranoidKey: string
  isSecure: boolean
  trashOriginalPath: string
  hash: string
  actions: FileActions
}

export interface FileUploadItem {
  kind: 'upload'
  selectionKey: string
  uploadUid: string
  name: string
  size: number
  sizeLabel: string
  extension: string
  uploaded: boolean
  uploadError: boolean
  statusText: string
  progressPercent: number
  visibleProgress: boolean
}

export type FileListEntry = FileFolderItem | FileFileItem | FileUploadItem

export interface FilesQuota {
  used: number
  limit: number
}

export interface FileListResult {
  folders: FileFolderItem[]
  files: FileFileItem[]
  breadcrumbs: FilePathBreadcrumb[]
  quota: FilesQuota | null
}
