import type { DesktopModule } from '@/commons/desktopModules'
import { registerFilesSettingsTabs } from '@/features/files/registerSettingsTabs'
import { createFilesRoutes } from '@/features/files/router'
import { registerFilesHeaderItem } from '@/features/files/registerHeader'
import { selectFilesForCompose } from '@/features/files/composables/selectFilesForCompose'
import { useSaveAttachmentsToFilesPopup } from '@/features/files/composables/useSaveAttachmentsToFilesPopup'
import { isFilesFeatureAvailable } from '@/features/files/utils/isFilesFeatureAvailable'

import PublicFilesContent from '@/features/files/views/PublicFilesContent.vue'

export default {
  settingsTabs: { order: 50, register: registerFilesSettingsTabs },
  routes: createFilesRoutes,
  registerMain() {
    if (isFilesFeatureAvailable()) {
      registerFilesHeaderItem()
    }
  },
  filesMailIntegration: {
    isAvailable: isFilesFeatureAvailable,
    selectFiles: selectFilesForCompose,
    saveAttachments(accountId, attachments) {
      return useSaveAttachmentsToFilesPopup().openSaveAttachmentsToFilesPopup(accountId, attachments)
    },
  },
  publicViews: {
    'public-files': PublicFilesContent,
    'public-openpgp-file': PublicFilesContent,
    'self-destruct': PublicFilesContent,
  },
} satisfies DesktopModule
