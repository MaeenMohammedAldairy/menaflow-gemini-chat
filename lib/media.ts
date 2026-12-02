import {
  AUDIO_MIMES,
  DOC_MIMES,
  IMAGE_MIMES,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS,
  MAX_TEXT_ATTACHMENT_BYTES,
  MAX_TOTAL_ATTACHMENT_BYTES,
  TEXT_MIMES,
  isTextLike
} from './limits';

/** مرفق قابل للإرسال إلى السيرفر */
export type ModelAttachment = {
  id: string;
  name: string;
  mimeType: string;
  /** بيانات base64 بدون البادئة */
  data: string;
  size: number;
  /** data: URL للمعاينة في المتصفح (صور فقط) */
  preview?: string;
  kind: MediaKind;
};

export type MediaKind = 'image' | 'pdf' | 'audio' | 'text';

const TEXT_EXT_RE = /\.(md|markdown|txt|csv|json|log|ts|tsx|js|jsx|py|sql|yml|yaml|css|html|xml)$/i;

export function kindOf(mime: string, name = ''): MediaKind | null {
  const lower = name.toLowerCase();
  if (IMAGE_MIMES.includes(mime) || mime.startsWith('image/')) return 'image';
  if (DOC_MIMES.includes(mime)) return 'pdf';
  if (AUDIO_MIMES.includes(mime) || mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('text/') || TEXT_MIMES.includes(mime) || TEXT_EXT_RE.test(lower)) return 'text';
  return null;
}

const KIND_MIME_FALLBACK: Record<MediaKind, string> = {
  image: 'image/png',
  pdf: 'application/pdf',
  audio: 'audio/mpeg',
  text: 'text/plain'
};

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** يقرأ الملفات، يتحقق من الأنواع والأحجام، ويعيد المرفقات جاهزة للإرسال */
export async function prepareFiles(
  files: File[],
  existing: ModelAttachment[] = []
): Promise<{ attachments: ModelAttachment[]; errors: string[] }> {
  const errors: string[] = [];
  const attachments: ModelAttachment[] = [...existing];
  let total = attachments.reduce((sum, a) => sum + a.size, 0);

  for (const file of files) {
    if (attachments.length >= MAX_ATTACHMENTS) {
      errors.push(`الحد الأقصى ${MAX_ATTACHMENTS} مرفقات لكل رسالة.`);
      break;
    }

    const kind = kindOf(file.type, file.name);
    if (!kind) {
      errors.push(`نوع الملف «${file.name}» غير مدعوم.`);
      continue;
    }

    const limit = kind === 'text' ? MAX_TEXT_ATTACHMENT_BYTES : MAX_ATTACHMENT_BYTES;
    if (file.size > limit) {
      errors.push(`«${file.name}» أكبر من ${formatBytes(limit)}.`);
      continue;
    }
    if (total + file.size > MAX_TOTAL_ATTACHMENT_BYTES) {
      errors.push('مجموع حجم المرفقات تجاوز الحد المسموح في رسالة واحدة.');
      break;
    }

    try {
      const dataUrl = await readAsDataUrl(file);
      const comma = dataUrl.indexOf(',');
      const data = comma >= 0 ? dataUrl.slice(comma + 1) : '';
      const mimeType = file.type || KIND_MIME_FALLBACK[kind];

      attachments.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        name: file.name || `لقطة-${attachments.length + 1}.png`,
        mimeType,
        data,
        size: file.size,
        preview: kind === 'image' ? dataUrl : undefined,
        kind
      });
      total += file.size;
    } catch {
      errors.push(`تعذر قراءة «${file.name}».`);
    }
  }

  return { attachments, errors };
}

export const KIND_META: Record<MediaKind, { icon: string; label: string }> = {
  image: { icon: '🖼️', label: 'صورة' },
  pdf: { icon: '📄', label: 'PDF' },
  audio: { icon: '🎧', label: 'صوت' },
  text: { icon: '📝', label: 'نص' }
};

export { isTextLike };
