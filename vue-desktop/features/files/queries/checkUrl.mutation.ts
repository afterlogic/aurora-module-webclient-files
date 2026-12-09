import { getAjax } from '@/api/ajax'
import { isFailedApiResult, shouldDisplayApiError } from '@/api/processApiResponse'
import { showErrorByCode } from '@/commons/utils/apiErrors'

export interface CheckUrlParams {
  Url: string
}

export interface CheckUrlResult {
  Name: string
  Thumb?: string
  Size?: number
  LinkType?: string
}

export async function checkUrl(params: CheckUrlParams): Promise<CheckUrlResult | null> {
  const response = await getAjax().post({
    module: 'Files',
    method: 'CheckUrl',
    parameters: params as unknown as Record<string, unknown>,
  })

  if (isFailedApiResult(response.Result)) {
    if (response.ErrorCode != null && shouldDisplayApiError(response.ErrorCode)) {
      showErrorByCode(response)
    }

    return null
  }

  const result = response.Result

  if (!result || typeof result !== 'object') {
    return null
  }

  const record = result as Record<string, unknown>

  if (typeof record.Name !== 'string' || record.Name === '') {
    return null
  }

  return {
    Name: record.Name,
    Thumb: typeof record.Thumb === 'string' ? record.Thumb : '',
    Size: typeof record.Size === 'number' ? record.Size : Number(record.Size) || 0,
    LinkType: typeof record.LinkType === 'string' ? record.LinkType : '',
  }
}
