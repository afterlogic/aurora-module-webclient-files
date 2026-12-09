import { markRaw } from 'vue'

import { isAppModuleConfigured } from '@/commons/utils/appModules'
import { isClientModuleAvailable } from '@/commons/utils/settings'

import { registerSettingsTab } from '@/features/settings/utils/settingsTabsRegistry'

import FilesSettingsForm from './components/settings/FilesSettingsForm.vue'
import FilesTableviewSettingsSection from './components/settings/FilesTableviewSettingsSection.vue'
import { registerFilesSettingsSection } from './utils/filesSettingsSectionsRegistry'
import { parseFilesSettingsFromBootstrap } from './utils/parseFilesSettings'

export function registerFilesSettingsTabs(): void {
  if (!isAppModuleConfigured('files')) {
    return
  }

  const filesSettings = parseFilesSettingsFromBootstrap()

  if (filesSettings.storagesCount === 0) {
    return
  }

  if (isClientModuleAvailable('FilesTableviewWebclientPlugin')) {
    registerFilesSettingsSection({
      id: 'FilesTableviewWebclientPlugin',
      component: markRaw(FilesTableviewSettingsSection),
    })
  }

  registerSettingsTab({
    name: 'files',
    titleKey: 'FILESWEBCLIENT/LABEL_SETTINGS_TAB',
    component: markRaw(FilesSettingsForm),
  })
}
