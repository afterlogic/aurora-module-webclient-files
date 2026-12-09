import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'
import {
  canDecryptEncryptedFile,
  isEncryptedImageExtension,
} from '@/features/paranoid-encryption/utils/paranoidCrypto'
import {
  isOfficeViewExtension,
  shouldUseOnlyOfficeEditorPreview,
} from '@/features/office-document/utils/officeDocumentExtensions'

import type { FileFileItem } from '../types/fileListItem'

import { hasHtmlEmbed } from './fileLinkDisplay'

const BASE_VIEW_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'text/html',
  'text/plain',
  'text/css',
  'text/rfc822-headers',
  'message/delivery-status',
  'application/x-httpd-php',
  'application/javascript',
] as const

const PDF_MIME_TYPES = ['application/pdf', 'application/x-pdf'] as const

const BROWSER_VIEW_EXTENSIONS = new Set(['txt', 'html', 'htm', 'pdf'])

export function isPdfViewSupportedInBrowser(): boolean {
  return typeof navigator !== 'undefined' && navigator.pdfViewerEnabled === true
}

export function isImageContentType(contentType: string): boolean {
  return (
    contentType === 'image/jpeg' ||
    contentType === 'image/jpg' ||
    contentType === 'image/png' ||
    contentType === 'image/gif'
  )
}

export function isImageExtension(extension: string): boolean {
  return /^(jpg|jpeg|png|gif)$/i.test(extension)
}

export function isEncryptedImageViewable(
  file: Pick<
    FileFileItem,
    'extension' | 'isSecure' | 'sharedWithMe' | 'ownerName' | 'initializationVector' | 'actions'
  >,
): boolean {
  return (
    canDecryptEncryptedFile(file) &&
    isEncryptedImageExtension(file.extension) &&
    file.initializationVector !== '' &&
    file.actions.download !== ''
  )
}

export function isViewSupported(
  file: Pick<
    FileFileItem,
    'contentType' | 'extension' | 'isLink' | 'linkType' | 'oembedHtml' | 'fullPath'
  >,
): boolean {
  if (hasHtmlEmbed(file)) {
    return true
  }

  const extension = file.extension.toLowerCase()

  if (isOfficeViewExtension(extension)) {
    return true
  }

  if (BROWSER_VIEW_EXTENSIONS.has(extension)) {
    if (extension === 'pdf') {
      return isPdfViewSupportedInBrowser()
    }

    return true
  }

  if (PDF_MIME_TYPES.includes(file.contentType as (typeof PDF_MIME_TYPES)[number])) {
    return isPdfViewSupportedInBrowser()
  }

  return BASE_VIEW_MIME_TYPES.includes(
    file.contentType as (typeof BASE_VIEW_MIME_TYPES)[number],
  )
}

function buildOnlyOfficeEditorPreviewUrl(viewUrl: string): string {
  if (viewUrl === '' || !viewUrl.startsWith('?')) {
    return viewUrl
  }

  const entryPath = viewUrl.slice(1)

  if (!/^(?:download-file|file-cache|mail-attachment)\//.test(entryPath)) {
    return viewUrl
  }

  return `?editor=${entryPath}/${Date.now()}`
}

export function resolveFilePreviewUrl(
  file: Pick<FileFileItem, 'actions' | 'content' | 'extension'> & {
    isLink?: boolean
    linkType?: string
    oembedHtml?: string
    fullPath?: string
    contentType?: string
    isSecure?: boolean
    sharedWithMe?: boolean
    ownerName?: string
    initializationVector?: string
  },
): string {
  const viewUrl = getEffectiveViewUrl(file)

  if (viewUrl === '') {
    return ''
  }

  return resolveSlidePreviewUrl(viewUrl, file.extension)
}

export function resolveSlidePreviewUrl(viewUrl: string, extension: string): string {
  if (viewUrl === '') {
    return ''
  }

  const previewUrl = shouldUseOnlyOfficeEditorPreview(extension)
    ? buildOnlyOfficeEditorPreviewUrl(viewUrl)
    : viewUrl

  return resolveWebclientActionUrl(previewUrl)
}

export function getEffectiveViewUrl(file: Pick<FileFileItem, 'actions' | 'content' | 'extension'> & {
  isLink?: boolean
  linkType?: string
  oembedHtml?: string
  fullPath?: string
  contentType?: string
  isSecure?: boolean
  sharedWithMe?: boolean
  ownerName?: string
  initializationVector?: string
}): string {
  if (file.extension.toLowerCase() === 'asc' && file.content !== '') {
    return ''
  }

  if (
    file.isSecure &&
    isEncryptedImageViewable(file as FileFileItem)
  ) {
    return ''
  }

  if (!isViewSupported(file as FileFileItem) && !hasHtmlEmbed(file as FileFileItem)) {
    return ''
  }

  return file.actions.view
}

export function isYoutubeLink(file: Pick<FileFileItem, 'isLink' | 'linkUrl'>): boolean {
  return file.isLink && /youtube\.com|youtu\.be/i.test(file.linkUrl)
}

function isTextCarouselEligible(file: FileFileItem): boolean {
  return file.extension.toLowerCase() === 'txt' && getEffectiveViewUrl(file) !== ''
}

export function isCarouselEligible(file: FileFileItem): boolean {
  if (isImageExtension(file.extension) && getEffectiveViewUrl(file) !== '') {
    return true
  }

  if (isYoutubeLink(file)) {
    return true
  }

  if (isTextCarouselEligible(file)) {
    return true
  }

  return false
}

export interface FileViewerSlide {
  selectionKey: string
  title: string
  type: 'image' | 'youtube' | 'text'
  viewUrl: string
  downloadUrl: string
  extension: string
  youtubeUrl: string
}

export function buildFileViewerSlides(files: FileFileItem[]): FileViewerSlide[] {
  const slides: FileViewerSlide[] = []

  for (const file of files) {
    if (!isCarouselEligible(file)) {
      continue
    }

    if (isYoutubeLink(file)) {
      slides.push({
        selectionKey: file.selectionKey,
        title: file.name,
        type: 'youtube',
        viewUrl: '',
        downloadUrl: '',
        extension: file.extension,
        youtubeUrl: file.linkUrl,
      })
      continue
    }

    const viewUrl = getEffectiveViewUrl(file)

    if (viewUrl === '') {
      continue
    }

    slides.push({
      selectionKey: file.selectionKey,
      title: file.name,
      type: isImageExtension(file.extension) ? 'image' : 'text',
      viewUrl,
      downloadUrl: file.actions.download,
      extension: file.extension,
      youtubeUrl: '',
    })
  }

  return slides
}

export function getYoutubeEmbedUrl(url: string): string {
  try {
    const parsed = new URL(url)

    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\//, '')

      return id !== '' ? `https://www.youtube.com/embed/${id}` : ''
    }

    const videoId = parsed.searchParams.get('v')

    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}`
    }
  } catch {
    return ''
  }

  return ''
}
