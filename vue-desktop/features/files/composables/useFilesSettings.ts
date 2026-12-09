import { computed } from 'vue'

import { getAppDataRevision } from '@/commons/utils/appDataRevision'

import { parseFilesSettingsFromBootstrap } from '../utils/parseFilesSettings'

export function useFilesSettings() {
  const appDataRevision = getAppDataRevision()
  const settings = computed(() => {
    void appDataRevision.value

    return parseFilesSettingsFromBootstrap()
  })

  const defaultStorage = computed(() => settings.value.storages[0]?.Type ?? 'personal')

  const isFilesModuleAvailable = computed(() => settings.value.storagesCount > 0)

  return {
    settings,
    defaultStorage,
    isFilesModuleAvailable,
  }
}
