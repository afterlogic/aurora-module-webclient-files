export function normalizeFilesApiPath(path: string): string {
  if (path === '') {
    return ''
  }

  return path.startsWith('/') ? path : `/${path}`
}
