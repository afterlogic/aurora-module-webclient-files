import { FilesSortField, type FilesSortFieldValue, type FilesSortOrderValue } from '../config/sortTypes'
import type { FileFileItem, FileFolderItem } from '../types/fileListItem'

function compareNames(left: string, right: string): number {
  if (left === right) {
    return 0
  }

  return left < right ? -1 : 1
}

function sortFolders(
  folders: FileFolderItem[],
  sortBy: FilesSortFieldValue,
  sortOrder: FilesSortOrderValue,
): FileFolderItem[] {
  const sorted = [...folders]

  sorted.sort((left, right) => {
    let sortValue = 0

    switch (sortBy) {
      case FilesSortField.Modified:
        sortValue =
          left.lastModified === right.lastModified
            ? 0
            : left.lastModified < right.lastModified
              ? -1
              : 1
        break
      case FilesSortField.Size:
      case FilesSortField.Filename:
      default:
        sortValue = compareNames(left.name, right.name)
        break
    }

    if (sortBy !== FilesSortField.Size) {
      sortValue *= sortOrder === 'Desc' ? -1 : 1
    }

    return sortValue
  })

  return sorted
}

function sortFiles(
  files: FileFileItem[],
  sortBy: FilesSortFieldValue,
  sortOrder: FilesSortOrderValue,
): FileFileItem[] {
  const sorted = [...files]

  sorted.sort((left, right) => {
    let sortValue = 0

    switch (sortBy) {
      case FilesSortField.Size:
        sortValue = left.size === right.size ? 0 : left.size < right.size ? -1 : 1
        break
      case FilesSortField.Modified:
        sortValue =
          left.lastModified === right.lastModified
            ? 0
            : left.lastModified < right.lastModified
              ? -1
              : 1
        break
      case FilesSortField.Filename:
      default:
        sortValue = compareNames(left.name, right.name)
        break
    }

    return sortValue * (sortOrder === 'Desc' ? -1 : 1)
  })

  return sorted
}

export function sortFileListItems<T extends { folders: FileFolderItem[]; files: FileFileItem[] }>(
  items: T,
  sortBy: FilesSortFieldValue,
  sortOrder: FilesSortOrderValue,
): T {
  return {
    ...items,
    folders: sortFolders(items.folders, sortBy, sortOrder),
    files: sortFiles(items.files, sortBy, sortOrder),
  }
}
