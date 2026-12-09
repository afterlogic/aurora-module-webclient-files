export const SHARED_FILE_ACCESS = {
  NoAccess: 0,
  Write: 1,
  Read: 2,
  Reshare: 3,
} as const

export type SharedFileAccessValue =
  (typeof SHARED_FILE_ACCESS)[keyof typeof SHARED_FILE_ACCESS]
