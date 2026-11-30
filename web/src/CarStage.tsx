/// <reference types="vite/client" />
import { useEffect, useRef, useState } from 'react';

export function CarStage() {
  const track = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const target = surface.current;
    const timeline = track.current;
    if (!target || !timeline || import.meta.env.VITE_LOCAL_CAR !== '1') return;
    let disposed = false;
    let release: (() => void) | undefined;
    const visibility = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      visibility.disconnect();
      void import('./carScene').then(async ({ mountCarScene }) => {
        if (disposed) return;
        const stop = await mountCarScene(target, timeline, () => !disposed && setReady(true));
        if (disposed) stop();
        else release = stop;
      }).catch(() => undefined);
    }, { rootMargin: '250px' });
    visibility.observe(target);
    return () => {
      disposed = true;
      visibility.disconnect();
      release?.();
    };
  }, []);

  return <div ref={track} className={ready ? 'car-track car-track-ready' : 'car-track'}>
    <figure className="car-stage" aria-label="Ford GT. При прокрутке загораются фары, автомобиль поворачивает и уезжает.">
      <img className="car-fallback" src="/training-car.webp" srcSet="/training-car-small.webp 640w, /training-car.webp 1600w"
        sizes="(max-width: 640px) 90vw, 1040px" alt="" />
      <div ref={surface} className="car-surface" aria-hidden="true" />
    </figure>
  </div>;
}
