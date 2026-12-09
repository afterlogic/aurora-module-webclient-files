import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { useReportPanel } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { ModalDismissedError } from '@/commons/store/modal.types'
import { resolveWebclientActionUrl } from '@/commons/utils/resolveWebclientActionUrl'
import { appendCacheBuster, openWebclientPopupWindow } from '@/commons/utils/windowOpener'
import FilesConvertDocumentPopup from '@/features/office-document-editor/components/FilesConvertDocumentPopup.vue'
import { convertOfficeDocument } from '@/features/office-document-editor/queries/convertDocument.mutation'
import { shouldUseOnlyOfficeEditorPreview } from '@/features/office-document/utils/officeDocumentExtensions'
import { openOfficeDocumentActionUrl } from '@/features/office-document/utils/openOfficeDocument'
import { viewEncryptedImage } from '@/features/paranoid-encryption/utils/paranoidCrypto'
import {
  confirmOutdatedEncryptionMethod,
  promptJscryptoDecryptPassword,
  promptJscryptoTemporaryKey,
} from '@/features/paranoid-encryption/utils/paranoidKeyPrompts'
import { openOpenPgpAscImportModal } from '@/features/openpgp/utils/openPgpAscImport'

import FilesEmbedHtmlPopup from '../components/FilesEmbedHtmlPopup.vue'
import FilesFileViewerPopup from '../components/FilesFileViewerPopup.vue'
import type { FileFileItem } from '../types/fileListItem'
import { parseCreatedFileItem } from './parseFileList'

import type { FileItemActionId } from './fileItemActions'
import { hasHtmlEmbed } from './fileLinkDisplay'
import {
  buildFileViewerSlides,
  isEncryptedImageViewable,
} from './fileViewSupport'

type ModalApi = ReturnType<typeof useModal>

export interface FileActionHandlers {
  navigateToFolder?: (fullPath: string) => void
}

async function openEncryptedImage(file: FileFileItem, modal: ModalApi): Promise<void> {
  const { showError } = useReportPanel()

  try {
    const objectUrl = await viewEncryptedImage(
      {
        downloadUrl: resolveWebclientActionUrl(file.actions.download),
        fileName: file.name,
        fileSize: file.size,
        initializationVector: file.initializationVector,
        paranoidKey: file.paranoidKey,
      },
      {
        prompts: {
          promptDecryptPassword: () => promptJscryptoDecryptPassword(modal),
          promptTemporaryKey: () => promptJscryptoTemporaryKey(modal),
          confirmOutdatedEncryption: (fileName) => confirmOutdatedEncryptionMethod(modal, fileName),
        },
      },
    )

    if (!objectUrl) {
      showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_DECRYPTION'))
      return
    }

    const imageWindow = openWebclientPopupWindow('', 'encrypted-image')

    if (!imageWindow) {
      URL.revokeObjectURL(objectUrl)
      return
    }

    imageWindow.document.write(
      `<head><title>${file.name}</title></head><body><img src="${objectUrl}" /></body>`,
    )

    const image = imageWindow.document.querySelector('img')

    image?.addEventListener('load', () => {
      URL.revokeObjectURL(objectUrl)
    })
  } catch {
    showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_DECRYPTION'))
  }
}

export function openFileViewPopup(viewUrl: string): void {
  if (viewUrl === '') {
    return
  }

  const resolvedUrl = resolveWebclientActionUrl(viewUrl)
  const cacheBustedUrl = appendCacheBuster(resolvedUrl)

  openWebclientPopupWindow(cacheBustedUrl, cacheBustedUrl)
}

function invalidateFilesList(): void {
  void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
}

async function executeConvertDocumentAction(file: FileFileItem, modal: ModalApi): Promise<void> {
  try {
    await modal.openModal(
      FilesConvertDocumentPopup,
      {
        onConvert: async () => {
          const result = await convertOfficeDocument({
            Type: file.storageType,
            Path: file.path,
            FileName: file.name,
          })

          invalidateFilesList()

          const convertedFile = parseCreatedFileItem(result)

          if (!convertedFile) {
            return
          }

          if (convertedFile.actions.edit !== '' && convertedFile.actions.edit !== 'convert') {
            openOfficeDocumentActionUrl(convertedFile.actions.edit, convertedFile.fullPath)
          }
        },
        onView: () => {
          if (file.actions.view !== '') {
            openOfficeDocumentActionUrl(file.actions.view, file.fullPath)
          }
        },
      },
      {
        rootClass: 'popup confirm_popup',
        closeOnBackdropClick: true,
        closeOnEscape: true,
      },
    ).promise
  } catch (error) {
    if (error instanceof ModalDismissedError) {
      return
    }

    throw error
  }
}

function executeEditAction(file: FileFileItem, modal: ModalApi): void {
  const editUrl = file.actions.edit

  if (editUrl === 'convert') {
    void executeConvertDocumentAction(file, modal)
    return
  }

  if (editUrl !== '') {
    openOfficeDocumentActionUrl(editUrl, file.fullPath)
  }
}

function executeListAction(file: FileFileItem, handlers?: FileActionHandlers): void {
  handlers?.navigateToFolder?.(file.fullPath)
}

export function executeFileViewAction(
  file: FileFileItem,
  allFiles: FileFileItem[],
  modal: ModalApi,
): void {
  if (isEncryptedImageViewable(file)) {
    void openEncryptedImage(file, modal)
    return
  }

  if (hasHtmlEmbed(file)) {
    modal.openModalWithoutPromise(
      FilesEmbedHtmlPopup,
      { html: file.oembedHtml },
      {
        rootClass: 'popup player_popup',
        closeOnBackdropClick: true,
        closeOnEscape: true,
      },
    )

    return
  }

  if (file.isLink && file.linkUrl !== '' && file.actions.view === '') {
    window.open(file.linkUrl, '_blank', 'noopener,noreferrer')
    return
  }

  if (file.actions.view !== '' && shouldUseOnlyOfficeEditorPreview(file.extension)) {
    openOfficeDocumentActionUrl(file.actions.view, file.fullPath)
    return
  }

  const slides = buildFileViewerSlides(allFiles)
  const slideIndex = slides.findIndex((slide) => slide.selectionKey === file.selectionKey)

  if (slideIndex !== -1 && slides.length > 0) {
    modal.openModalWithoutPromise(
      FilesFileViewerPopup,
      {
        slides,
        initialIndex: slideIndex,
      },
      {
        rootClass: 'popup FileViewerWebclientPlugin',
        closeOnBackdropClick: true,
        closeOnEscape: true,
      },
    )

    return
  }

  if (file.actions.view !== '') {
    openFileViewPopup(file.actions.view)
  }
}

export function executeImportKeyAction(file: FileFileItem): void {
  if (file.content.trim() === '') {
    return
  }

  void openOpenPgpAscImportModal({ armor: file.content })
}

export function executeFileItemAction(
  file: FileFileItem,
  action: FileItemActionId,
  allFiles: FileFileItem[],
  modal: ModalApi,
  handlers?: FileActionHandlers,
): void {
  if (action === 'import') {
    executeImportKeyAction(file)
    return
  }

  if (action === 'view') {
    executeFileViewAction(file, allFiles, modal)
    return
  }

  if (action === 'edit') {
    executeEditAction(file, modal)
    return
  }

  if (action === 'convert') {
    void executeConvertDocumentAction(file, modal)
    return
  }

  if (action === 'list') {
    executeListAction(file, handlers)
    return
  }

  if (action === 'open') {
    if (file.linkUrl !== '') {
      window.open(file.linkUrl, '_blank', 'noopener,noreferrer')
    }

    return
  }
}

export function executeFilePrimaryAction(
  file: FileFileItem,
  action: FileItemActionId | '',
  allFiles: FileFileItem[],
  modal: ModalApi,
  handlers?: FileActionHandlers,
): void {
  if (action !== '') {
    executeFileItemAction(file, action, allFiles, modal, handlers)
  }
}

export function executeFileSecondaryAction(
  file: FileFileItem,
  action: FileItemActionId | '',
  allFiles: FileFileItem[],
  modal: ModalApi,
  handlers?: FileActionHandlers,
): void {
  if (action !== '') {
    executeFileItemAction(file, action, allFiles, modal, handlers)
  }
}

export function executeFileMainAction(
  file: FileFileItem,
  action: FileItemActionId | '',
  allFiles: FileFileItem[],
  modal: ModalApi,
  handlers?: FileActionHandlers,
): void {
  if (action !== '') {
    executeFileItemAction(file, action, allFiles, modal, handlers)
  }
}
