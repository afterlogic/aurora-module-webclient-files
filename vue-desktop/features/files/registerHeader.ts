import { useAppHeaderStore } from '@/commons/store/appHeader.store'
import { buildModuleHash } from '@/commons/utils/appModules'

import { useFilesSettings } from './composables/useFilesSettings'

export function registerFilesHeaderItem(): void {
  const { settings, isFilesModuleAvailable } = useFilesSettings()

  if (!isFilesModuleAvailable.value) {
    return
  }

  const headerStore = useAppHeaderStore()
  const customTabTitle = settings.value.customTabTitle
  const hasCustomTabTitle = customTabTitle !== ''

  headerStore.registerItem({
    moduleId: 'files',
    type: 'link',
    // Custom admin title is a literal string; otherwise resolve the i18n key at render.
    linkTextKey: hasCustomTabTitle ? '' : 'FILESWEBCLIENT/ACTION_SHOW_FILES',
    linkText: hasCustomTabTitle ? customTabTitle : '',
    hash: buildModuleHash('files'),
    className: 'files',
  })
}
