<script setup lang="ts">
import { computed } from 'vue'

import { isIntegratedDesktop } from '@/commons/config/api'
import { t } from '@/commons/i18n/i18n'
import { getAppEntry } from '@/commons/utils/appEntry'
import { useFilesSettings } from '@/features/files/composables/useFilesSettings'
import { useGetPublicLinkInfoQuery } from '@/features/files/queries/getPublicLinkInfo.query'
import PublicExpiredView from '@/features/files/views/PublicExpiredView.vue'
import PublicFilesView from '@/features/files/views/PublicFilesView.vue'
import PublicNotFoundView from '@/features/files/views/PublicNotFoundView.vue'
import PublicSingleFileView from '@/features/files/views/PublicSingleFileView.vue'
import { usePublicOpenPgpFileSettings } from '@/features/openpgp-files/composables/usePublicOpenPgpFileSettings'
import { useGetPublicFileDataQuery } from '@/features/openpgp-files/queries/getPublicFileData.query'
import PublicOpenPgpFileView from '@/features/openpgp-files/views/PublicOpenPgpFileView.vue'
import PublicSelfDestructView from '@/features/openpgp-files/views/PublicSelfDestructView.vue'

const entry = getAppEntry()
const { settings: filesSettings } = useFilesSettings()
const { publicFileData: bootstrapPublicFileData } = usePublicOpenPgpFileSettings()

const publicHash = computed(() => {
  if (
    (entry.kind === 'public-files' ||
      entry.kind === 'public-openpgp-file' ||
      entry.kind === 'self-destruct') &&
    entry.hash !== ''
  ) {
    return entry.hash
  }

  return filesSettings.value.publicHash
})

const shouldFetchPublicFileData = computed(() => {
  const hash = publicHash.value

  if (isIntegratedDesktop || hash === '' || bootstrapPublicFileData.value != null) {
    return false
  }

  return (
    entry.kind === 'public-files' ||
    entry.kind === 'public-openpgp-file' ||
    entry.kind === 'self-destruct'
  )
})

const publicLinkInfoQuery = useGetPublicLinkInfoQuery(
  computed(() => {
    const hash = publicHash.value

    if (!isIntegratedDesktop && entry.kind === 'public-files' && hash !== '') {
      return { Hash: hash }
    }

    return null
  }),
)

const publicFileDataQuery = useGetPublicFileDataQuery(
  computed(() => {
    const hash = publicHash.value

    return shouldFetchPublicFileData.value ? { Hash: hash } : null
  }),
)

const resolvedPublicFileData = computed(() => {
  if (bootstrapPublicFileData.value != null) {
    return bootstrapPublicFileData.value
  }

  return publicFileDataQuery.data.value ?? null
})

function resolveOpenPgpPublicComponent(fileData: NonNullable<typeof resolvedPublicFileData.value>) {
  if (fileData.isSelfDestruct) {
    return PublicSelfDestructView
  }

  return PublicOpenPgpFileView
}

const rootComponent = computed(() => {
  switch (entry.kind) {
    case 'public-openpgp-file':
    case 'self-destruct': {
      const hash = publicHash.value

      if (hash === '') {
        return PublicNotFoundView
      }

      if (publicFileDataQuery.isError.value) {
        return PublicNotFoundView
      }

      const fileData = resolvedPublicFileData.value

      if (fileData?.isExpired === true) {
        return PublicExpiredView
      }

      if (fileData != null && !fileData.isExpired) {
        return resolveOpenPgpPublicComponent(fileData)
      }

      if (shouldFetchPublicFileData.value && publicFileDataQuery.isPending.value) {
        return 'loading'
      }

      return PublicNotFoundView
    }
    case 'public-files': {
      const hash = publicHash.value

      if (hash === '') {
        return PublicNotFoundView
      }

      const fileData = resolvedPublicFileData.value

      if (fileData?.isExpired === true) {
        return PublicExpiredView
      }

      if (fileData != null && !fileData.isExpired) {
        return resolveOpenPgpPublicComponent(fileData)
      }

      if (shouldFetchPublicFileData.value && publicFileDataQuery.isPending.value) {
        return 'loading'
      }

      const linkInfo = publicLinkInfoQuery.data.value

      if (linkInfo?.isExpired === true) {
        return PublicExpiredView
      }

      if (linkInfo != null) {
        if (linkInfo.isFolder) {
          return PublicFilesView
        }

        return PublicSingleFileView
      }

      if (filesSettings.value.publicIsFolder) {
        return PublicFilesView
      }

      if (filesSettings.value.publicItemName !== '') {
        return PublicSingleFileView
      }

      if (!isIntegratedDesktop && publicLinkInfoQuery.isPending.value) {
        return 'loading'
      }

      if (publicLinkInfoQuery.isError.value) {
        return PublicNotFoundView
      }

      return PublicNotFoundView
    }
    default:
      return PublicNotFoundView
  }
})

const publicFileDataProps = computed(() => {
  const fileData = resolvedPublicFileData.value

  return fileData != null && !fileData.isExpired ? { publicFileData: fileData } : {}
})
</script>

<template>
  <div v-if="rootComponent === 'loading'" class="screens">
    <div class="public-page-card">
      <div class="item file">
        <div class="item_content">
          <span class="data">
            {{ t('COREWEBCLIENT/INFO_LOADING') }}
          </span>
        </div>
      </div>
    </div>
  </div>
  <component :is="rootComponent" v-else v-bind="publicFileDataProps" />
</template>
