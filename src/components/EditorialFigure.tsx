import { useState } from 'react';
import { Image as ImageIcon, Maximize2, Upload } from 'lucide-react';
import type { ReportImage } from '../types';

interface EditorialFigureProps {
  image: ReportImage;
  className?: string;
  aspectClass?: string;
  onInspect?: (image: ReportImage) => void;
  onReplace?: (image: ReportImage) => void;
  compact?: boolean;
}

export function EditorialFigure({
  image,
  className = '',
  aspectClass,
  onInspect,
  onReplace,
  compact = false,
}: EditorialFigureProps) {
  const [failed, setFailed] = useState(false);
  const ratio = aspectClass || (image.aspect === '16:9' ? 'aspect-[16/9]' : 'aspect-[4/3]');

  return (
    <figure className={`group flex flex-col ${className}`}>
      <div
        className={`relative w-full overflow-hidden border border-[var(--rule)] bg-[var(--paper-raised)] ${ratio}`}
      >
        {!failed && image.src ? (
          <img
            src={image.src}
            alt={image.title || image.caption}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--paper-raised)] p-6 text-center text-[var(--ink-3)]">
            <ImageIcon className="h-6 w-6 opacity-60" strokeWidth={1.5} />
            <span className="font-editorial text-sm text-[var(--ink-2)]">{image.title}</span>
          </div>
        )}

        {/* Quiet editorial hover affordances (hidden in print) */}
        {(onInspect || onReplace) && (
          <div className="no-print absolute right-3 bottom-3 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
            {onReplace && (
              <button
                type="button"
                onClick={() => onReplace(image)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-[var(--ink)] bg-[var(--paper-raised)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)] whitespace-nowrap"
                title="Sustituir fotografía"
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Cambiar</span>
              </button>
            )}
            {onInspect && !failed && (
              <button
                type="button"
                onClick={() => onInspect(image)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[var(--ink)] bg-[var(--paper-raised)] text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                aria-label={`Ampliar imagen: ${image.title}`}
                title="Ampliar"
              >
                <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        )}
      </div>

      <figcaption className={`mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 ${compact ? 'text-[11px]' : 'text-xs'}`}>
        <span className="font-editorial italic text-[var(--ink-2)]">{image.caption}</span>
        {image.credit && (
          <span className="font-data text-[11px] text-[var(--ink-3)]">{image.credit}</span>
        )}
      </figcaption>
    </figure>
  );
}
