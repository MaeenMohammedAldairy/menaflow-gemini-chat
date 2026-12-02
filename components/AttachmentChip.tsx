'use client';

import { KIND_META, formatBytes, type ModelAttachment } from '@/lib/media';

export function AttachmentPreview({
  attachment,
  onRemove,
  compact = false
}: {
  attachment: ModelAttachment;
  onRemove?: () => void;
  compact?: boolean;
}) {
  const meta = KIND_META[attachment.kind];

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border border-white/12 bg-ink-900/70 ${
        compact ? 'w-24' : 'w-36'
      }`}
      title={`${attachment.name} · ${formatBytes(attachment.size)}`}
    >
      {attachment.kind === 'image' && attachment.preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={attachment.preview}
          alt={attachment.name}
          className={`w-full object-cover ${compact ? 'h-16' : 'h-24'}`}
        />
      ) : (
        <div className={`flex items-center justify-center text-2xl ${compact ? 'h-16' : 'h-24'}`}>
          {meta.icon}
        </div>
      )}

      <div className="px-1.5 py-1">
        <p className="truncate text-[10px] text-slate-300">{attachment.name}</p>
        <p className="text-[9px] text-slate-500">{formatBytes(attachment.size)}</p>
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`إزالة ${attachment.name}`}
          className="absolute end-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-[10px]
                     text-white opacity-90 transition hover:bg-red-500"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export function AttachmentBadge({ attachment }: { attachment: ModelAttachment }) {
  const meta = KIND_META[attachment.kind];
  return (
    <span className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-black/20 px-2 py-1 text-[10px] text-slate-200">
      <span aria-hidden>{meta.icon}</span>
      <span className="max-w-[140px] truncate">{attachment.name}</span>
    </span>
  );
}
