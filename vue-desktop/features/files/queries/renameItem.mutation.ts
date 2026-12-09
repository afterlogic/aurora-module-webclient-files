import { useMutation } from '@tanstack/vue-query'

import { postFilesMethod } from '../utils/filesApi'

export interface RenameItemParams {
  Type: string
  Path: string
  Name: string
  NewName: string
  IsLink: boolean
  IsFolder: boolean
}

export function useRenameItemMutation() {
  return useMutation({
    mutationFn: (params: RenameItemParams) =>
      postFilesMethod('Rename', params as unknown as Record<string, unknown>),
  })
}
