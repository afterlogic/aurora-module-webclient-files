import { getFileExtension } from './getFileExtension'
import { getFileNameWithoutExtension } from './getFileNameWithoutExtension'

export function resolveUploadFileName(fileName: string, existingNames: ReadonlySet<string>): string {
  if (!existingNames.has(fileName)) {
    return fileName
  }

  const extension = getFileExtension(fileName)
  const baseName = getFileNameWithoutExtension(fileName)
  const suffix = extension ? `.${extension}` : ''

  let index = 1
  let candidate = `${baseName} (${index})${suffix}`

  while (existingNames.has(candidate)) {
    index += 1
    candidate = `${baseName} (${index})${suffix}`
  }

  return candidate
}
