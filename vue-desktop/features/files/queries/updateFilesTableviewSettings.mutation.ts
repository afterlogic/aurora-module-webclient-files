import { useMutation } from '@tanstack/vue-query'

import { postFilesTableviewMethod } from '../utils/filesTableviewApi'

export interface UpdateFilesTableviewSettingsParameters extends Record<string, unknown> {
  EnableModule: boolean
  EnablePreviewPane: boolean
}

export function useUpdateFilesTableviewSettingsMutation() {
  return useMutation({
    mutationFn: async (parameters: UpdateFilesTableviewSettingsParameters) => {
      return postFilesTableviewMethod('UpdateSettings', parameters)
    },
  })
}
