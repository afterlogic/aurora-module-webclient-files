<script setup lang="ts">
import { t } from '@/commons/i18n/i18n'

import { useFilesTableviewSettingsForm } from '../../composables/useFilesTableviewSettingsForm'

const { enableModule, enablePreviewPane, isSaving, save } = useFilesTableviewSettingsForm()
</script>

<template>
  <div class="panel_top">
    <h2 class="settings_heading">
      {{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/HEADING_SETTINGS_TAB') }}
    </h2>
  </div>
  <div class="panel_center">
    <div class="fields">
      <div class="fieldset">
        <div class="row">
          <span class="value">
            <label class="custom_checkbox" :class="{ checked: enableModule }">
              <span class="icon"></span>
              <input id="enableFilesTableviewModule" v-model="enableModule" type="checkbox" />
            </label>{{ ' ' }}<label for="enableFilesTableviewModule">
              {{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/LABEL_ALLOW_FILES') }}
            </label>
          </span>
        </div>
        <div class="row">
          <span class="value">
            <label class="custom_checkbox" :class="{ checked: enablePreviewPane }">
              <span class="icon"></span>
              <input id="enablePreviewPane" v-model="enablePreviewPane" type="checkbox" />
            </label>{{ ' ' }}<label for="enablePreviewPane">
              {{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/LABEL_ENABLE_PREVIEW_PANE') }}
            </label>
          </span>
        </div>
      </div>
      <div class="buttons">
        <span v-show="!isSaving" class="button" @click="save()">
          <span>{{ t('COREWEBCLIENT/ACTION_SAVE') }}</span>
        </span>{{ ' ' }}<span v-show="isSaving" class="button">
          <span>{{ t('COREWEBCLIENT/ACTION_SAVE_IN_PROGRESS') }}</span>
        </span>
      </div>
    </div>
  </div>
</template>
