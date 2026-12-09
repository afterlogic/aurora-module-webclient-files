export function validateFileOrFolderName(name: string): boolean {
  return name !== '' && !/["/\\*?<>|:]/.test(name)
}
