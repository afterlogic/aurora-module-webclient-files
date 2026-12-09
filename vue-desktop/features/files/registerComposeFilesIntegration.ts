import type { ComposeRouteFileItem } from '@/features/mail-compose/types/composeRouteData'
import { registerComposeFilesSelector } from '@/features/mail-compose/utils/composeFilesIntegration'

import { useFilesSelectPopup } from './composables/useFilesSelectPopup'
import type { FileFileItem } from './types/fileListItem'

function mapFileToComposeRouteItem(file: FileFileItem): ComposeRouteFileItem {
  return {
    fileName: file.name,
    FileName: file.name,
    Name: file.name,
    hash: file.hash,
    Hash: file.hash,
    ThumbnailUrl: file.thumbnailUrl,
    thumbUrlInQueue: file.thumbnailUrl,
    Size: file.size,
  }
}

export function registerFilesComposeIntegration(): () => void {
  return registerComposeFilesSelector((onSelected) => {
    const { openFilesSelectPopup } = useFilesSelectPopup()

    void openFilesSelectPopup().then((files) => {
      if (files.length === 0) {
        return
      }

      onSelected(files.map(mapFileToComposeRouteItem))
    })
  })
}
