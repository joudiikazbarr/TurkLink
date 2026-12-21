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
// Product Owner decision (JN-81): attachments are preview-only. Each file is
// stored privately for the uploader and is never sent to the other participant.
export const ATTACHMENT_PREVIEW_NOTE = 'Attachments are previews only. Each file is '
  + 'saved privately to TurkLink as soon as you select it, and it is never sent '
  + 'to or shown to the other participant. Saved previews are not listed again '
  + 'after you leave this page, and removing a file here does not delete its '
  + 'saved copy.'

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

/**
 * Uploads one selected file as a private attachment preview and returns the
 * state patch for that composer item. It never creates a chat message: the
 * caller keeps the result in the composer only, not in the message history.
 */
export async function saveAttachmentPreview(upload, conversationId, file) {
  if (!conversationId) {
    return {
      status: 'failed',
      preview: null,
      error: 'This conversation does not have a valid ID.',
    }
  }

  try {
    const preview = await upload(conversationId, file)
    return { status: 'saved', preview: preview ?? null, error: '' }
  } catch (error) {
    return {
      status: 'failed',
      preview: null,
      error: error instanceof Error && error.message
        ? error.message
        : 'The file could not be saved. Please try again.',
    }
  }
}

export function updateAttachment(attachments, id, patch) {
  return attachments.map((attachment) => (
    attachment.id === id ? { ...attachment, ...patch } : attachment
  ))
}
