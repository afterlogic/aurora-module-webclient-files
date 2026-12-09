import { useMutation } from '@tanstack/vue-query'

import { postFilesMethod } from '../utils/filesApi'

export interface CreateLinkParams {
  Type: string
  Path: string
  Link: string
  Name: string
}

export function useCreateLinkMutation() {
  return useMutation({
    mutationFn: (params: CreateLinkParams) =>
      postFilesMethod('CreateLink', params as unknown as Record<string, unknown>),
  })
}
