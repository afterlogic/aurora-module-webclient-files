import { useMutation } from '@tanstack/vue-query'

import { postFilesMethod } from '../utils/filesApi'
import { normalizeFilesApiPath } from '../utils/filesApiPath'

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

function postCopyMoveItems(method: 'Copy' | 'Move', params: CopyMoveItemsParams) {
  return postFilesMethod(method, {
    ...params,
    ToPath: normalizeFilesApiPath(params.ToPath),
  })
}

export function useCopyItemsMutation() {
  return useMutation({
    mutationFn: (params: CopyMoveItemsParams) => postCopyMoveItems('Copy', params),
  })
}

export function useMoveItemsMutation() {
  return useMutation({
    mutationFn: (params: CopyMoveItemsParams) => postCopyMoveItems('Move', params),
  })
}
