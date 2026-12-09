import type { FileFileItem, FileFolderItem } from '../types/fileListItem'
import type { FilesClipboardItem } from '../types/filesClipboardItem'

function getItemName(item: FileFileItem | FileFolderItem): string {
  return item.id !== '' ? item.id : item.name
}

export function toFilesClipboardItem(item: FileFileItem | FileFolderItem): FilesClipboardItem {
  return {
    fromType: item.storageType,
    fromPath: item.path,
    fullPath: item.fullPath,
    name: getItemName(item),
    isFolder: item.kind === 'folder',
    displayName: item.name,
  }
}

export function buildCopyMoveParams(
  items: FilesClipboardItem[],
  toType: string,
  toPath: string,
): {
  FromType: string
  ToType: string
  FromPath: string
  ToPath: string
  Files: Array<{
    FromType: string
    FromPath: string
    Name: string
    IsFolder: boolean
  }>
} {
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
