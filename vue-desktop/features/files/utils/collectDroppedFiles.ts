export interface DroppedFileEntry {
  file: File
  subPath: string
}

export interface CollectDroppedFilesResult {
  files: DroppedFileEntry[]
  emptyFolders: string[]
}

interface FileSystemEntryLike {
  isFile: boolean
  isDirectory: boolean
  name: string
  fullPath?: string
  file: (callback: (file: File) => void) => void
  createReader: () => FileSystemDirectoryReaderLike
}

interface FileSystemDirectoryReaderLike {
  readEntries: (callback: (entries: FileSystemEntryLike[]) => void) => void
}

function getEntryFromItem(item: DataTransferItem): FileSystemEntryLike | null {
  return (item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null })
    .webkitGetAsEntry?.() as FileSystemEntryLike | null
}

function buildFolderPath(parentPath: string, entryName: string): string {
  const combined = parentPath === '' ? entryName : `${parentPath}/${entryName}`

  return combined.replace(/^\/+/, '')
}

function traverseDirectoryEntry(
  entry: FileSystemEntryLike,
  parentPath: string,
  files: DroppedFileEntry[],
  emptyFolders: string[],
): Promise<void> {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file((file) => {
        files.push({
          file,
          subPath: parentPath === '' ? '' : `${parentPath}/`,
        })
        resolve()
      })
      return
    }

    if (!entry.isDirectory) {
      resolve()
      return
    }

    const reader = entry.createReader()

    if (!reader?.readEntries) {
      resolve()
      return
    }

    reader.readEntries((entries) => {
      if (entries.length > 0) {
        const nextPath = parentPath === '' ? entry.name : `${parentPath}/${entry.name}`
        const childPromises = entries.map((child) =>
          traverseDirectoryEntry(child, nextPath, files, emptyFolders),
        )

        void Promise.all(childPromises).then(() => resolve())
        return
      }

      const folderPath =
        entry.fullPath && entry.fullPath !== ''
          ? entry.fullPath.replace(/^\/+/, '')
          : buildFolderPath(parentPath, entry.name)

      if (folderPath !== '') {
        emptyFolders.push(folderPath)
      }

      resolve()
    })
  })
}

export async function collectDroppedFiles(
  dataTransfer: DataTransfer,
): Promise<CollectDroppedFilesResult> {
  const files: DroppedFileEntry[] = []
  const emptyFolders: string[] = []
  const items = Array.from(dataTransfer.items ?? [])
  const hasDirectoryEntries = items.some(
    (item) => item.kind === 'file' && getEntryFromItem(item) != null,
  )

  if (hasDirectoryEntries) {
    const traversePromises: Promise<void>[] = []

    for (const item of items) {
      if (item.kind !== 'file') {
        continue
      }

      const entry = getEntryFromItem(item)

      if (entry) {
        traversePromises.push(traverseDirectoryEntry(entry, '', files, emptyFolders))
      }
    }

    await Promise.all(traversePromises)

    return { files, emptyFolders }
  }

  for (const file of Array.from(dataTransfer.files ?? [])) {
    files.push({ file, subPath: '' })
  }

  return { files, emptyFolders }
}

export function getTopLevelUploadFolderName(subPath: string): string {
  const normalized = subPath.replace(/^\/+|\/+$/g, '')

  if (normalized === '') {
    return ''
  }

  return normalized.split('/')[0] ?? ''
}
