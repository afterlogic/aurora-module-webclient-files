import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  restoreFilesListQueries,
  scheduleFilesListRemoval,
  snapshotFilesListQueries,
} from '../utils/filesListCache'
import { postFilesMethod } from '../utils/filesApi'

export interface DeleteItemParams {
  Path: string
  Name: string
  IsFolder: boolean
}

export interface DeleteItemsParams {
  Type: string
  Path: string
  Items: DeleteItemParams[]
}

interface DeleteItemsMutationContext {
  snapshot: ReturnType<typeof snapshotFilesListQueries>
  removalTimerId: ReturnType<typeof setTimeout>
}

export function useDeleteItemsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (params: DeleteItemsParams) =>
      postFilesMethod('Delete', params as unknown as Record<string, unknown>),
    onMutate: async (params): Promise<DeleteItemsMutationContext> => {
      await queryClient.cancelQueries({ queryKey: ['Files', 'GetFiles'] })
      const snapshot = snapshotFilesListQueries(queryClient)
      const removalTimerId = scheduleFilesListRemoval(queryClient, params)

      return { snapshot, removalTimerId }
    },
    onError: (_error, _params, context) => {
      if (context?.removalTimerId != null) {
        clearTimeout(context.removalTimerId)
      }

      if (context?.snapshot != null) {
        restoreFilesListQueries(queryClient, context.snapshot)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
    },
  })
}
