// Product Owner decision (JN-80): only PDF, JPG/JPEG and PNG files, up to 5 MB each.
export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024

const imageTypes = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

const documentTypes = {
  pdf: 'application/pdf',
}

export const IMAGE_ACCEPT = '.jpg,.jpeg,.png'
export const DOCUMENT_ACCEPT = '.pdf'
export const ALLOWED_ATTACHMENTS_TEXT = 'PDF, JPG, JPEG or PNG; up to 5 MB per file.'

export function getAttachmentUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''

  const url = value.trim()
  try {
    const parsed = new URL(url, 'https://example.invalid')
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? url : ''
  } catch {
    return ''
  }
}

export function validateAttachment(file, kind) {
  const extension = file.name.split('.').pop().toLowerCase()
  const types = kind === 'image' ? imageTypes : documentTypes
  const expectedType = Object.hasOwn(types, extension) ? types[extension] : null

  if (!file.name.includes('.') || !expectedType || (file.type && file.type !== expectedType)) {
    return kind === 'image'
      ? 'Unsupported file type. Images must be JPG, JPEG or PNG.'
      : 'Unsupported file type. Files must be PDF.'
  }
  if (file.size === 0) return 'File is empty.'
  if (file.size > MAX_ATTACHMENT_SIZE) return 'File exceeds the 5 MB limit.'
  return ''
}

export function formatAttachmentSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
