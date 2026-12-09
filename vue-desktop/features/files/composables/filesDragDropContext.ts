import { inject, type InjectionKey } from 'vue'

import type { useFilesDragDrop } from './useFilesDragDrop'

export type FilesDragDropContext = ReturnType<typeof useFilesDragDrop>

export const filesDragDropKey: InjectionKey<FilesDragDropContext> = Symbol('filesDragDrop')

export function injectFilesDragDrop(): FilesDragDropContext | null {
  return inject(filesDragDropKey, null)
}
