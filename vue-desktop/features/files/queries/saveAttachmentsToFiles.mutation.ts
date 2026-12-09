import { useMutation } from '@tanstack/vue-query'

import { getAjax } from '@/api/ajax'
import { isFailedApiResult, shouldDisplayApiError } from '@/api/processApiResponse'
import { showErrorByCode } from '@/commons/utils/apiErrors'

export interface SaveAttachmentsToFilesParams {
  AccountID: number
  Attachments: string[]
  Storage: string
  Path: string
}

async function saveAttachmentsToFilesRequest(
  params: SaveAttachmentsToFilesParams,
): Promise<boolean> {
  const response = await getAjax().post({
    module: 'MailSaveAttachmentsToFilesPlugin',
    method: 'Save',
    parameters: params,
  })

  if (isFailedApiResult(response.Result)) {
    if (shouldDisplayApiError(response.ErrorCode)) {
      showErrorByCode(response)
    }

    throw new Error('Save attachments to Files request failed')
  }

  return response.Result === true
}

export function useSaveAttachmentsToFilesMutation() {
  return useMutation({
    mutationFn: saveAttachmentsToFilesRequest,
  })
}
