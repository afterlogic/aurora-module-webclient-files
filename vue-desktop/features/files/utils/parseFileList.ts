import type { FileStorageType } from '../config/fileStorageTypes'
import type {
  FileFileItem,
  FileFolderItem,
  FileListResult,
  FilePathBreadcrumb,
  FilesQuota,
} from '../types/fileListItem'

import { formatFileDate } from './formatFileDate'
import { formatFileSize } from './formatFileSize'
import { getFileExtension } from './getFileExtension'
import { parseFileActions } from './parseFileActions'
import { parseFileSharesFromExtendedProps } from '@/features/shared-files/utils/parseFileShares'
import { readSharedAccessFlags, readSharedWithMeAccess } from './publicLinkAccess'

function readString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function readNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : fallback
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

function readSharedFlags(extendedProps: Record<string, unknown> | undefined): {
  sharedWithMe: boolean
  sharedWithOthers: boolean
  sharedWithMeAccessReshare: boolean
  sharedWithMeAccessWrite: boolean
} {
  if (!extendedProps) {
    return {
      sharedWithMe: false,
      sharedWithOthers: false,
      sharedWithMeAccessReshare: false,
      sharedWithMeAccessWrite: false,
    }
  }

  const sharedWithMeAccess = readSharedWithMeAccess(extendedProps.SharedWithMeAccess)
  const accessFlags = readSharedAccessFlags(sharedWithMeAccess)
  const shares = parseFileSharesFromExtendedProps(extendedProps)
  const sharedWithOthersFlag =
    extendedProps.SharedWithOthers === true || extendedProps.SharedWithOthers === 'true'

  return {
    sharedWithMe: accessFlags.sharedWithMe,
    sharedWithMeAccessReshare: accessFlags.sharedWithMeAccessReshare,
    sharedWithMeAccessWrite: accessFlags.sharedWithMeAccessWrite,
    sharedWithOthers: sharedWithOthersFlag || shares.length > 0,
  }
}

function readTrashOriginalPath(extendedProps: Record<string, unknown> | undefined): string {
  if (!extendedProps) {
    return ''
  }

  return typeof extendedProps.TrashOriginalPath === 'string'
    ? extendedProps.TrashOriginalPath
    : ''
}

function readExtendedLinkProps(extendedProps: Record<string, unknown> | undefined): {
  publicLink: string
  passwordForSharing: string
  initializationVector: string
  paranoidKey: string
  isSecure: boolean
} {
  if (!extendedProps) {
    return {
      publicLink: '',
      passwordForSharing: '',
      initializationVector: '',
      paranoidKey: '',
      isSecure: false,
    }
  }

  const paranoidKey =
    typeof extendedProps.ParanoidKey === 'string'
      ? extendedProps.ParanoidKey
      : typeof extendedProps.ParanoidKeyShared === 'string'
        ? extendedProps.ParanoidKeyShared
        : ''

  return {
    publicLink: typeof extendedProps.PublicLink === 'string' ? extendedProps.PublicLink : '',
    passwordForSharing:
      typeof extendedProps.PasswordForSharing === 'string'
        ? extendedProps.PasswordForSharing
        : '',
    initializationVector:
      typeof extendedProps.InitializationVector === 'string'
        ? extendedProps.InitializationVector
        : '',
    paranoidKey,
    isSecure: extendedProps?.InitializationVector != null,
  }
}

function parseFolderItem(data: Record<string, unknown>): FileFolderItem {
  const lastModified = readNumber(data.LastModified)
  const extendedProps =
    data.ExtendedProps && typeof data.ExtendedProps === 'object'
      ? (data.ExtendedProps as Record<string, unknown>)
      : undefined
  const sharedFlags = readSharedFlags(extendedProps)
  const linkProps = readExtendedLinkProps(extendedProps)
  const shares = parseFileSharesFromExtendedProps(extendedProps)

  return {
    kind: 'folder',
    selectionKey: readString(data.FullPath) || readString(data.Id) || readString(data.Name),
    id: readString(data.Id),
    name: readString(data.Name),
    path: readString(data.Path),
    fullPath: readString(data.FullPath),
    storageType: readString(data.Type) as FileStorageType,
    lastModified,
    lastModifiedLabel: formatFileDate(lastModified),
    isFavorite: readBool(data.IsFavorite),
    isPublished: readBool(data.Published) || linkProps.publicLink !== '',
    sharedWithMe: sharedFlags.sharedWithMe,
    sharedWithOthers: sharedFlags.sharedWithOthers,
    sharedWithMeAccessReshare: sharedFlags.sharedWithMeAccessReshare,
    sharedWithMeAccessWrite: sharedFlags.sharedWithMeAccessWrite,
    ownerName: readString(data.Owner),
    shares,
    publicLink: linkProps.publicLink,
    passwordForSharing: linkProps.passwordForSharing,
    initializationVector: linkProps.initializationVector,
    paranoidKey: linkProps.paranoidKey,
    isSecure: linkProps.isSecure,
    trashOriginalPath: readTrashOriginalPath(extendedProps),
  }
}

function parseFileItem(data: Record<string, unknown>): FileFileItem {
  const name = readString(data.Name)
  const lastModified = readNumber(data.LastModified)
  const size = readNumber(data.Size)
  const extendedProps =
    data.ExtendedProps && typeof data.ExtendedProps === 'object'
      ? (data.ExtendedProps as Record<string, unknown>)
      : undefined
  const sharedFlags = readSharedFlags(extendedProps)
  const linkProps = readExtendedLinkProps(extendedProps)
  const shares = parseFileSharesFromExtendedProps(extendedProps)

  return {
    kind: 'file',
    selectionKey: readString(data.FullPath) || readString(data.Id) || name,
    id: readString(data.Id),
    name,
    path: readString(data.Path),
    fullPath: readString(data.FullPath),
    storageType: readString(data.Type) as FileStorageType,
    size,
    sizeLabel: formatFileSize(size),
    lastModified,
    lastModifiedLabel: formatFileDate(lastModified),
    extension: getFileExtension(name),
    contentType: readString(data.ContentType),
    content: readString(data.Content),
    thumbnailUrl: readString(data.ThumbnailUrl),
    isLink: readBool(data.IsLink),
    linkUrl: readString(data.LinkUrl),
    linkType: readString(data.LinkType),
    oembedHtml: readString(data.OembedHtml),
    isFavorite: readBool(data.IsFavorite),
    isPublished: readBool(data.Published) || linkProps.publicLink !== '',
    sharedWithMe: sharedFlags.sharedWithMe,
    sharedWithOthers: sharedFlags.sharedWithOthers,
    sharedWithMeAccessReshare: sharedFlags.sharedWithMeAccessReshare,
    isEncrypted: linkProps.initializationVector !== '',
    ownerName: readString(data.Owner),
    shares,
    publicLink: linkProps.publicLink,
    passwordForSharing: linkProps.passwordForSharing,
    initializationVector: linkProps.initializationVector,
    paranoidKey: linkProps.paranoidKey,
    isSecure: linkProps.isSecure,
    trashOriginalPath: readTrashOriginalPath(extendedProps),
    hash: readString(data.Hash),
    actions: parseFileActions(data.Actions),
  }
}

function parseBreadcrumbItem(data: Record<string, unknown>): FilePathBreadcrumb | null {
  const name = readString(data.Name)

  if (name === '') {
    return null
  }

  const extendedProps =
    data.ExtendedProps && typeof data.ExtendedProps === 'object'
      ? (data.ExtendedProps as Record<string, unknown>)
      : undefined
  const sharedFlags = readSharedFlags(extendedProps)

  return {
    name,
    path: readString(data.Path),
    fullPath: readString(data.FullPath),
    storageType: readString(data.Type) as FilePathBreadcrumb['storageType'],
    sharedWithMe: sharedFlags.sharedWithMe,
    sharedWithMeAccessReshare: sharedFlags.sharedWithMeAccessReshare,
    sharedWithMeAccessWrite: sharedFlags.sharedWithMeAccessWrite,
  }
}

function parseQuota(data: unknown): FilesQuota | null {
  if (!data || typeof data !== 'object') {
    return null
  }

  const record = data as Record<string, unknown>

  return {
    used: readNumber(record.Used),
    limit: readNumber(record.Limit),
  }
}

export function parseCreatedFileItem(result: unknown): FileFileItem | null {
  if (!result || typeof result !== 'object') {
    return null
  }

  return parseFileItem(result as Record<string, unknown>)
}

export function parseFileListResponse(result: unknown): FileListResult {
  if (!result || typeof result !== 'object') {
    return { folders: [], files: [], breadcrumbs: [], quota: null }
  }

  const record = result as Record<string, unknown>
  const items = Array.isArray(record.Items) ? record.Items : []
  const folders: FileFolderItem[] = []
  const files: FileFileItem[] = []

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      continue
    }

    const entry = item as Record<string, unknown>

    if (entry.IsFolder === true) {
      folders.push(parseFolderItem(entry))
    } else {
      files.push(parseFileItem(entry))
    }
  }

  const breadcrumbs = Array.isArray(record.Path)
    ? record.Path
        .map((entry) =>
          entry && typeof entry === 'object'
            ? parseBreadcrumbItem(entry as Record<string, unknown>)
            : null,
        )
        .filter((entry): entry is FilePathBreadcrumb => entry != null)
        .reverse()
    : []

  const pathAccess = readSharedWithMeAccess(record.Access)

  if (pathAccess != null && breadcrumbs.length > 0) {
    const lastBreadcrumb = breadcrumbs[breadcrumbs.length - 1]

    if (lastBreadcrumb && !lastBreadcrumb.sharedWithMe) {
      const accessFlags = readSharedAccessFlags(pathAccess)

      lastBreadcrumb.sharedWithMe = accessFlags.sharedWithMe
      lastBreadcrumb.sharedWithMeAccessReshare = accessFlags.sharedWithMeAccessReshare
      lastBreadcrumb.sharedWithMeAccessWrite = accessFlags.sharedWithMeAccessWrite
    }
  }

  return {
    folders,
    files,
    breadcrumbs,
    quota: parseQuota(record.Quota),
  }
}
