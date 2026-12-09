import { useMutation } from '@tanstack/vue-query'

import { getAjax } from '@/api/ajax'
import { isFailedApiResult } from '@/api/processApiResponse'

export interface ValidatePublicLinkPasswordParams {
  Hash: string
  Password: string
}

export async function validatePublicLinkPassword(
  params: ValidatePublicLinkPasswordParams,
  signal?: AbortSignal,
): Promise<boolean> {
  const response = await getAjax().post({
    module: 'OpenPgpFilesWebclient',
    method: 'ValidatePublicLinkPassword',
    parameters: params,
    signal,
  })

  if (isFailedApiResult(response.Result)) {
    return false
  }

  return response.Result === true
}

export function useValidatePublicLinkPasswordMutation() {
  return useMutation({
    mutationFn: (params: ValidatePublicLinkPasswordParams) => validatePublicLinkPassword(params),
  })
}
