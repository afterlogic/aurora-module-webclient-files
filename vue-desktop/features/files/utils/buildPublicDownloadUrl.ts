export interface BuildPublicDownloadUrlOptions {
  password?: string
}

export function buildPublicSingleFileDownloadUrl(
  hash: string,
  options: BuildPublicDownloadUrlOptions = {},
): string {
  if (hash === '') {
    return ''
  }

  const baseUrl = `?/files-pub/${hash}`
  const password = options.password?.trim() ?? ''

  if (password !== '') {
    return `${baseUrl}/download/secure/${encodeURIComponent(password)}`
  }

  return baseUrl
}
