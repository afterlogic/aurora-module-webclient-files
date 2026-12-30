import type { ComposeRouteFileItem } from '@/commons/types/composeRouteData'

import { useFilesSelectPopup } from './useFilesSelectPopup'
import type { FileFileItem } from '../types/fileListItem'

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

export async function selectFilesForCompose(): Promise<ComposeRouteFileItem[]> {
  const { openFilesSelectPopup } = useFilesSelectPopup()
  return (await openFilesSelectPopup()).map(mapFileToComposeRouteItem)
}
