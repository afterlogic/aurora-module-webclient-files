import { ref } from 'vue'

import { patchAppDataSection } from '@/commons/utils/storages/storages'

import type { FilesTableviewModuleSettings } from '../types/filesSettings'

const filesTableviewSettingsRevision = ref(0)

export function notifyFilesTableviewBootstrapSettingsChanged(): void {
  filesTableviewSettingsRevision.value += 1
}

export function getFilesTableviewBootstrapSettingsRevision(): typeof filesTableviewSettingsRevision {
  return filesTableviewSettingsRevision
}

export function updateFilesTableviewSettingsInBootstrap(
  settings: FilesTableviewModuleSettings,
): void {
  patchAppDataSection('FilesTableviewWebclientPlugin', {
    EnableModule: settings.enableModule,
    EnablePreviewPane: settings.enablePreviewPane,
  })
  notifyFilesTableviewBootstrapSettingsChanged()
}
