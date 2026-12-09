import { isAppModuleConfigured } from '@/commons/utils/appModules'

import { parseFilesSettingsFromBootstrap } from './parseFilesSettings'

export function isFilesFeatureAvailable(): boolean {
  if (!isAppModuleConfigured('files')) {
    return false
  }

  return parseFilesSettingsFromBootstrap().storagesCount > 0
}
