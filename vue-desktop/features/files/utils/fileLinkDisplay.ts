import type { FileFileItem } from '../types/fileListItem'

export function extractTitleFromOembedHtml(html: string): string {
  const match = html.match(/\btitle="([^"]+)"/i)

  return match?.[1]?.trim() ?? ''
}

export function getFileDisplayName(
  file: Pick<FileFileItem, 'name' | 'isLink' | 'oembedHtml' | 'linkUrl'>,
): string {
  if (file.isLink && file.oembedHtml !== '') {
    const title = extractTitleFromOembedHtml(file.oembedHtml)

    if (title !== '') {
      return title
    }
  }

  if (file.name !== '') {
    return file.name
  }

  if (file.isLink && file.linkUrl !== '') {
    try {
      const url = new URL(file.linkUrl)
      const baseName = url.pathname.split('/').filter(Boolean).pop() ?? ''

      return decodeURIComponent(baseName) || file.linkUrl
    } catch {
      return file.linkUrl
    }
  }

  return file.name
}

export function isOembedLink(file: Pick<FileFileItem, 'isLink' | 'linkType'>): boolean {
  return file.isLink && file.linkType === 'oembeded'
}

export function hasHtmlEmbed(
  file: Pick<FileFileItem, 'isLink' | 'linkType' | 'oembedHtml' | 'fullPath'>,
): boolean {
  return file.fullPath !== '' && isOembedLink(file) && file.oembedHtml !== ''
}

export function getLinkIconClasses(
  file: Pick<FileFileItem, 'extension' | 'isLink' | 'linkType'> & {
    linkUrl?: string
  },
): string {
  const extension = file.extension.toLowerCase()
  const linkType = file.linkType.toLowerCase()
  const linkUrl = file.linkUrl ?? ''

  if (isOembedLink(file) && linkType !== '') {
    return `${extension} ${linkType}`.trim()
  }

  if (file.isLink && /youtube\.com|youtu\.be/i.test(linkUrl)) {
    return `${extension} youtube`.trim()
  }

  if (file.isLink && /vimeo\.com/i.test(linkUrl)) {
    return `${extension} vimeo`.trim()
  }

  if (file.isLink && /soundcloud\.com/i.test(linkUrl)) {
    return `${extension} soundcloud`.trim()
  }

  return extension
}

export type FileLinkActionId = 'view' | 'open'

export function getFileLinkActions(file: FileFileItem): FileLinkActionId[] {
  const actions: FileLinkActionId[] = []

  if (file.actions.view !== '' || hasHtmlEmbed(file)) {
    actions.push('view')
  }

  if (file.actions.open !== '') {
    actions.push('open')
  }

  return actions
}

export function getPrimaryLinkAction(file: FileFileItem): FileLinkActionId | '' {
  const actions = getFileLinkActions(file)

  return actions.length > 1 ? actions[0] ?? '' : ''
}

export function getSecondaryLinkAction(file: FileFileItem): FileLinkActionId | '' {
  const actions = getFileLinkActions(file)

  if (actions.length === 1) {
    return actions[0] ?? ''
  }

  return actions.length > 1 ? actions[1] ?? '' : ''
}
