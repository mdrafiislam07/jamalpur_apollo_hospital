'use client';
import { useEffect, useRef, useState, useCallback } from 'react';

// Cloudinary banner er jonno screen onujayi choto size (onno URL hole null => ager moto)
const CLD_T = /\/image\/upload\/w_1920,c_limit,q_auto(?::best)?,f_auto\//;
const cldSet = (url, widths, extra) => widths
  .map((w) => `${url.replace(CLD_T, `/image/upload/w_${w},${extra},q_auto,f_auto/`)} ${w}w`)
  .join(', ');
function responsive(url) {
  if (!CLD_T.test(url)) return null;
  return {
    // choto phone: CSS je ongsho dekhay (25:17, majhkhan theke) shudhu shetai download hoy
    phone: cldSet(url, [360, 540, 720, 828, 1080], 'c_lfill,ar_25:17,g_center'),
    wide: cldSet(url, [960, 1280, 1600, 1920], 'c_limit'),
    src: url.replace(CLD_T, '/image/upload/w_1920,c_limit,q_auto,f_auto/')
  };
}

// Full-width hero banner slider. slides = [{ url, alt }]
// Auto change (default 5s), dots, arrows, hover/touch pause, swipe, tab hidden hole pause.
export default function HeroSlider({ slides = [], interval = 5000 }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const seen = useRef(new Set());
  const n = slides.length;

  const go = useCallback((d) => setI((v) => (v + d + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => {
      if (!document.hidden) setI((v) => (v + 1) % n);
    }, interval);
    return () => clearInterval(t);
  }, [n, paused, interval]);

  if (!n) return null;

  // shudhu ekhonkar ar porer banner load hoy; ekbar load hole theke jay
  seen.current.add(i);
  seen.current.add((i + 1) % n);

  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; setPaused(true); };
  const onTouchEnd = (e) => {
    if (touchX.current != null) {
      const dx = e.changedTouches[0].clientX - touchX.current;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    }
    touchX.current = null;
    setPaused(false);
  };

  return (
    <section
      className="hs"
      aria-roledescription="carousel"
      aria-label="Hospital banners"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="hs-track">
        {slides.map((s, k) => {
          const r = responsive(s.url);
          return (
            <div key={k} className={`hs-slide${k === i ? ' on' : ''}`} aria-hidden={k !== i}>
              <span className="hs-bg" aria-hidden="true" />
              {seen.current.has(k) && (
                <picture style={{ display: 'contents' }}>
                  {r && <source media="(max-width: 529px)" srcSet={r.phone} sizes="100vw" />}
                  <img
                    src={r ? r.src : s.url}
                    srcSet={r ? r.wide : undefined}
                    sizes={r ? '(max-width: 768px) 170vw, 100vw' : undefined}
                    alt={s.alt || `Banner ${k + 1}`}
                    loading={k === 0 ? 'eager' : 'lazy'}
                    fetchPriority={k === 0 ? 'high' : 'low'}
                    draggable="false"
                  />
                </picture>
              )}
            </div>
          );
        })}
      </div>
      {n > 1 && (
        <>
          <button type="button" className="hs-arrow prev" onClick={() => go(-1)} aria-label="Previous banner">‹</button>
          <button type="button" className="hs-arrow next" onClick={() => go(1)} aria-label="Next banner">›</button>
          <div className="hs-dots">
            {slides.map((_, k) => (
              <button key={k} type="button" className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Banner ${k + 1}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}