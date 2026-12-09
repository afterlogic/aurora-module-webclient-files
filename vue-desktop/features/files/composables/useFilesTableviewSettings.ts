import { computed } from 'vue'

import { parseFilesTableviewSettingsFromBootstrap } from '../utils/parseFilesSettings'
import { getFilesTableviewBootstrapSettingsRevision } from '../utils/updateFilesBootstrapSettings'

/**
 * Legacy loads files tableview settings once from bootstrap appData only.
 */
export function useFilesTableviewSettings() {
  const settingsRevision = getFilesTableviewBootstrapSettingsRevision()

  const settings = computed(() => {
    settingsRevision.value
    return parseFilesTableviewSettingsFromBootstrap()
  })

  return {
    settings,
  }
}
