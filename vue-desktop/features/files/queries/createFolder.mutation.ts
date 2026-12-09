import { useMutation } from '@tanstack/vue-query'

import { postFilesMethod } from '../utils/filesApi'

export interface CreateFolderParams {
  Type: string
  Path: string
  FolderName: string
}

export function useCreateFolderMutation() {
  return useMutation({
    mutationFn: (params: CreateFolderParams) =>
      postFilesMethod('CreateFolder', params as unknown as Record<string, unknown>),
  })
}
