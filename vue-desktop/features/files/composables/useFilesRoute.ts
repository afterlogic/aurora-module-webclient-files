import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getFilesPath } from '../config/hashModuleNames'
import { DEFAULT_FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { buildFilesRoutePath } from '../utils/buildFilesRoute'
import { decodeFilesRouteSegment, parseFilesRoute } from '../utils/parseFilesRoute'

import { useFilesSettings } from './useFilesSettings'
import { useFilesStorages } from './useFilesStorages'

function getRouteSegments(routePath: string): string[] {
  const basePath = getFilesPath().replace(/\/$/, '')
  const normalizedPath = routePath.replace(new RegExp(`^${basePath}/?`), '')

  if (!normalizedPath) {
    return []
  }

  return normalizedPath
    .split('/')
    .filter((segment) => segment.length > 0)
    .map(decodeFilesRouteSegment)
}

export function useFilesRoute() {
  const route = useRoute()
  const router = useRouter()
  const { defaultStorage } = useFilesSettings()
  const { storageTypes, checkStorageExists, getStorageDisplayName } = useFilesStorages()

  const routeState = computed(() =>
    parseFilesRoute(getRouteSegments(route.path), {
      storages: storageTypes.value,
      defaultStorage: defaultStorage.value || DEFAULT_FILE_STORAGE_TYPE,
    }),
  )

  const storageClass = computed(() => `storage_${routeState.value.storage}`)
  const selectedStorage = computed(() => routeState.value.storage)
  const currentPath = computed(() => routeState.value.path)
  const searchPattern = computed(() => routeState.value.search)
  const storageDisplayName = computed(() => getStorageDisplayName(routeState.value.storage))

  function navigateTo(options: {
    storage?: string
    path?: string
    search?: string
  }): void {
    const nextStorage = options.storage ?? routeState.value.storage
    const nextPathValue = options.path ?? routeState.value.path
    const nextSearch = options.search ?? routeState.value.search

    if (
      nextStorage === routeState.value.storage &&
      nextPathValue === routeState.value.path &&
      nextSearch === routeState.value.search
    ) {
      return
    }

    void router.push(
      buildFilesRoutePath({
        storage: nextStorage,
        path: nextPathValue,
        search: nextSearch,
      }),
    )
  }

  function navigateToStorage(storageType: string): void {
    if (!checkStorageExists(storageType)) {
      return
    }

    navigateTo({ storage: storageType, path: '', search: '' })
  }

  function navigateToPath(path: string): void {
    navigateTo({ path, search: '' })
  }

  function navigateToFolder(fullPath: string): void {
    navigateTo({ path: fullPath.replace(/^\//, ''), search: '' })
  }

  watch(
    [storageTypes, () => route.path],
    () => {
      if (!route.path.startsWith(getFilesPath())) {
        return
      }

      if (storageTypes.value.length === 0) {
        return
      }

      if (!checkStorageExists(routeState.value.storage)) {
        navigateTo({
          storage: defaultStorage.value || storageTypes.value[0] || DEFAULT_FILE_STORAGE_TYPE,
          path: '',
          search: '',
        })
      }
    },
    { immediate: true },
  )

  return {
    routeState,
    storageClass,
    selectedStorage,
    currentPath,
    searchPattern,
    storageDisplayName,
    navigateTo,
    navigateToStorage,
    navigateToPath,
    navigateToFolder,
  }
}
