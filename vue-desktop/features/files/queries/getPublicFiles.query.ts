import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, type MaybeRefOrGetter, toValue } from 'vue'

import { parseFileListResponse } from '../utils/parseFileList'

export interface GetPublicFilesParams {
  Hash: string
  Path: string
}

function shouldKeepPreviousPublicFilesData(
  previousParams: GetPublicFilesParams | undefined,
  currentParams: GetPublicFilesParams | null,
): boolean {
  if (!previousParams || !currentParams) {
    return false
  }

  return (
    previousParams.Hash === currentParams.Hash &&
    previousParams.Path === currentParams.Path
  )
}

export function buildGetPublicFilesQueryKey(params: GetPublicFilesParams) {
  return ['Files', 'GetPublicFiles', params] as const
}

export function useGetPublicFilesQuery(params: MaybeRefOrGetter<GetPublicFilesParams | null>) {
  return useQuery({
    queryKey: computed(() => {
      const value = toValue(params)

      return value != null ? buildGetPublicFilesQueryKey(value) : ['Files', 'GetPublicFiles', null]
    }),
    enabled: computed(() => {
      const value = toValue(params)

      return value != null && value.Hash !== ''
    }),
    placeholderData: (previousData, previousQuery) => {
      const previousParams = previousQuery?.queryKey[2] as GetPublicFilesParams | undefined
      const currentParams = toValue(params)

      if (shouldKeepPreviousPublicFilesData(previousParams, currentParams)) {
        return previousData
      }

      return undefined
    },
    select: parseFileListResponse,
  })
}
