export interface BuildFilesRouteOptions {
  storage?: string
  path?: string
  search?: string
}

export function buildFilesRouteSegments(options: BuildFilesRouteOptions = {}): string[] {
  const segments = ['files']

  if (options.storage && options.storage !== '') {
    segments.push(options.storage)
  }

  if (options.path && options.path !== '') {
    segments.push(`p.${options.path}`)
  }

  if (options.search && options.search !== '') {
    segments.push(`s.${options.search}`)
  }

  return segments
}

function encodeRouteSegment(segment: string): string {
  return encodeURIComponent(segment)
}

export function buildFilesRoutePath(options: BuildFilesRouteOptions = {}): string {
  return `/${buildFilesRouteSegments(options).map(encodeRouteSegment).join('/')}`
}

export function buildFilesRouteHash(options: BuildFilesRouteOptions = {}): string {
  return `#/${buildFilesRouteSegments(options).map(encodeRouteSegment).join('/')}`
}
