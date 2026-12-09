export const FilesSortField = {
  Filename: 0,
  Size: 1,
  Modified: 2,
} as const

export type FilesSortFieldValue = (typeof FilesSortField)[keyof typeof FilesSortField]

export const FilesSortOrder = {
  Asc: 'Asc',
  Desc: 'Desc',
} as const

export type FilesSortOrderValue = (typeof FilesSortOrder)[keyof typeof FilesSortOrder]
