<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'

import type { FileViewerSlide } from '../utils/fileViewSupport'
import { getYoutubeEmbedUrl, resolveSlidePreviewUrl } from '../utils/fileViewSupport'

const props = defineProps<{
  slides: FileViewerSlide[]
  initialIndex: number
}>()

const { reject } = useModalInstance()

const currentIndex = ref(
  Math.min(Math.max(props.initialIndex, 0), Math.max(props.slides.length - 1, 0)),
)

const currentSlide = computed(() => props.slides[currentIndex.value] ?? null)

const canGoPrev = computed(() => currentIndex.value > 0)
const canGoNext = computed(() => currentIndex.value < props.slides.length - 1)

function close(): void {
  reject()
}

function goPrev(): void {
  if (canGoPrev.value) {
    currentIndex.value -= 1
  }
}

function goNext(): void {
  if (canGoNext.value) {
    currentIndex.value += 1
  }
}

function onKeyUp(event: KeyboardEvent): void {
  if (event.key === 'ArrowLeft') {
    goPrev()
  } else if (event.key === 'ArrowRight') {
    goNext()
  }
}

function onPanelClick(event: MouseEvent): void {
  const target = event.target

  if (!(target instanceof HTMLElement)) {
    close()
    return
  }

  if (
    target.tagName === 'IMG' ||
    target.tagName === 'IFRAME' ||
    target.closest('.file-viewer-nav')
  ) {
    return
  }

  close()
}

function resolveSlideViewUrl(slide: FileViewerSlide): string {
  if (slide.viewUrl === '') {
    return ''
  }

  if (slide.type === 'text') {
    return resolveWebclientActionUrl(slide.viewUrl)
  }

  return resolveSlidePreviewUrl(slide.viewUrl, slide.extension)
}

const youtubeEmbedUrl = computed(() => {
  const slide = currentSlide.value

  if (!slide || slide.type !== 'youtube') {
    return ''
  }

  return getYoutubeEmbedUrl(slide.youtubeUrl)
})

onMounted(() => {
  document.documentElement.addEventListener('keyup', onKeyUp)
})

onUnmounted(() => {
  document.documentElement.removeEventListener('keyup', onKeyUp)
})
</script>

<template>
  <div
    v-if="currentSlide"
    class="file-viewer-carousel"
    @click="onPanelClick"
  >
    <div class="file-viewer-stage">
      <div class="file-viewer-slide">
      <div class="title">{{ currentSlide.title }}</div>

      <div v-if="currentSlide.type === 'image'" class="item-image">
        <div>
          <img :src="resolveSlideViewUrl(currentSlide)" alt="" />
        </div>
      </div>

      <div v-else-if="currentSlide.type === 'youtube' && youtubeEmbedUrl" class="item-video">
        <iframe
          :src="youtubeEmbedUrl"
          title=""
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>

      <iframe
        v-else-if="currentSlide.type === 'text'"
        class="item-text"
        :src="resolveSlideViewUrl(currentSlide)"
        title=""
      ></iframe>
      </div>
    </div>

    <div v-if="slides.length > 1" class="file-viewer-nav">
      <button
        v-if="canGoPrev"
        type="button"
        class="file-viewer-nav-prev"
        @click.stop="goPrev"
      ></button>
      <button
        v-if="canGoNext"
        type="button"
        class="file-viewer-nav-next"
        @click.stop="goNext"
      ></button>
    </div>
  </div>
</template>
