import { inject, type InjectionKey } from 'vue'

import type { FilesRouteApi } from './useFilesEmbeddedRoute'
import { useFilesRoute } from './useFilesRoute'

export const filesRouteKey: InjectionKey<FilesRouteApi> = Symbol('filesRoute')

export function injectFilesRoute(): FilesRouteApi {
  return inject(filesRouteKey, () => useFilesRoute(), true)
}
