<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { t } from '@/commons/i18n/i18n'
import { showError } from '@/commons/composables/useReportPanel'
import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'
import { getAppEntry } from '@/commons/utils/appEntry'

import { usePublicPageView } from '../composables/usePublicPageView'
import { useFilesSettings } from '../composables/useFilesSettings'
import { useGetPublicLinkInfoQuery } from '../queries/getPublicLinkInfo.query'
import { useValidatePublicLinkPasswordMutation } from '../queries/validatePublicLinkPassword.mutation'
import { buildPublicSingleFileDownloadUrl } from '../utils/buildPublicDownloadUrl'
import { getFileExtension } from '../utils/getFileExtension'
import { formatFileSize } from '../utils/formatFileSize'

const { settings: filesSettings } = useFilesSettings()
const password = ref('')
const isSecureDownloadPending = ref(false)
const validatePasswordMutation = useValidatePublicLinkPasswordMutation()

const publicHash = computed(() => {
  const entry = getAppEntry()

  if (entry.kind === 'public-files' && entry.hash !== '') {
    return entry.hash
  }

  return filesSettings.value.publicHash
})

const linkInfoQuery = useGetPublicLinkInfoQuery(
  computed(() => {
    const hash = publicHash.value

    return hash !== '' ? { Hash: hash } : null
  }),
)

const fileName = computed(
  () => linkInfoQuery.data.value?.name || filesSettings.value.publicItemName,
)
const fileSizeLabel = computed(() => {
  const size = linkInfoQuery.data.value?.size ?? filesSettings.value.publicItemSize

  return formatFileSize(size)
})
const fileExtension = computed(() => getFileExtension(fileName.value))
const hasPassword = computed(() => linkInfoQuery.data.value?.hasPassword === true)
const isLinkInfoReady = computed(
  () => linkInfoQuery.isSuccess.value || filesSettings.value.publicItemName !== '',
)

const downloadUrl = computed(() => {
  const hash = publicHash.value

  if (hash === '') {
    return ''
  }

  return resolveWebclientActionUrl(buildPublicSingleFileDownloadUrl(hash))
})

usePublicPageView()

watch(fileName, (name) => {
  if (name !== '') {
    document.title = name
  }
})

onMounted(() => {
  const name = fileName.value

  if (name !== '') {
    document.title = name
  }
})

async function onSecureDownloadClick(): Promise<void> {
  if (password.value.trim() === '') {
    showError(t('OPENPGPFILESWEBCLIENT/ERROR_EMPTY_PASSWORD'))
    return
  }

  const hash = publicHash.value

  if (hash === '' || isSecureDownloadPending.value) {
    return
  }

  isSecureDownloadPending.value = true

  try {
    const isValid = await validatePasswordMutation.mutateAsync({
      Hash: hash,
      Password: password.value,
    })

    if (!isValid) {
      showError(t('OPENPGPFILESWEBCLIENT/ERROR_PASSWORD_INCORRECT'))
      return
    }

    const downloadActionUrl = buildPublicSingleFileDownloadUrl(hash, {
      password: password.value,
    })

    window.location.assign(resolveWebclientActionUrl(downloadActionUrl))
  } finally {
    isSecureDownloadPending.value = false
  }
}
</script>

<template>
  <div class="screens">
    <div class="public-page-card">
      <div class="fields"></div>
      <div class="item file">
        <div class="item_content">
          <span class="data">
            <span class="icon" :class="fileExtension"></span>
            <span class="name">{{ fileName }}</span>
            <span class="size">{{ fileSizeLabel }}</span>
          </span>
        </div>
      </div>
      <div v-if="hasPassword" class="fields">
        <div class="fieldset">
          <div class="row">
            <span class="label">{{ t('OPENPGPFILESWEBCLIENT/LABEL_ENTER_PASSWORD') }}</span>
            <input
              v-model="password"
              autocomplete="new-password"
              type="password"
              class="value input"
            />
          </div>
        </div>
      </div>
      <div v-else class="fields">
        <div class="fieldset">
          <div class="row"></div>
        </div>
      </div>
      <span class="buttons">
        <template v-if="isLinkInfoReady">
          <a
            v-if="!hasPassword"
            class="button download"
            :href="downloadUrl"
          >
            {{ t('COREWEBCLIENT/ACTION_DOWNLOAD_FILE') }}
          </a>
          <span
            v-else
            class="button download"
            @click="onSecureDownloadClick"
          >
            {{ t('COREWEBCLIENT/ACTION_DOWNLOAD_FILE') }}
          </span>
        </template>
      </span>
    </div>
  </div>
</template>
