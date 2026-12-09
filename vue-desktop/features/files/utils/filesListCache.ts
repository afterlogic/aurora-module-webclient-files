import type { QueryClient } from '@tanstack/vue-query'

import type { FileShareApiEntry } from '@/features/shared-files/types/fileShare'

import type { DeleteItemParams, DeleteItemsParams } from '../queries/deleteItems.mutation'
import type { FileFileItem, FileFolderItem, FileListResult } from '../types/fileListItem'
import { parseFileListResponse } from './parseFileList'

export const FILES_DELETE_ANIMATION_MS = 750

interface FilesListQuerySnapshot {
  queryKey: readonly unknown[]
  data: unknown
}

function readItemName(entry: Record<string, unknown>): string {
  const id = entry.Id

  if (typeof id === 'string' && id !== '') {
    return id
  }

  const name = entry.Name

  return typeof name === 'string' ? name : ''
}

function matchesDeleteItem(
  entry: Record<string, unknown>,
  item: DeleteItemParams,
): boolean {
  return readItemName(entry) === item.Name && (entry.IsFolder === true) === item.IsFolder
}

function removeItemsFromRawListData(
  current: Record<string, unknown>,
  itemsToRemove: DeleteItemParams[],
): Record<string, unknown> | null {
  if (!Array.isArray(current.Items)) {
    return null
  }

  const nextItems = current.Items.filter((entry) => {
    if (!entry || typeof entry !== 'object') {
      return true
    }

    return !itemsToRemove.some((item) =>
      matchesDeleteItem(entry as Record<string, unknown>, item),
    )
  })

  if (nextItems.length === current.Items.length) {
    return null
  }

  return {
    ...current,
    Items: nextItems,
  }
}

function removeItemsFromParsedListData(
  current: FileListResult,
  itemsToRemove: DeleteItemParams[],
): FileListResult | null {
  const folderNames = new Set(
    itemsToRemove.filter((item) => item.IsFolder).map((item) => item.Name),
  )
  const fileNames = new Set(
    itemsToRemove.filter((item) => !item.IsFolder).map((item) => item.Name),
  )

  const nextFolders = current.folders.filter((folder) => {
    const name = folder.id !== '' ? folder.id : folder.name

    return !folderNames.has(name)
  })
  const nextFiles = current.files.filter((file) => {
    const name = file.id !== '' ? file.id : file.name

    return !fileNames.has(name)
  })

  if (
    nextFolders.length === current.folders.length &&
    nextFiles.length === current.files.length
  ) {
    return null
  }

  return {
    ...current,
    folders: nextFolders,
    files: nextFiles,
  }
}

function queryMatchesDeleteParams(
  queryKey: readonly unknown[],
  params: DeleteItemsParams,
): boolean {
  const queryParams = queryKey[2]

  if (!queryParams || typeof queryParams !== 'object') {
    return false
  }

  const record = queryParams as Record<string, unknown>

  return record.Type === params.Type && record.Path === params.Path
}

function queryMatchesTrashStorage(queryKey: readonly unknown[]): boolean {
  const queryParams = queryKey[2]

  if (!queryParams || typeof queryParams !== 'object') {
    return false
  }

  return (queryParams as Record<string, unknown>).Type === 'trash'
}

function removeRestoredItemsFromRawListData(
  current: Record<string, unknown>,
  itemIds: Set<string>,
): Record<string, unknown> | null {
  if (!Array.isArray(current.Items)) {
    return null
  }

  const nextItems = current.Items.filter((entry) => {
    if (!entry || typeof entry !== 'object') {
      return true
    }

    return !itemIds.has(readItemName(entry as Record<string, unknown>))
  })

  if (nextItems.length === current.Items.length) {
    return null
  }

  return {
    ...current,
    Items: nextItems,
  }
}

function removeRestoredItemsFromParsedListData(
  current: FileListResult,
  itemIds: Set<string>,
): FileListResult | null {
  const nextFolders = current.folders.filter((folder) => {
    const name = folder.id !== '' ? folder.id : folder.name

    return !itemIds.has(name)
  })
  const nextFiles = current.files.filter((file) => {
    const name = file.id !== '' ? file.id : file.name

    return !itemIds.has(name)
  })

  if (
    nextFolders.length === current.folders.length &&
    nextFiles.length === current.files.length
  ) {
    return null
  }

  return {
    ...current,
    folders: nextFolders,
    files: nextFiles,
  }
}

export function snapshotFilesListQueries(queryClient: QueryClient): FilesListQuerySnapshot[] {
  return queryClient
    .getQueryCache()
    .findAll({ queryKey: ['Files', 'GetFiles'] })
    .map((query) => ({
      queryKey: query.queryKey,
      data: query.state.data,
    }))
}

export function restoreFilesListQueries(
  queryClient: QueryClient,
  snapshots: FilesListQuerySnapshot[],
): void {
  for (const snapshot of snapshots) {
    queryClient.setQueryData(snapshot.queryKey, snapshot.data)
  }
}

export function removeItemsFromFilesListQueries(
  queryClient: QueryClient,
  params: DeleteItemsParams,
): void {
  if (params.Items.length === 0) {
    return
  }

  for (const query of queryClient.getQueryCache().findAll({ queryKey: ['Files', 'GetFiles'] })) {
    if (!queryMatchesDeleteParams(query.queryKey, params)) {
      continue
    }

    queryClient.setQueryData(query.queryKey, (current: unknown) => {
      if (!current || typeof current !== 'object') {
        return current
      }

      const record = current as Record<string, unknown>
      const rawNext = removeItemsFromRawListData(record, params.Items)

      if (rawNext != null) {
        return rawNext
      }

      const parsedNext = removeItemsFromParsedListData(
        parseFileListResponse(current),
        params.Items,
      )

      return parsedNext ?? current
    })
  }
}

export function removeRestoredItemsFromFilesListQueries(
  queryClient: QueryClient,
  itemIds: string[],
): void {
  if (itemIds.length === 0) {
    return
  }

  const itemIdSet = new Set(itemIds)

  for (const query of queryClient.getQueryCache().findAll({ queryKey: ['Files', 'GetFiles'] })) {
    if (!queryMatchesTrashStorage(query.queryKey)) {
      continue
    }

    queryClient.setQueryData(query.queryKey, (current: unknown) => {
      if (!current || typeof current !== 'object') {
        return current
      }

      const record = current as Record<string, unknown>
      const rawNext = removeRestoredItemsFromRawListData(record, itemIdSet)

      if (rawNext != null) {
        return rawNext
      }

      const parsedNext = removeRestoredItemsFromParsedListData(
        parseFileListResponse(current),
        itemIdSet,
      )

      return parsedNext ?? current
    })
  }
}

export function scheduleFilesListRemoval(
  queryClient: QueryClient,
  params: DeleteItemsParams,
): ReturnType<typeof setTimeout> {
  return setTimeout(() => {
    removeItemsFromFilesListQueries(queryClient, params)
  }, FILES_DELETE_ANIMATION_MS)
}

export function scheduleRestoredItemsRemoval(
  queryClient: QueryClient,
  itemIds: string[],
): ReturnType<typeof setTimeout> {
  return setTimeout(() => {
    removeRestoredItemsFromFilesListQueries(queryClient, itemIds)
  }, FILES_DELETE_ANIMATION_MS)
}

export interface UpdateFileListItemCacheParams {
  Type: string
  Path: string
  Name: string
  IsFolder?: boolean
  isPublished?: boolean
  publicLink?: string
  passwordForSharing?: string
  sharedWithOthers?: boolean
  shares?: FileShareApiEntry[]
}

function matchesFileListItem(
  entry: Record<string, unknown>,
  params: Pick<UpdateFileListItemCacheParams, 'Name' | 'IsFolder'>,
): boolean {
  const entryName = readItemName(entry)
  const nameMatches = entryName === params.Name || entry.Name === params.Name

  if (!nameMatches) {
    return false
  }

  if (params.IsFolder === undefined) {
    return true
  }

  return (entry.IsFolder === true) === params.IsFolder
}

function patchRawFileListItem(
  entry: Record<string, unknown>,
  params: UpdateFileListItemCacheParams,
): Record<string, unknown> {
  const extendedProps =
    entry.ExtendedProps && typeof entry.ExtendedProps === 'object'
      ? { ...(entry.ExtendedProps as Record<string, unknown>) }
      : {}

  if (params.publicLink !== undefined) {
    extendedProps.PublicLink = params.publicLink
  }

  if (params.passwordForSharing !== undefined) {
    extendedProps.PasswordForSharing = params.passwordForSharing
  }

  if (params.shares !== undefined) {
    extendedProps.Shares = params.shares
  }

  const next: Record<string, unknown> = {
    ...entry,
    ExtendedProps: extendedProps,
  }

  if (params.isPublished !== undefined) {
    next.Published = params.isPublished
  }

  return next
}

function patchParsedFileListItem<T extends FileFolderItem | FileFileItem>(
  item: T,
  params: UpdateFileListItemCacheParams,
): T {
  const itemName = item.id !== '' ? item.id : item.name

  if (itemName !== params.Name) {
    return item
  }

  return {
    ...item,
    ...(params.isPublished !== undefined ? { isPublished: params.isPublished } : {}),
    ...(params.publicLink !== undefined ? { publicLink: params.publicLink } : {}),
    ...(params.passwordForSharing !== undefined
      ? { passwordForSharing: params.passwordForSharing }
      : {}),
    ...(params.sharedWithOthers !== undefined ? { sharedWithOthers: params.sharedWithOthers } : {}),
    ...(params.shares !== undefined ? { shares: params.shares } : {}),
  }
}

function patchParsedFileListData(
  current: FileListResult,
  params: UpdateFileListItemCacheParams,
): FileListResult | null {
  let changed = false

  const folders = current.folders.map((folder) => {
    const next = patchParsedFileListItem(folder, params)

    if (next !== folder) {
      changed = true
    }

    return next
  })

  const files = current.files.map((file) => {
    const next = patchParsedFileListItem(file, params)

    if (next !== file) {
      changed = true
    }

    return next
  })

  if (!changed) {
    return null
  }

  return {
    ...current,
    folders,
    files,
  }
}

function patchRawFileListData(
  current: Record<string, unknown>,
  params: UpdateFileListItemCacheParams,
): Record<string, unknown> | null {
  if (!Array.isArray(current.Items)) {
    return null
  }

  let changed = false

  const nextItems = current.Items.map((entry) => {
    if (!entry || typeof entry !== 'object') {
      return entry
    }

    const record = entry as Record<string, unknown>

    if (!matchesFileListItem(record, params)) {
      return entry
    }

    changed = true

    return patchRawFileListItem(record, params)
  })

  if (!changed) {
    return null
  }

  return {
    ...current,
    Items: nextItems,
  }
}

function queryMatchesFileListLocation(
  queryKey: readonly unknown[],
  params: Pick<UpdateFileListItemCacheParams, 'Type' | 'Path'>,
): boolean {
  const queryParams = queryKey[2]

  if (!queryParams || typeof queryParams !== 'object') {
    return false
  }

  const record = queryParams as Record<string, unknown>

  return record.Type === params.Type && record.Path === params.Path
}

export function updateFileListItemInFilesListQueries(
  queryClient: QueryClient,
  params: UpdateFileListItemCacheParams,
): void {
  for (const query of queryClient.getQueryCache().findAll({ queryKey: ['Files', 'GetFiles'] })) {
    if (!queryMatchesFileListLocation(query.queryKey, params)) {
      continue
    }

    queryClient.setQueryData(query.queryKey, (current: unknown) => {
      if (!current || typeof current !== 'object') {
        return current
      }

      const record = current as Record<string, unknown>
      const rawNext = patchRawFileListData(record, params)

      if (rawNext != null) {
        return rawNext
      }

      const parsedNext = patchParsedFileListData(parseFileListResponse(current), params)

      return parsedNext ?? current
    })
  }
}
