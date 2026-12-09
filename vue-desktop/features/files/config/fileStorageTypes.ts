export const FILE_STORAGE_TYPE = {
  Personal: 'personal',
  Corporate: 'corporate',
  Shared: 'shared',
  GoogleDrive: 'google',
  Dropbox: 'dropbox',
  Encrypted: 'encrypted',
  Trash: 'trash',
  Favorites: 'favorites',
} as const

export type FileStorageType = (typeof FILE_STORAGE_TYPE)[keyof typeof FILE_STORAGE_TYPE]

export const DEFAULT_FILE_STORAGE_TYPE = FILE_STORAGE_TYPE.Personal
