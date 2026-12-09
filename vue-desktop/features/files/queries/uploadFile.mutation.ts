import { getAjax, type ResultObject } from '@/api/ajax'
import {
  isFailedApiResult,
  processApiResponse,
  shouldDisplayApiError,
  type ApiRequestContext,
} from '@/api/processApiResponse'
import { getApiBaseUrl } from '@/commons/config/api'
import { AUTH_TOKEN_COOKIE_KEY } from '@/commons/config/cookies'
import { useSettingsStore } from '@/commons/store'
import { showErrorByCode } from '@/commons/utils/apiErrors'
import { ensureDeviceId } from '@/commons/utils/device'
import { parseApiResponseText } from '@/commons/utils/parseApiResponse'
import { cookieStorage } from '@/commons/utils/storages/storages'

export interface UploadFileParams {
  Type: string
  Path: string
  SubPath?: string
  Overwrite?: boolean
  RangeType?: number
  Offset?: number
  ExtendedProps?: Record<string, unknown>
}

export interface UploadFileMutationParams extends UploadFileParams {
  file: File | Blob
  fileName?: string
  signal?: AbortSignal
  onProgress?: (uploadedBytes: number, totalBytes: number) => void
  progressOffset?: number
  totalBytes?: number
}

async function uploadFileWithProgress(
  options: UploadFileMutationParams,
): Promise<unknown> {
  const {
    file,
    signal,
    onProgress,
    fileName,
    progressOffset = 0,
    totalBytes,
    ...parameters
  } = options
  const settingsStore = useSettingsStore()
  const tenant = settingsStore.tenantName ?? ''
  const bearerToken = cookieStorage.getItem(AUTH_TOKEN_COOKIE_KEY) ?? ''
  const formData = new FormData()
  const uploadName = fileName ?? (file instanceof File ? file.name : 'chunk.bin')

  formData.append('jua-post-type', 'ajax')
  formData.append('jua-uploader', file, uploadName)
  formData.append('Module', 'Files')
  formData.append('Method', 'UploadFile')
  formData.append('Parameters', JSON.stringify(parameters))
  formData.append('TenantName', tenant)

  const progressTotal = totalBytes ?? (file instanceof File ? file.size : file.size)

  return new Promise<unknown>((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.open('POST', getApiBaseUrl())

    xhr.setRequestHeader('X-Client', 'WebClient')
    xhr.setRequestHeader('X-DeviceId', ensureDeviceId())

    if (bearerToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${bearerToken}`)
    }

    xhr.withCredentials = import.meta.env.DEV

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const loaded = Math.min(progressTotal, progressOffset + event.loaded)
        onProgress?.(loaded, progressTotal)
      }
    }

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error('Files upload network error'))
        return
      }

      try {
        const response = parseApiResponseText<ResultObject<unknown | false>>(xhr.responseText)
        const request: ApiRequestContext = {
          module: 'Files',
          method: 'UploadFile',
        }
        const processed = processApiResponse(response, request, () => undefined)

        if (isFailedApiResult(processed.Result)) {
          if (shouldDisplayApiError(processed.ErrorCode)) {
            showErrorByCode(processed)
          }

          reject(new Error('Files upload failed'))
          return
        }

        resolve(processed.Result)
      } catch (error) {
        reject(error instanceof Error ? error : new Error('Files upload failed'))
      }
    }

    xhr.onerror = () => {
      reject(new Error('Files upload network error'))
    }

    xhr.onabort = () => {
      reject(new DOMException('Upload aborted', 'AbortError'))
    }

    if (signal) {
      if (signal.aborted) {
        xhr.abort()
        return
      }

      signal.addEventListener('abort', () => {
        xhr.abort()
      })
    }

    xhr.send(formData)
  })
}

export async function uploadFile(params: UploadFileMutationParams): Promise<unknown> {
  if (params.onProgress || params.progressOffset || params.totalBytes) {
    return uploadFileWithProgress(params)
  }

  const response = await getAjax().upload<UploadFileParams, unknown>({
    module: 'Files',
    method: 'UploadFile',
    file: params.file instanceof File ? params.file : new File([params.file], params.fileName ?? 'chunk.bin'),
    parameters: {
      Type: params.Type,
      Path: params.Path,
      SubPath: params.SubPath ?? '',
      Overwrite: params.Overwrite ?? false,
      RangeType: params.RangeType ?? 0,
      Offset: params.Offset ?? 0,
      ExtendedProps: params.ExtendedProps ?? {},
    },
    signal: params.signal,
  })

  if (isFailedApiResult(response.Result)) {
    if (shouldDisplayApiError(response.ErrorCode)) {
      showErrorByCode(response)
    }

    throw new Error('Files upload failed')
  }

  return response.Result
}
