import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, type Ref } from 'vue'

import { parseFileListResponse } from '../utils/parseFileList'

export interface GetFilesParams {
  Type: string
  Path: string
  Pattern: string
  PathRequired: boolean
}

function shouldKeepPreviousFilesData(
  previousParams: GetFilesParams | undefined,
  currentParams: GetFilesParams | null,
): boolean {
  if (!previousParams || !currentParams) {
    return false
  }

  return (
    previousParams.Type === currentParams.Type &&
    previousParams.Path === currentParams.Path &&
    previousParams.Pattern === currentParams.Pattern
  )
}

export function useGetFilesQuery(params: Ref<GetFilesParams | null>) {
  return useQuery({
    queryKey: computed(() => ['Files', 'GetFiles', params.value]),
    enabled: computed(() => params.value != null),
    staleTime: 0,
    placeholderData: (previousData, previousQuery) => {
      const previousParams = previousQuery?.queryKey[2] as GetFilesParams | undefined

      if (shouldKeepPreviousFilesData(previousParams, params.value)) {
        return previousData
      }

      return undefined
    },
    select: parseFileListResponse,
  })
}
