import type { FileFileItem, FileFolderItem } from '../types/fileListItem'

/**
 * Legacy Files APIs (CreatePublicLink, DeletePublicLink, etc.) expect the item
 * display name (`Name` / `fileName()`), not the internal `Id` field.
 */
export function getFileItemApiName(item: FileFileItem | FileFolderItem): string {
  return item.name
}
