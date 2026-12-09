<script setup lang="ts">
import { onMounted } from 'vue'

import { t } from '@/commons/i18n/i18n'

import { usePublicPageView } from '../composables/usePublicPageView'

usePublicPageView()

onMounted(() => {
  document.title = ''
})
</script>

<template>
  <div class="public-page-card">
    {{ t('OPENPGPFILESWEBCLIENT/HINT_MESSAGE_LINK_EXPIRED') }}
  </div>
</template>
