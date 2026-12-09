import { inject, type InjectionKey } from 'vue'

import type { useFilesListPanel } from './useFilesListPanel'
import type { usePublicFilesScreen } from './usePublicFilesScreen'

export type FilesListPanelContext =
  | ReturnType<typeof useFilesListPanel>
  | ReturnType<typeof usePublicFilesScreen>

export const filesListPanelKey: InjectionKey<FilesListPanelContext> = Symbol('filesListPanel')

export function injectFilesListPanel(): FilesListPanelContext {
  const context = inject(filesListPanelKey)

  if (!context) {
    throw new Error('FilesListPanel context is not provided')
  }

  return context
}
