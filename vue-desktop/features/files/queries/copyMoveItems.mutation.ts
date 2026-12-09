import { useMutation } from '@tanstack/vue-query'

import { postFilesMethod } from '../utils/filesApi'

export interface CopyMoveFileItem {
  FromType: string
  FromPath: string
  Name: string
  IsFolder: boolean
}

export interface CopyMoveItemsParams {
  FromType: string
  ToType: string
  FromPath: string
  ToPath: string
  Files: CopyMoveFileItem[]
}

export function useCopyItemsMutation() {
  return useMutation({
    mutationFn: (params: CopyMoveItemsParams) =>
      postFilesMethod('Copy', params as unknown as Record<string, unknown>),
  })
}

export function useMoveItemsMutation() {
  return useMutation({
    mutationFn: (params: CopyMoveItemsParams) =>
      postFilesMethod('Move', params as unknown as Record<string, unknown>),
  })
}
