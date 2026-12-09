import { useMutation } from '@tanstack/vue-query'

import { queryClient } from '@/api-client'

import { updateFileListItemInFilesListQueries } from '../utils/filesListCache'
import { postFilesMethod } from '../utils/filesApi'

export interface CreatePublicLinkParams {
  Type: string
  Path: string
  Name: string
  Size: number
  IsFolder: boolean
}

function parseCreatePublicLinkResult(result: unknown): string {
  if (typeof result !== 'string' || result === '') {
    throw new Error('CreatePublicLink returned invalid result')
  }

  return result
}

export function useCreatePublicLinkMutation() {
  return useMutation({
    mutationFn: async (params: CreatePublicLinkParams) => {
      const result = await postFilesMethod(
        'CreatePublicLink',
        params as unknown as Record<string, unknown>,
      )

      return parseCreatePublicLinkResult(result)
    },
    onSuccess: (linkPath, params) => {
      updateFileListItemInFilesListQueries(queryClient, {
        Type: params.Type,
        Path: params.Path,
        Name: params.Name,
        IsFolder: params.IsFolder,
        isPublished: true,
        publicLink: linkPath,
        passwordForSharing: '',
      })
      void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
    },
  })
}
