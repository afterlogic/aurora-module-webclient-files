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
    <div class="item file">
      <div class="item_content">
        <span class="data">
          {{ t('FILES/INFO_NOTFOUND') }}
        </span>
      </div>
    </div>
  </div>
</template>
