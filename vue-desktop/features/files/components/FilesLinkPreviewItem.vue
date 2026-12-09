<script setup lang="ts">
import { computed } from 'vue'

import FileThumbnailImage from '@/commons/components/FileThumbnailImage.vue'

import { formatFileSize } from '../utils/formatFileSize'
import { getFileDisplayName, getLinkIconClasses } from '../utils/fileLinkDisplay'

const props = defineProps<{
  name: string
  size?: number
  thumbnailUrl?: string
  extension?: string
  linkType?: string
  isLink?: boolean
}>()

const displayName = computed(() =>
  getFileDisplayName({
    name: props.name,
    isLink: props.isLink ?? false,
    oembedHtml: '',
    linkUrl: '',
  }),
)

const sizeLabel = computed(() => {
  if (props.size == null || props.size <= 0) {
    return ''
  }

  return formatFileSize(props.size)
})

const iconClasses = computed(() =>
  getLinkIconClasses({
    extension: props.extension ?? '',
    isLink: props.isLink ?? false,
    linkType: props.linkType ?? '',
  }),
)
</script>

<template>
  <div class="item file attachment success aslink">
    <span class="item_content dragHandle">
      <span class="image">
        <FileThumbnailImage
          :thumbnail-url="thumbnailUrl"
          :is-link="isLink"
          :thumbnail-external-url="isLink ? thumbnailUrl : ''"
          :extension="extension ?? ''"
          :icon-class="iconClasses"
        />
      </span>

      <div class="footer">
        <span class="title" :class="{ entire_line: sizeLabel === '' }">
          <span class="name">{{ displayName }}</span>
        </span>
      </div>
    </span>

    <div v-if="sizeLabel !== ''" class="buttons">
      <span class="size">{{ sizeLabel }}</span>
    </div>
  </div>
</template>
