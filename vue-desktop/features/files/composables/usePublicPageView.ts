import { onMounted, onUnmounted } from 'vue'

export function usePublicPageView(): void {
  onMounted(() => {
    document.body.classList.add('public-page-view')
  })

  onUnmounted(() => {
    document.body.classList.remove('public-page-view')
  })
}
