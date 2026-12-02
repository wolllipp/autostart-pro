import { useEffect, useRef, useState } from 'react';

const modelUrl = '/local-car/ford-gt.fbx';

export function CarStage() {
  const surface = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const target = surface.current;
    if (!target) return;

    const controller = new AbortController();
    let release: (() => void) | undefined;

    async function load(host: HTMLDivElement) {
      try {
        const response = await fetch(modelUrl, { method: 'HEAD', signal: controller.signal });
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
          throw new Error('Model unavailable');
        }
        const { mountCarScene } = await import('./carScene');
        if (controller.signal.aborted) return;
        const stop = await mountCarScene(host, modelUrl);
        if (controller.signal.aborted) stop();
        else release = stop;
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      }
    }

    const visibility = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      visibility.disconnect();
      void load(target);
    }, { rootMargin: '120px' });
    visibility.observe(target);
    return () => {
      controller.abort();
      visibility.disconnect();
      release?.();
    };
  }, []);

  if (unavailable) return null;
  return <figure className="car-stage" aria-label="Трёхмерная модель Ford GT">
    <div ref={surface} className="car-surface" aria-hidden="true" />
  </figure>;
}
