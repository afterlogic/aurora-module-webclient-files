const FILES_MODULE_SEGMENT = 'files'
const PATH_PREFIX = 'p.'

function normalizeHash(hash: string): string {
  return hash.replace(/^#\/?/, '')
}

function decodeHashSegment(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

export function parsePublicFilesPathFromHash(hash: string): string {
  const normalized = normalizeHash(hash)
  const segments = normalized.split('/').filter((segment) => segment.length > 0)

  if (segments[0] !== FILES_MODULE_SEGMENT) {
    return ''
  }

  const pathSegment = segments[1]

  if (pathSegment == null) {
    return ''
  }

  const decodedPathSegment = decodeHashSegment(pathSegment)

  if (!decodedPathSegment.startsWith(PATH_PREFIX)) {
    return ''
  }

  let path = decodedPathSegment.slice(PATH_PREFIX.length)

  // Backward compatibility for unencoded multi-segment hashes like
  // #files/p.browser-test-folder/nested-subfolder.
  if (segments.length > 2) {
    const trailingSegments = segments.slice(2).map(decodeHashSegment)

    path = [path, ...trailingSegments].join('/')
  }

  return path
}

export function buildPublicFilesHash(path: string): string {
  if (path === '') {
    return ''
  }

  const pathSegment = `${PATH_PREFIX}${path}`

  return `#${[FILES_MODULE_SEGMENT, pathSegment].map(encodeURIComponent).join('/')}`
}

export function clearPublicFilesHash(): void {
  if (window.location.hash === '') {
    return
  }

  const baseUrl = `${window.location.pathname}${window.location.search}`

  window.history.replaceState(window.history.state, '', baseUrl)
}

export function setPublicFilesHash(path: string): void {
  if (path === '') {
    clearPublicFilesHash()
    return
  }

  const nextHash = buildPublicFilesHash(path)

  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash
  }
}

export function getLastPublicFilesPathSegment(path: string): string {
  const segments = path.split('/').filter((segment) => segment.length > 0)

  return segments.length > 0 ? segments[segments.length - 1]! : ''
}
