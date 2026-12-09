import { getRawSetting } from '@/commons/utils/settings'

import type { FilesModuleSettings, FilesTableviewModuleSettings } from '../types/filesSettings'

function readSection(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>
  }

  return {}
}

function readBool(value: unknown, defaultValue: boolean): boolean {
  if (value === true || value === 'true' || value === 'True') {
    return true
  }

  if (value === false || value === 'false' || value === 'False') {
    return false
  }

  return defaultValue
}

function readBootstrapStorages(raw: unknown): FilesModuleSettings['storages'] {
  if (!Array.isArray(raw)) {
    return []
  }

  return raw
    .filter((entry): entry is Record<string, unknown> => entry != null && typeof entry === 'object')
    .map((entry) => ({
      Type: typeof entry.Type === 'string' ? entry.Type : '',
      DisplayName: typeof entry.DisplayName === 'string' ? entry.DisplayName : undefined,
    }))
    .filter((entry) => entry.Type !== '')
}

export function parseFilesTableviewSettings(raw: unknown): FilesTableviewModuleSettings {
  const section = readSection(raw)

  return {
    enableModule: readBool(section.EnableModule, false),
    enablePreviewPane: readBool(section.EnablePreviewPane, false),
  }
}

export function parseFilesTableviewSettingsFromBootstrap(): FilesTableviewModuleSettings {
  return parseFilesTableviewSettings(getRawSetting('FilesTableviewWebclientPlugin'))
}

function parseFilesSortBy(raw: unknown): FilesModuleSettings['filesSortBy'] {
  const section = readSection(raw)
  const displayOptions = Array.isArray(section.DisplayOptions)
    ? section.DisplayOptions.filter((option): option is string => typeof option === 'string')
    : []

  return {
    allow: readBool(section.Allow, false),
    displayOptions,
    defaultSortBy:
      typeof section.DefaultSortBy === 'string' ? section.DefaultSortBy : 'Filename',
    defaultSortOrder:
      typeof section.DefaultSortOrder === 'string' ? section.DefaultSortOrder : 'Desc',
  }
}

export function parseFilesSettingsFromBootstrap(): FilesModuleSettings {
  const section = readSection(getRawSetting('Files'))
  const storages = readBootstrapStorages(section.Storages)
  const webclientSection = readSection(getRawSetting('FilesWebclient'))

  return {
    storagesCount: storages.length,
    storages,
    publicHash: typeof section.PublicHash === 'string' ? section.PublicHash : '',
    publicIsFolder: readBool(section.PublicIsFolder, false),
    publicItemName:
      typeof section.PublicItemName === 'string' ? section.PublicItemName : '',
    publicItemSize:
      typeof section.PublicItemSize === 'number'
        ? section.PublicItemSize
        : Number(section.PublicItemSize) || 0,
    publicFolderName:
      typeof section.PublicFolderName === 'string' ? section.PublicFolderName : '',
    allowTrash: readBool(section.AllowTrash, false),
    allowFavorites: readBool(section.AllowFavorites, false),
    editFileNameWithoutExtension: readBool(webclientSection.EditFileNameWithoutExtension, false),
    publicLinksEnabled: readBool(webclientSection.PublicLinksEnabled, true),
    customTabTitle:
      typeof webclientSection.CustomTabTitle === 'string' ? webclientSection.CustomTabTitle : '',
    disableShortcuts: readBool(section.DisableShortcuts, false),
    filesSortBy: parseFilesSortBy(webclientSection.FilesSortBy),
  }
}
