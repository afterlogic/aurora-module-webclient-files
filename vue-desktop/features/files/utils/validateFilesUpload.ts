import { t } from '@/commons/i18n/i18n'
import { useSettingsStore } from '@/commons/store'

import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import type { FilesQuota } from '../types/fileListItem'

export interface UploadValidationFile {
  fileName: string
  size: number
}

export function validateUploadFileSize(file: UploadValidationFile): string {
  const settingsStore = useSettingsStore()
  const enabled = settingsStore.getBool('FilesWebclient.EnableUploadSizeLimit', false)
  const limitMb = settingsStore.getNumber('FilesWebclient.UploadSizeLimitMb', 0)

  if (!enabled || limitMb <= 0) {
    return ''
  }

  if (file.size / (1024 * 1024) > limitMb) {
    return t('FILESWEBCLIENT/ERROR_SIZE_LIMIT', {
      FILENAME: file.fileName,
      SIZE: String(limitMb),
    })
  }

  return ''
}

export function validateUploadQuota(options: {
  storageType: string
  fileSize: number
  quota: FilesQuota | null
}): string {
  if (options.storageType !== FILE_STORAGE_TYPE.Personal) {
    return ''
  }

  const quota = options.quota

  if (!quota || quota.limit <= 0) {
    return ''
  }

  if (quota.used + options.fileSize > quota.limit) {
    return t('COREWEBCLIENT/ERROR_CANT_UPLOAD_FILE_QUOTA')
  }

  return ''
}
