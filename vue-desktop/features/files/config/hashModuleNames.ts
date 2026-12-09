export const FILES_ROUTE_NAME = 'files'

const DEFAULT_FILES_HASH_MODULE_NAME = 'files'

/** Vue Router path (leading slash, no hash). */
export function getFilesPath(): string {
  return `/${DEFAULT_FILES_HASH_MODULE_NAME}`
}

/** Legacy hash href (no slash after `#`). */
export function getFilesHash(): string {
  return `#${DEFAULT_FILES_HASH_MODULE_NAME}`
}
