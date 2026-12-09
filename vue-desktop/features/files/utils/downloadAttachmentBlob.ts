import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'

/**
 * Downloads a mail attachment (or any webclient action URL) as a Blob.
 * Same-origin in Vite dev via the webclient entry proxy (`?mail-attachment/…`).
 */
export async function downloadAttachmentBlob(downloadUrl: string): Promise<Blob> {
  if (downloadUrl === '') {
    throw new Error('Attachment download URL is empty')
  }

  const response = await fetch(resolveWebclientActionUrl(downloadUrl), {
    credentials: 'include',
  })

  if (!response.ok) {
    throw new Error(`Attachment download failed with status ${response.status}`)
  }

  return response.blob()
}
