const PATH_PREFIX = 'p.'
const SEARCH_PREFIX = 's.'

export interface FilesRouteState {
  storage: string
  path: string
  search: string
  pathParts: string[]
}

export interface ParseFilesRouteOptions {
  storages: string[]
  defaultStorage: string
}

function isPathParam(segment: string): boolean {
  return segment.startsWith(PATH_PREFIX)
}

function isSearchParam(segment: string): boolean {
  return segment.startsWith(SEARCH_PREFIX)
}

export function decodeFilesRouteSegment(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

function checkStorageExists(storageId: string, storages: string[]): boolean {
  return storages.length === 0 || storages.includes(storageId)
}

export function parseFilesRoute(
  segments: string[],
  options: ParseFilesRouteOptions,
): FilesRouteState {
  let index = 0
  let storage = options.defaultStorage
  let path = ''
  let search = ''

  if (segments.length === 0) {
    return { storage, path, search, pathParts: [] }
  }

  if (!isPathParam(segments[0] ?? '') && !isSearchParam(segments[0] ?? '')) {
    storage = segments[0] ?? options.defaultStorage
    index = 1
  }

  if (!checkStorageExists(storage, options.storages)) {
    storage = options.defaultStorage
  }

  if (index < segments.length && isPathParam(segments[index] ?? '')) {
    path = (segments[index] ?? '').slice(PATH_PREFIX.length)
    index += 1

    // Backward compatibility for unencoded multi-segment paths like
    // #/files/personal/p.parent/child.
    while (index < segments.length && !isSearchParam(segments[index] ?? '')) {
      const trailingSegment = segments[index] ?? ''

      path = path === '' ? trailingSegment : `${path}/${trailingSegment}`
      index += 1
    }
  }

  if (index < segments.length && isSearchParam(segments[index] ?? '')) {
    search = (segments[index] ?? '').slice(SEARCH_PREFIX.length)
  }

  const pathParts = path !== '' ? path.split(/(?:\/|\$ZIP:)/g).filter((part) => part !== '') : []

  return {
    storage,
    path,
    search,
    pathParts,
  }
}
