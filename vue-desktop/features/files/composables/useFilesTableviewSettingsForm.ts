import { computed, ref } from 'vue'

import { useReportPanel } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'

import { useSettingsTabSectionLifecycle } from '@/features/settings/composables/useSettingsTabSectionLifecycle'

import { useFilesTableviewSettings } from './useFilesTableviewSettings'
import { useUpdateFilesTableviewSettingsMutation } from '../queries/updateFilesTableviewSettings.mutation'
import { updateFilesTableviewSettingsInBootstrap } from '../utils/updateFilesBootstrapSettings'

const FILES_SETTINGS_TAB_NAME = 'files'
const FILES_TABLEVIEW_SECTION_ID = 'FilesTableviewWebclientPlugin'

export function useFilesTableviewSettingsForm() {
  const { settings: savedSettings } = useFilesTableviewSettings()
  const updateSettingsMutation = useUpdateFilesTableviewSettingsMutation()
  const { showReport } = useReportPanel()

  const enableModule = ref(savedSettings.value.enableModule)
  const enablePreviewPane = ref(savedSettings.value.enablePreviewPane)

  const isSaving = computed(() => updateSettingsMutation.isPending.value)

  function revert(): void {
    const saved = savedSettings.value

    enableModule.value = saved.enableModule
    enablePreviewPane.value = saved.enablePreviewPane
  }

  function hasUnsavedChanges(): boolean {
    const saved = savedSettings.value

    return (
      enableModule.value !== saved.enableModule ||
      enablePreviewPane.value !== saved.enablePreviewPane
    )
  }

  function onShow(): void {
    revert()
  }

  async function save(): Promise<void> {
    if (!hasUnsavedChanges()) {
      return
    }

    const parameters = {
      EnableModule: enableModule.value,
      EnablePreviewPane: enablePreviewPane.value,
    }

    try {
      await updateSettingsMutation.mutateAsync(parameters)

      updateFilesTableviewSettingsInBootstrap({
        enableModule: parameters.EnableModule,
        enablePreviewPane: parameters.EnablePreviewPane,
      })

      showReport(t('COREWEBCLIENT/REPORT_SETTINGS_UPDATE_SUCCESS'))
    } catch {
      // Error already shown by API wrapper.
    }
  }

  useSettingsTabSectionLifecycle(FILES_SETTINGS_TAB_NAME, FILES_TABLEVIEW_SECTION_ID, {
    hasUnsavedChanges,
    revert,
    onShow,
  })

  return {
    enableModule,
    enablePreviewPane,
    isSaving,
    save,
  }
}
