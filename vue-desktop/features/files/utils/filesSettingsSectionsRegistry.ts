import type { Component } from 'vue'

export interface FilesSettingsSectionDefinition {
  id: string
  component: Component
  visible?: () => boolean
}

const filesSettingsSections: FilesSettingsSectionDefinition[] = []

export function registerFilesSettingsSection(definition: FilesSettingsSectionDefinition): void {
  const index = filesSettingsSections.findIndex((section) => section.id === definition.id)

  if (index >= 0) {
    filesSettingsSections[index] = definition
    return
  }

  filesSettingsSections.push(definition)
}

export function getRegisteredFilesSettingsSections(): FilesSettingsSectionDefinition[] {
  return filesSettingsSections.filter((section) => (section.visible ? section.visible() : true))
}
