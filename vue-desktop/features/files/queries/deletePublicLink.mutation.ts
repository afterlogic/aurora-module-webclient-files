import { useMutation } from '@tanstack/vue-query'

import { queryClient } from '@/api-client'

import { updateFileListItemInFilesListQueries } from '../utils/filesListCache'
import { postFilesMethod } from '../utils/filesApi'

export interface DeletePublicLinkParams {
  Type: string
  Path: string
  Name: string
}

export function useDeletePublicLinkMutation() {
  return useMutation({
    mutationFn: (params: DeletePublicLinkParams) =>
      postFilesMethod('DeletePublicLink', params as unknown as Record<string, unknown>),
    onSuccess: (_result, params) => {
      updateFileListItemInFilesListQueries(queryClient, {
        Type: params.Type,
        Path: params.Path,
        Name: params.Name,
        isPublished: false,
        publicLink: '',
        passwordForSharing: '',
      })
      void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
    },
  })
}
