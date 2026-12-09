import type { FilesSortFieldValue } from '../config/sortTypes'
import type { FilesSortBySettings } from '../types/filesSettings'

export interface FilesSortListItem {
  sortBy: FilesSortFieldValue
  labelKey: string
}

export type FilesSortFieldName = 'Filename' | 'Size' | 'Modified'

function parseSortFieldName(value: string): FilesSortFieldName | null {
  if (value === 'Filename' || value === 'Size' || value === 'Modified') {
    return value
  }

  return null
}

export function resolveFilesSortField(sortBy: FilesSortFieldName): number {
  switch (sortBy) {
    case 'Size':
      return 1
    case 'Modified':
      return 2
    default:
      return 0
  }
}

export function buildFilesSortList(displayOptions: string[]): FilesSortListItem[] {
  return displayOptions
    .map(parseSortFieldName)
    .filter((option): option is FilesSortFieldName => option != null)
    .map((option) => ({
      sortBy: resolveFilesSortField(option) as FilesSortFieldValue,
      labelKey: `FILESWEBCLIENT/SORT_OPTION_${option.toUpperCase()}`,
    }))
}

export function getDefaultFilesSortField(
  filesSortBy: FilesSortBySettings,
): FilesSortFieldName {
  return parseSortFieldName(filesSortBy.defaultSortBy) ?? 'Filename'
}

export function getDefaultFilesSortOrder(
  filesSortBy: FilesSortBySettings,
): 'Asc' | 'Desc' {
  return filesSortBy.defaultSortOrder === 'Asc' ? 'Asc' : 'Desc'
}
