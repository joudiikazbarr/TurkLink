export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024

const imageTypes = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

const documentTypes = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

export const IMAGE_ACCEPT = '.jpg,.jpeg,.png,.webp'
export const DOCUMENT_ACCEPT = '.pdf,.txt,.doc,.docx,.xls,.xlsx'

export function validateAttachment(file, kind) {
  const extension = file.name.split('.').pop().toLowerCase()
  const types = kind === 'image' ? imageTypes : documentTypes
  const expectedType = Object.hasOwn(types, extension) ? types[extension] : null

  if (!file.name.includes('.') || !expectedType || (file.type && file.type !== expectedType)) {
    return 'Unsupported file type.'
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
