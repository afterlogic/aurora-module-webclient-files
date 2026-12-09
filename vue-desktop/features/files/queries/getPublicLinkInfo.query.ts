import { useQuery } from '@tanstack/vue-query'
import { computed, type MaybeRefOrGetter, toValue } from 'vue'

import { getAjax } from '@/api/ajax'
import { isFailedApiResult } from '@/api/processApiResponse'

import {
  FILE_NOT_FOUND_ERROR_CODE,
  PublicLinkRequestError,
} from '../config/publicLinkErrors'

export interface GetPublicLinkInfoParams {
  Hash: string
}

export interface PublicLinkInfo {
  isFolder: boolean
  name: string
  size: number
  isExpired: boolean
  hasPassword: boolean
}

function readBool(value: unknown): boolean {
  return value === true || value === 'true' || value === 'True' || value === 1 || value === '1'
}

function parsePublicLinkInfo(result: unknown): PublicLinkInfo {
  if (!result || typeof result !== 'object') {
    throw new Error('GetPublicLinkInfo returned invalid result')
  }

  const record = result as Record<string, unknown>

  return {
    isFolder: readBool(record.IsFolder),
    name: typeof record.Name === 'string' ? record.Name : '',
    size: typeof record.Size === 'number' ? record.Size : Number(record.Size) || 0,
    isExpired: readBool(record.IsExpired),
    hasPassword: readBool(record.HasPassword),
  }
}

export async function fetchPublicLinkInfo(
  params: GetPublicLinkInfoParams,
  signal?: AbortSignal,
): Promise<PublicLinkInfo> {
  const response = await getAjax().post({
    module: 'Files',
    method: 'GetPublicLinkInfo',
    parameters: params,
    signal,
  })

  if (isFailedApiResult(response.Result)) {
    throw new PublicLinkRequestError(response.ErrorCode ?? FILE_NOT_FOUND_ERROR_CODE)
  }

  return parsePublicLinkInfo(response.Result)
}

export function buildGetPublicLinkInfoQueryKey(params: GetPublicLinkInfoParams) {
  return ['Files', 'GetPublicLinkInfo', params] as const
}

export function useGetPublicLinkInfoQuery(params: MaybeRefOrGetter<GetPublicLinkInfoParams | null>) {
  return useQuery({
    queryKey: computed(() => {
      const value = toValue(params)

      return value != null ? buildGetPublicLinkInfoQueryKey(value) : ['Files', 'GetPublicLinkInfo', null]
    }),
    enabled: computed(() => {
      const value = toValue(params)

      return value != null && value.Hash !== ''
    }),
    queryFn: async ({ queryKey, signal }) => {
      const requestParams = queryKey[2] as GetPublicLinkInfoParams

      return fetchPublicLinkInfo(requestParams, signal)
    },
  })
}
