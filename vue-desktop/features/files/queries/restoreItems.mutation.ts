import { useMutation, useQueryClient } from '@tanstack/vue-query'

import {
  restoreFilesListQueries,
  scheduleRestoredItemsRemoval,
  snapshotFilesListQueries,
} from '../utils/filesListCache'
import { postFilesMethod } from '../utils/filesApi'

export interface RestoreItemsParams {
  Items: string[]
}

interface RestoreItemsMutationContext {
  snapshot: ReturnType<typeof snapshotFilesListQueries>
  removalTimerId: ReturnType<typeof setTimeout>
}

export function useRestoreItemsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (params: RestoreItemsParams) =>
      postFilesMethod('Restore', params as unknown as Record<string, unknown>),
    onMutate: async (params): Promise<RestoreItemsMutationContext> => {
      await queryClient.cancelQueries({ queryKey: ['Files', 'GetFiles'] })
      const snapshot = snapshotFilesListQueries(queryClient)
      const removalTimerId = scheduleRestoredItemsRemoval(queryClient, params.Items)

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
