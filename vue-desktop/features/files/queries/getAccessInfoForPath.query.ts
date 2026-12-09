import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, type Ref } from 'vue'

import { readSharedAccessFlags, readSharedWithMeAccess } from '../utils/publicLinkAccess'

export interface GetAccessInfoForPathParams {
  Type: string
  Path: string
}

export type AccessInfoForPathResult = Record<string, number>

function parseAccessInfoForPathResult(result: unknown): AccessInfoForPathResult {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    return {}
  }

  const accessMap: AccessInfoForPathResult = {}

  for (const [path, access] of Object.entries(result as Record<string, unknown>)) {
    const parsedAccess = readSharedWithMeAccess(access)

    if (parsedAccess != null) {
      accessMap[path] = parsedAccess
    }
  }

  return accessMap
}

export function useGetAccessInfoForPathQuery(
  params: Ref<GetAccessInfoForPathParams | null>,
  enabled: Ref<boolean>,
) {
  return useQuery({
    queryKey: computed(() => ['Files', 'GetAccessInfoForPath', params.value]),
    enabled: computed(() => enabled.value && params.value != null),
    placeholderData: keepPreviousData,
    select: parseAccessInfoForPathResult,
  })
}

export function mergeAccessInfoIntoBreadcrumbs<
  T extends {
    fullPath: string
    sharedWithMe: boolean
    sharedWithMeAccessReshare: boolean
    sharedWithMeAccessWrite: boolean
  },
>(breadcrumbs: T[], accessInfo: AccessInfoForPathResult): T[] {
  return breadcrumbs.map((item) => {
    const access = readSharedWithMeAccess(accessInfo[item.fullPath])

    if (access == null) {
      return item
    }

    const flags = readSharedAccessFlags(access)

    return {
      ...item,
      sharedWithMe: flags.sharedWithMe,
      sharedWithMeAccessReshare: flags.sharedWithMeAccessReshare,
      sharedWithMeAccessWrite: flags.sharedWithMeAccessWrite,
    }
  })
}
