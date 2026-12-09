import { useMutation } from '@tanstack/vue-query'

import { postFilesMethod } from '../utils/filesApi'

export interface UpdateExtendedPropsParams {
  Type: string
  Path: string
  Name: string
  ExtendedProps: Record<string, unknown>
}

export function useUpdateExtendedPropsMutation() {
  return useMutation({
    mutationFn: async (params: UpdateExtendedPropsParams) => {
      const result = await postFilesMethod('UpdateExtendedProps', {
        Type: params.Type,
        Path: params.Path,
        Name: params.Name,
        ExtendedProps: params.ExtendedProps,
      })

      return result === true || result === 1
    },
  })
}
