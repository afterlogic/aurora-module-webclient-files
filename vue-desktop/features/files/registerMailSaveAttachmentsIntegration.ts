import { isServerModuleAvailable } from '@/commons/utils/settings'
import { registerMailAttachmentsDownloadMethod } from '@/features/mail/utils/mailAttachmentsDownloadMethods'

import { useSaveAttachmentsToFilesPopup } from './composables/useSaveAttachmentsToFilesPopup'
import { isFilesFeatureAvailable } from './utils/isFilesFeatureAvailable'

export function registerMailSaveAttachmentsIntegration(): () => void {
  if (!isFilesFeatureAvailable() || !isServerModuleAvailable('MailSaveAttachmentsToFilesPlugin')) {
    return () => undefined
  }

  return registerMailAttachmentsDownloadMethod({
    labelKey: 'MAILSAVEATTACHMENTSTOFILESPLUGIN/ACTION_SAVE_ATTACHMENTS_TO_FILES',
    labelFallback: 'Save to Files',
    handler: ({ accountId, attachments }) => {
      const { openSaveAttachmentsToFilesPopup } = useSaveAttachmentsToFilesPopup()

      void openSaveAttachmentsToFilesPopup(accountId, attachments)
    },
  })
}
