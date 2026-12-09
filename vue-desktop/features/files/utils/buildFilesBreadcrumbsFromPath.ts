import type { FileStorageType } from '../config/fileStorageTypes'
import type { FilePathBreadcrumb } from '../types/fileListItem'

function splitPathParts(path: string): string[] {
  return path.split(/(?:\/|\$ZIP:)/g).filter((part) => part !== '')
}

export function buildFilesBreadcrumbsFromPath(
  storageType: FileStorageType,
  path: string,
): FilePathBreadcrumb[] {
  if (path === '') {
    return []
  }

  const pathParts = splitPathParts(path)

  if (pathParts.length === 0) {
    return []
  }

  const breadcrumbs: FilePathBreadcrumb[] = []
  let remainingPath = path

  for (const part of [...pathParts].reverse()) {
    const partIndex = remainingPath.lastIndexOf(part)

    if (partIndex === -1) {
      continue
    }

    breadcrumbs.unshift({
      name: part,
      path: '',
      fullPath: remainingPath,
      storageType,
      sharedWithMe: false,
      sharedWithMeAccessReshare: false,
      sharedWithMeAccessWrite: false,
    })

    remainingPath = remainingPath.substring(0, partIndex)
  }

  return breadcrumbs
}
