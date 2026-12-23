import { useEffect, useRef, useState } from 'react';
import { Img, Icon } from './bits';

// Native scroll-snap gallery with thumbnails, arrows and keyboard support.
export function ProductGallery({ images, name, compact }: { images: string[]; name: string; compact?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const list = images.length ? images : [''];
  useEffect(() => { track.current?.scrollTo({ left: 0 }); setI(0); }, [images.join('|')]);
  const to = (n: number) => {
    const t = track.current; if (!t) return; const k = Math.max(0, Math.min(list.length - 1, n));
    (t.children[k] as HTMLElement)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); setI(k);
  };
  const onScroll = () => { const t = track.current; if (!t) return; const k = Math.round(Math.abs(t.scrollLeft) / t.clientWidth); if (k !== i) setI(k); };
  return (
    <div className={`gallery ${compact ? 'compact' : ''}`} onKeyDown={(e) => { if (e.key === 'ArrowRight') to(i + (document.dir === 'rtl' ? -1 : 1)); if (e.key === 'ArrowLeft') to(i + (document.dir === 'rtl' ? 1 : -1)); }}>
      <div className="gallery-track" ref={track} onScroll={onScroll} tabIndex={0} aria-label={name}>
        {list.map((src, k) => <figure key={src + k} className="gallery-slide"><Img src={src} alt={`${name} ${k + 1}`} loading={k ? 'lazy' : 'eager'} /></figure>)}
      </div>
      {list.length > 1 && (
        <>
          <button type="button" className="gal-btn prev" onClick={() => to(i - 1)} disabled={i === 0} aria-label="Previous">{Icon.arrow}</button>
          <button type="button" className="gal-btn next" onClick={() => to(i + 1)} disabled={i === list.length - 1} aria-label="Next">{Icon.arrow}</button>
          <div className="gal-thumbs">{list.map((src, k) => <button key={src + k} type="button" className={k === i ? 'on' : ''} onClick={() => to(k)} aria-label={`${k + 1}`}><Img src={src} alt="" /></button>)}</div>
        </>
      )}
    </div>
  );
}
