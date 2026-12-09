import { useQuery } from '@tanstack/vue-query'

import { parseFileStoragesResponse } from '../utils/parseFileStorages'

export const FILES_STORAGES_QUERY_KEY = ['Files', 'GetStorages', {}] as const

export function useGetFileStoragesQuery(enabled = true) {
  return useQuery({
    queryKey: FILES_STORAGES_QUERY_KEY,
    enabled,
    select: parseFileStoragesResponse,
  })
}
