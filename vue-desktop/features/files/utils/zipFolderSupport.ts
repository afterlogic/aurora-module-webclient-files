import { isServerModuleAvailable } from '@/commons/utils/settings'

import type { FileActions } from './parseFileActions'
import { getFileExtension } from './getFileExtension'

export const ZIP_LIST_ACTION_MARKER = '#'

export function isZipFolderBrowsingEnabled(): boolean {
  return isServerModuleAvailable('FilesZipFolder')
}

export function isZipFolder(currentPath: string): boolean {
  const pathPart = currentPath.split('$ZIP:')[0] ?? ''

  return getFileExtension(pathPart) === 'zip'
}

export function isZipFile(extension: string): boolean {
  return extension.toLowerCase() === 'zip'
}

export function hasZipListAction(actions: Pick<FileActions, 'list'>): boolean {
  return actions.list === ZIP_LIST_ACTION_MARKER
}
