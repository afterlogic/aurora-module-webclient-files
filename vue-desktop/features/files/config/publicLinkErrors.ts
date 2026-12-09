export const FILE_NOT_FOUND_ERROR_CODE = 814

export class PublicLinkRequestError extends Error {
  readonly errorCode: number

  constructor(errorCode: number) {
    super('Public link request failed')
    this.name = 'PublicLinkRequestError'
    this.errorCode = errorCode
  }
}
