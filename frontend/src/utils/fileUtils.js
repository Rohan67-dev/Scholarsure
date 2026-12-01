import { UPLOAD_CONFIG } from '../config/brand';

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function validateUploadFile(file, existingFiles = []) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected file is empty (0 bytes).' };
  }

  if (file.size > UPLOAD_CONFIG.maxFileSizeBytes) {
    return {
      valid: false,
      error: `File exceeds the maximum limit of ${UPLOAD_CONFIG.maxFileSizeMB} MB.`,
    };
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = UPLOAD_CONFIG.acceptedExtensions.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = !file.type || UPLOAD_CONFIG.acceptedMimeTypes.includes(file.type);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: `Unsupported format. Please upload ${UPLOAD_CONFIG.acceptedExtensions.join(', ').toUpperCase()}.`,
    };
  }

  const isDuplicate = existingFiles.some(
    (item) => item.name === file.name && item.size === file.size
  );
  if (isDuplicate) {
    return { valid: false, error: 'This file is already selected in the upload queue.' };
  }

  return { valid: true, error: null };
}

export function createLocalFilePreview(file) {
  if (!file) return null;
  if (file.type?.startsWith('image/') || file.type === 'application/pdf') {
    return URL.createObjectURL(file);
  }
  return null;
}

export function isImageFile(mimeType = '', fileName = '') {
  return (
    mimeType.startsWith('image/') ||
    /\.(jpg|jpeg|png)$/i.test(fileName)
  );
}

export function isPdfFile(mimeType = '', fileName = '') {
  return mimeType === 'application/pdf' || /\.pdf$/i.test(fileName);
}

