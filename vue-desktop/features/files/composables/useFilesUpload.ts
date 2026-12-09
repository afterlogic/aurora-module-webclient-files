import { computed, ref, type Ref } from 'vue'

import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { useReportPanel } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { shouldOfferParanoidUpload } from '@/features/paranoid-encryption/utils/paranoidSettings'

import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useCreateFolderMutation } from '../queries/createFolder.mutation'
import { uploadFile } from '../queries/uploadFile.mutation'
import type { FileUploadItem, FilesQuota } from '../types/fileListItem'
import {
  collectDroppedFiles,
  getTopLevelUploadFolderName,
  type DroppedFileEntry,
} from '../utils/collectDroppedFiles'
import { formatFileSize } from '../utils/formatFileSize'
import { normalizeFilesApiPath } from '../utils/filesApiPath'
import { getFileExtension } from '../utils/getFileExtension'
import { resolveUploadFileName } from '../utils/resolveUploadFileName'
import {
  resolveParanoidUploadBatchDecision,
  uploadEncryptedFile,
  type ParanoidUploadEntry,
} from '../utils/paranoidUpload'
import { validateUploadFileSize, validateUploadQuota } from '../utils/validateFilesUpload'

const MAX_CONCURRENT_UPLOADS = 2

export interface FolderUploadState {
  uploadingCount: number
  uploadedCount: number
}

function createUploadUid(): string {
  return `upload-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function createUploadItemFromMeta(
  uploadUid: string,
  fileName: string,
  size: number,
  options?: { progressPercent?: number; visibleProgress?: boolean },
): FileUploadItem {
  return {
    kind: 'upload',
    selectionKey: uploadUid,
    uploadUid,
    name: fileName,
    size,
    sizeLabel: formatFileSize(size),
    extension: getFileExtension(fileName),
    uploaded: false,
    uploadError: false,
    statusText: '',
    progressPercent: options?.progressPercent ?? 0,
    visibleProgress: options?.visibleProgress ?? false,
  }
}

function createUploadItem(file: File, uploadUid: string, fileName = file.name): FileUploadItem {
  return createUploadItemFromMeta(uploadUid, fileName, file.size)
}

interface PendingUpload {
  uploadUid: string
  file: File
  fileName: string
  subPath: string
  topLevelFolderName: string
  encrypt: boolean
}

export function useFilesUpload(options: {
  storageType: Ref<string>
  currentPath: Ref<string>
  searchPattern: Ref<string>
  existingFileNames: Ref<ReadonlySet<string>>
  quota: Ref<FilesQuota | null>
}) {
  const { showReport, showError } = useReportPanel()
  const modal = useModal()
  const createFolderMutation = useCreateFolderMutation()

  const uploadingFiles = ref<FileUploadItem[]>([])
  const folderUploadStates = ref<Record<string, FolderUploadState>>({})
  const dragActive = ref(false)
  let dragDepth = 0

  const abortControllers = new Map<string, AbortController>()
  const pendingUploads: PendingUpload[] = []
  let activeUploads = 0

  const allowUpload = computed(
    () =>
      options.searchPattern.value === '' &&
      options.storageType.value !== FILE_STORAGE_TYPE.Trash &&
      options.storageType.value !== FILE_STORAGE_TYPE.Shared &&
      options.storageType.value !== FILE_STORAGE_TYPE.Favorites,
  )

  const dragActiveVisible = computed(() => dragActive.value && allowUpload.value)

  function getUploadItem(uploadUid: string): FileUploadItem | undefined {
    return uploadingFiles.value.find((item) => item.uploadUid === uploadUid)
  }

  function updateUploadItem(uploadUid: string, patch: Partial<FileUploadItem>): void {
    const index = uploadingFiles.value.findIndex((item) => item.uploadUid === uploadUid)

    if (index === -1) {
      return
    }

    uploadingFiles.value[index] = {
      ...uploadingFiles.value[index],
      ...patch,
    } as FileUploadItem
  }

  function removeUploadItem(uploadUid: string): void {
    uploadingFiles.value = uploadingFiles.value.filter((item) => item.uploadUid !== uploadUid)
  }

  function invalidateFilesList(): void {
    void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
  }

  function increaseFolderUploadingCount(folderName: string): void {
    if (folderName === '') {
      return
    }

    const current = folderUploadStates.value[folderName] ?? { uploadingCount: 0, uploadedCount: 0 }

    folderUploadStates.value = {
      ...folderUploadStates.value,
      [folderName]: {
        ...current,
        uploadingCount: current.uploadingCount + 1,
      },
    }
  }

  function increaseFolderUploadedCount(folderName: string): void {
    if (folderName === '') {
      return
    }

    const current = folderUploadStates.value[folderName]

    if (!current) {
      return
    }

    const uploadedCount = current.uploadedCount + 1

    if (uploadedCount >= current.uploadingCount) {
      const nextStates = { ...folderUploadStates.value }
      delete nextStates[folderName]
      folderUploadStates.value = nextStates
      return
    }

    folderUploadStates.value = {
      ...folderUploadStates.value,
      [folderName]: {
        ...current,
        uploadedCount,
      },
    }
  }

  function decreaseFolderUploadingCount(folderName: string): void {
    if (folderName === '') {
      return
    }

    const current = folderUploadStates.value[folderName]

    if (!current) {
      return
    }

    const uploadingCount = current.uploadingCount - 1

    if (uploadingCount <= 0 || current.uploadedCount >= uploadingCount) {
      const nextStates = { ...folderUploadStates.value }
      delete nextStates[folderName]
      folderUploadStates.value = nextStates
      return
    }

    folderUploadStates.value = {
      ...folderUploadStates.value,
      [folderName]: {
        ...current,
        uploadingCount,
      },
    }
  }

  function isFileCanBeUploaded(fileName: string, size: number): boolean {
    const sizeError = validateUploadFileSize({ fileName, size })

    if (sizeError !== '') {
      showError(sizeError)
      return false
    }

    const quotaError = validateUploadQuota({
      storageType: options.storageType.value,
      fileSize: size,
      quota: options.quota.value,
    })

    if (quotaError !== '') {
      showError(quotaError)
      return false
    }

    return true
  }

  function processQueue(): void {
    while (activeUploads < MAX_CONCURRENT_UPLOADS && pendingUploads.length > 0) {
      const next = pendingUploads.shift()

      if (!next) {
        return
      }

      activeUploads += 1
      void runUpload(next)
    }
  }

  async function runUpload({
    uploadUid,
    file,
    fileName,
    subPath,
    topLevelFolderName,
    encrypt,
  }: PendingUpload): Promise<void> {
    const controller = new AbortController()
    abortControllers.set(uploadUid, controller)

    updateUploadItem(uploadUid, {
      visibleProgress: true,
      progressPercent: 5,
      statusText: '',
      uploadError: false,
    })

    try {
      if (encrypt) {
        await uploadEncryptedFile({
          file,
          fileName,
          storageType: options.storageType.value,
          path: normalizeFilesApiPath(options.currentPath.value),
          signal: controller.signal,
          onProgress: (uploadedBytes, totalBytes) => {
            const percent =
              totalBytes > 0 ? Math.min(99, Math.round((uploadedBytes / totalBytes) * 100)) : 0
            updateUploadItem(uploadUid, { progressPercent: percent })
          },
        })
      } else {
        await uploadFile({
          Type: options.storageType.value,
          Path: normalizeFilesApiPath(options.currentPath.value),
          SubPath: subPath,
          Overwrite: false,
          file,
          fileName,
          signal: controller.signal,
          onProgress: (uploadedBytes, totalBytes) => {
            const percent =
              totalBytes > 0 ? Math.min(99, Math.round((uploadedBytes / totalBytes) * 100)) : 0
            updateUploadItem(uploadUid, { progressPercent: percent })
          },
        })
      }

      updateUploadItem(uploadUid, {
        uploaded: true,
        visibleProgress: false,
        progressPercent: 100,
      })
      removeUploadItem(uploadUid)
      increaseFolderUploadedCount(topLevelFolderName)

      if (uploadingFiles.value.length === 0 && pendingUploads.length === 0 && activeUploads <= 1) {
        showReport(t('COREWEBCLIENT/REPORT_UPLOAD_COMPLETE'))
      }

      invalidateFilesList()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        removeUploadItem(uploadUid)
        decreaseFolderUploadingCount(topLevelFolderName)
      } else {
        const statusText = t('COREWEBCLIENT/ERROR_UPLOAD_UNKNOWN')

        updateUploadItem(uploadUid, {
          uploadError: true,
          visibleProgress: false,
          statusText,
        })
        increaseFolderUploadedCount(topLevelFolderName)

        if (error instanceof Error && error.message === 'Files upload network error') {
          showError(statusText)
        }
      }
    } finally {
      abortControllers.delete(uploadUid)
      activeUploads = Math.max(0, activeUploads - 1)
      processQueue()

      if (uploadingFiles.value.length === 0 && pendingUploads.length === 0 && activeUploads === 0) {
        invalidateFilesList()
      }
    }
  }

  async function createEmptyFolders(folderPaths: string[]): Promise<void> {
    for (const folderPath of folderPaths) {
      if (folderPath === '') {
        continue
      }

      try {
        await createFolderMutation.mutateAsync({
          Type: options.storageType.value,
          Path: normalizeFilesApiPath(options.currentPath.value),
          FolderName: folderPath,
        })
      } catch {
        // API wrapper already shows the error.
      }
    }

    if (folderPaths.length > 0) {
      invalidateFilesList()
    }
  }

  async function addDroppedEntries(entries: DroppedFileEntry[]): Promise<void> {
    if (!allowUpload.value) {
      if (options.searchPattern.value !== '') {
        showError(t('FILESWEBCLIENT/INFO_CANNOT_UPLOAD_SEARCH_RESULT'))
      }

      return
    }

    if (entries.length === 0) {
      return
    }

    const reservedNames = new Set(options.existingFileNames.value)
    const uploadEntries: Array<{
      uploadUid: string
      file: File
      fileName: string
      subPath: string
      topLevelFolderName: string
    }> = []

    for (const entry of entries) {
      if (!isFileCanBeUploaded(entry.file.name, entry.file.size)) {
        continue
      }

      const uploadUid = createUploadUid()
      const fileName = resolveUploadFileName(entry.file.name, reservedNames)
      const topLevelFolderName = getTopLevelUploadFolderName(entry.subPath)

      reservedNames.add(fileName)
      increaseFolderUploadingCount(topLevelFolderName)

      uploadEntries.push({
        uploadUid,
        file: entry.file,
        fileName,
        subPath: entry.subPath,
        topLevelFolderName,
      })
    }

    if (uploadEntries.length === 0) {
      return
    }

    for (const entry of uploadEntries) {
      uploadingFiles.value.push(createUploadItem(entry.file, entry.uploadUid, entry.fileName))
    }

    let encrypt = false
    const paranoidEntries: ParanoidUploadEntry[] = uploadEntries.map((entry) => ({
      uploadUid: entry.uploadUid,
      file: entry.file,
      fileName: entry.fileName,
    }))

    if (shouldOfferParanoidUpload(options.storageType.value)) {
      const decision = await resolveParanoidUploadBatchDecision(
        modal,
        options.storageType.value,
        paranoidEntries,
      )

      if (decision === 'cancel') {
        for (const entry of uploadEntries) {
          removeUploadItem(entry.uploadUid)
          decreaseFolderUploadingCount(entry.topLevelFolderName)
        }

        return
      }

      encrypt = decision === 'encrypt'
    }

    for (const entry of uploadEntries) {
      pendingUploads.push({
        uploadUid: entry.uploadUid,
        file: entry.file,
        fileName: entry.fileName,
        subPath: entry.subPath,
        topLevelFolderName: entry.topLevelFolderName,
        encrypt,
      })
    }

    processQueue()
  }

  async function addFiles(fileList: FileList | File[]): Promise<void> {
    const entries = Array.from(fileList).map((file) => ({
      file,
      subPath: '',
    }))

    await addDroppedEntries(entries)
  }

  function cancelUpload(uploadUid: string): void {
    const pending = pendingUploads.find((item) => item.uploadUid === uploadUid)

    abortControllers.get(uploadUid)?.abort()
    removeUploadItem(uploadUid)

    if (pending) {
      decreaseFolderUploadingCount(pending.topLevelFolderName)
    }

    const pendingIndex = pendingUploads.findIndex((item) => item.uploadUid === uploadUid)

    if (pendingIndex !== -1) {
      pendingUploads.splice(pendingIndex, 1)
    }
  }

  /**
   * Legacy `CFilesView.onFileUploadSelect` + `onFileUploadStart` —
   * shows a pseudo upload row in the files list (e.g. Save attachments to Files).
   */
  function addUploadPlaceholder(options: {
    uploadUid: string
    name: string
    size: number
    progressPercent?: number
  }): void {
    const existing = getUploadItem(options.uploadUid)

    if (existing) {
      updateUploadItem(options.uploadUid, {
        name: options.name,
        size: options.size,
        sizeLabel: formatFileSize(options.size),
        extension: getFileExtension(options.name),
        uploaded: false,
        uploadError: false,
        statusText: '',
        progressPercent: options.progressPercent ?? 0,
        visibleProgress: true,
      })
      return
    }

    uploadingFiles.value.push(
      createUploadItemFromMeta(options.uploadUid, options.name, options.size, {
        progressPercent: options.progressPercent ?? 0,
        visibleProgress: true,
      }),
    )
  }

  function setUploadProgress(uploadUid: string, progressPercent: number): void {
    updateUploadItem(uploadUid, {
      visibleProgress: true,
      progressPercent: Math.max(0, Math.min(100, progressPercent)),
      uploadError: false,
    })
  }

  function completeUploadPlaceholder(uploadUid: string, success: boolean): void {
    if (success) {
      updateUploadItem(uploadUid, {
        uploaded: true,
        visibleProgress: false,
        progressPercent: 100,
      })
      removeUploadItem(uploadUid)
      return
    }

    updateUploadItem(uploadUid, {
      uploadError: true,
      visibleProgress: false,
      statusText: t('COREWEBCLIENT/ERROR_UPLOAD_UNKNOWN'),
    })
  }

  function clearUploadPlaceholders(): void {
    uploadingFiles.value = []
  }

  function isFileDragEvent(event: DragEvent): boolean {
    return event.dataTransfer?.types.includes('Files') ?? false
  }

  function onDragEnter(event: DragEvent): void {
    if (!allowUpload.value || !isFileDragEvent(event)) {
      return
    }

    dragDepth += 1
    dragActive.value = true
  }

  function onDragLeave(event: DragEvent): void {
    if (!isFileDragEvent(event)) {
      return
    }

    dragDepth = Math.max(0, dragDepth - 1)

    if (dragDepth === 0) {
      dragActive.value = false
    }
  }

  function onDragOver(event: DragEvent): void {
    if (!allowUpload.value || !isFileDragEvent(event)) {
      return
    }

    event.preventDefault()
  }

  async function onDrop(event: DragEvent): Promise<void> {
    dragDepth = 0
    dragActive.value = false

    if (!allowUpload.value || !event.dataTransfer) {
      return
    }

    event.preventDefault()

    const { files, emptyFolders } = await collectDroppedFiles(event.dataTransfer)

    if (emptyFolders.length > 0) {
      await createEmptyFolders(emptyFolders)
    }

    await addDroppedEntries(files)
  }

  return {
    uploadingFiles,
    folderUploadStates,
    allowUpload,
    dragActiveVisible,
    addFiles,
    cancelUpload,
    getUploadItem,
    addUploadPlaceholder,
    setUploadProgress,
    completeUploadPlaceholder,
    clearUploadPlaceholders,
    onDragEnter,
    onDragLeave,
    onDragOver,
    onDrop,
  }
}
