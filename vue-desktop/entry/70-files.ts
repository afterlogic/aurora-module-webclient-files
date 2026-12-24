import type { DesktopModule } from '@/commons/desktopModules'
import { createFilesRoutes } from '@/features/files/router'
import { registerFilesHeaderItem } from '@/features/files/registerHeader'
import { registerFilesComposeIntegration } from '@/features/files/registerComposeFilesIntegration'
import { registerMailSaveAttachmentsIntegration } from '@/features/files/registerMailSaveAttachmentsIntegration'
import { isFilesFeatureAvailable } from '@/features/files/utils/isFilesFeatureAvailable'

import PublicFilesContent from '@/features/files/views/PublicFilesContent.vue'

export default {
  routes: createFilesRoutes,
  registerMain() {
    if (isFilesFeatureAvailable()) {
      registerFilesHeaderItem()
      registerFilesComposeIntegration()
      registerMailSaveAttachmentsIntegration()
    }
  },
  publicViews: {
    'public-files': PublicFilesContent,
    'public-openpgp-file': PublicFilesContent,
    'self-destruct': PublicFilesContent,
  },
} satisfies DesktopModule
