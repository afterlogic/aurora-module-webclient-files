import { parseFilesTableviewSettingsFromBootstrap } from '../utils/parseFilesSettings'
import type { FilesTableviewModuleSettings } from '../types/filesSettings'
import { useUpdateFilesTableviewSettingsMutation } from '../queries/updateFilesTableviewSettings.mutation'
import { updateFilesTableviewSettingsInBootstrap } from '../utils/updateFilesBootstrapSettings'

export function useFilesTableviewSettingsActions() {
  const mutation = useUpdateFilesTableviewSettingsMutation()

  async function updateTableviewSettings(
    patch: Partial<FilesTableviewModuleSettings>,
  ): Promise<void> {
    const current = parseFilesTableviewSettingsFromBootstrap()
    const next: FilesTableviewModuleSettings = { ...current, ...patch }

    updateFilesTableviewSettingsInBootstrap(next)

    try {
      await mutation.mutateAsync({
        EnableModule: next.enableModule,
        EnablePreviewPane: next.enablePreviewPane,
      })
    } catch {
      updateFilesTableviewSettingsInBootstrap(current)
    }
  }

  function setListView(enabled: boolean): void {
    void updateTableviewSettings({ enableModule: enabled })
  }

  return {
    setListView,
  }
}
