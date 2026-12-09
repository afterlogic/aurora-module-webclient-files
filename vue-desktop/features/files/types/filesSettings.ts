export interface FilesTableviewModuleSettings {
  enableModule: boolean
  enablePreviewPane: boolean
}

export interface FilesBootstrapStorage {
  Type: string
  DisplayName?: string
}

export interface FilesSortBySettings {
  allow: boolean
  displayOptions: string[]
  defaultSortBy: string
  defaultSortOrder: string
}

export interface FilesModuleSettings {
  storagesCount: number
  storages: FilesBootstrapStorage[]
  publicHash: string
  publicIsFolder: boolean
  publicItemName: string
  publicItemSize: number
  publicFolderName: string
  allowTrash: boolean
  allowFavorites: boolean
  editFileNameWithoutExtension: boolean
  publicLinksEnabled: boolean
  customTabTitle: string
  disableShortcuts: boolean
  filesSortBy: FilesSortBySettings
}
