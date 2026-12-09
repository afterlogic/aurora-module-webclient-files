<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

import FilesLinkPreviewItem from './FilesLinkPreviewItem.vue'
import { checkUrl, type CheckUrlResult } from '../queries/checkUrl.mutation'
import { getFileExtension } from '../utils/getFileExtension'

const { resolve, reject } = useModalInstance()

const link = ref('')
const linkPrev = ref('')
const urlChecked = ref(false)
const previewData = ref<CheckUrlResult | null>(null)
const linkInputRef = ref<HTMLInputElement | null>(null)

let checkTimer: ReturnType<typeof setTimeout> | null = null

function clearCheckTimer(): void {
  if (checkTimer != null) {
    clearTimeout(checkTimer)
    checkTimer = null
  }
}

function scheduleUrlCheck(delayMs: number): void {
  clearCheckTimer()
  checkTimer = setTimeout(() => {
    void runUrlCheck()
  }, delayMs)
}

async function runUrlCheck(): Promise<void> {
  const currentLink = link.value

  if (currentLink === linkPrev.value) {
    scheduleUrlCheck(1000)
    return
  }

  linkPrev.value = currentLink
  urlChecked.value = false
  previewData.value = null

  if (currentLink.trim() === '') {
    scheduleUrlCheck(1000)
    return
  }

  try {
    const result = await checkUrl({ Url: currentLink })

    if (result && link.value === currentLink) {
      previewData.value = result
      urlChecked.value = true
    }
  } catch {
    urlChecked.value = false
    previewData.value = null
  }

  scheduleUrlCheck(1000)
}

function onLinkInput(event: Event): void {
  const target = event.target as HTMLInputElement
  link.value = target.value
  urlChecked.value = false
  previewData.value = null
  scheduleUrlCheck(1000)
}

function cancel(): void {
  clearCheckTimer()
  reject()
}

function save(): void {
  if (!urlChecked.value || !previewData.value) {
    return
  }

  clearCheckTimer()
  resolve({
    linkUrl: link.value,
    name: previewData.value.Name,
  })
}

onMounted(() => {
  linkInputRef.value?.focus()
  scheduleUrlCheck(2000)
})

onUnmounted(() => {
  clearCheckTimer()
})
</script>

<template>
  <div
    v-if="urlChecked && previewData"
    class="large attachments"
    style="text-align: center"
  >
    <FilesLinkPreviewItem
      :name="previewData.Name"
      :size="previewData.Size"
      :thumbnail-url="previewData.Thumb"
      :extension="getFileExtension(previewData.Name)"
      :link-type="previewData.LinkType"
      is-link
    />
  </div>

  <div class="fields" data-test-id="files-create-link-dialog">
    <div class="fieldset">
      <div class="row">
        <span class="label">{{ t('FILESWEBCLIENT/LABEL_EXTERNAL_DOC_URL') }}</span>
        <input
          ref="linkInputRef"
          v-model="link"
          class="value input"
          data-test-id="files-create-link-url"
          spellcheck="false"
          type="text"
          maxlength="200"
          @input="onLinkInput"
        />
      </div>
      <div class="hint row">
        <span class="info">{{ t('FILESWEBCLIENT/INFO_UPLOAD_FILE_AS_LINK') }}</span>
      </div>
    </div>

    <div class="buttons">
      <span
        class="button"
        data-test-id="files-create-link-submit"
        :class="{ disabled: !urlChecked }"
        @click="save"
      >
        {{ t('FILESWEBCLIENT/ACTION_ADD_SHORTCUT') }}
      </span>
      <span class="button secondary_button" @click="cancel">
        {{ t('COREWEBCLIENT/ACTION_CANCEL') }}
      </span>
    </div>
  </div>
</template>
