import {
  isZipFolderBrowsingEnabled,
  ZIP_LIST_ACTION_MARKER,
} from './zipFolderSupport'

export interface FileActions {
  view: string
  download: string
  open: string
  edit: string
  convert: string
  list: string
  order: string[]
}

const KNOWN_ACTIONS = ['view', 'download', 'open', 'edit', 'convert', 'list'] as const

/** Backend sends `convert` with an empty url; the handler is client-side (legacy parity). */
export const CONVERT_ACTION_MARKER = 'convert'

function isListActionPayload(actionData: unknown): boolean {
  return actionData != null && typeof actionData === 'object'
}

export function parseFileActions(raw: unknown): FileActions {
  const result: FileActions = {
    view: '',
    download: '',
    open: '',
    edit: '',
    convert: '',
    list: '',
    order: [],
  }

  if (!raw || typeof raw !== 'object') {
    return result
  }

  for (const [actionName, actionData] of Object.entries(raw)) {
    if (actionName === 'list') {
      if (!isZipFolderBrowsingEnabled() || !isListActionPayload(actionData)) {
        continue
      }

      result.list = ZIP_LIST_ACTION_MARKER
      result.order.push(actionName)
      continue
    }

    if (actionName === 'convert') {
      if (!actionData || typeof actionData !== 'object') {
        continue
      }

      const convertUrl = (actionData as Record<string, unknown>).url

      if (convertUrl === '' || convertUrl === undefined) {
        result.convert = CONVERT_ACTION_MARKER
        result.order.push(actionName)
      } else if (typeof convertUrl === 'string' && convertUrl !== '') {
        result.convert = convertUrl
        result.order.push(actionName)
      }

      continue
    }

    if (!actionData || typeof actionData !== 'object') {
      continue
    }

    const url = (actionData as Record<string, unknown>).url

    if (typeof url !== 'string' || url === '') {
      continue
    }

    if (KNOWN_ACTIONS.includes(actionName as (typeof KNOWN_ACTIONS)[number])) {
      result[actionName as (typeof KNOWN_ACTIONS)[number]] = url
    }

    result.order.push(actionName)
  }

  return result
}
