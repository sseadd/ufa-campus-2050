import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useCampus } from '../context/CampusContext';
import { useOverlayHost } from './useOverlayHost';

const shapes = [
  'M0 8 C15 8 18 1 35 2 S64 13 79 7 Q91 4 100 8 V16 H0Z',
  'M0 8 Q13 12 31 6 C54 -2 73 2 83 6 Q91 9 100 8 V16 H0Z',
  'M0 8 Q16 1 29 6 T60 7 Q78 0 100 8 V16 H0Z',
  'M0 8 Q19 13 31 8 T62 3 Q88 1 100 8 V16 H0Z',
];

export function SnowCap({ segments = 8 }: { segments?: number }) {
  const { winterEnabled } = useCampus();
  if (!winterEnabled) return null;
  return <span aria-hidden="true" className="snow-cap">
    {Array.from({ length: segments }, (_, i) => (
      <span key={i} className="snow-bank">
        <svg viewBox="0 0 100 16" preserveAspectRatio="none"><path d={shapes[i % shapes.length]} /></svg>
      </span>
    ))}
  </span>;
}

export function WinterOverlay() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const host = useOverlayHost() ?? document.body;

  // Снег прозрачен для кликов. Один обработчик на все шапки, без рендеров React.
  useEffect(() => {
    const caps = document.getElementsByClassName('snow-cap');
    let x = 0, y = 0, frame = 0;
    let active: Element | undefined;
    function update() {
      frame = 0;
      let next: Element | undefined;
      for (const cap of caps) {
        const r = cap.getBoundingClientRect();
        if (y < r.top || y > r.bottom + 6 || x < r.left || x >= r.right) continue;
        next = cap.children[Math.floor((x - r.left) / r.width * cap.childElementCount)];
        break;
      }
      if (next === active) return;
      active?.removeAttribute('data-melt');
      active = next;
      active?.setAttribute('data-melt', '');
    }
    function move(event: PointerEvent) {
      x = event.clientX;
      y = event.clientY;
      frame ||= requestAnimationFrame(update);
    }
    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      active?.removeAttribute('data-melt');
      active = undefined;
    }
    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    document.addEventListener('pointermove', move, options);
    document.addEventListener('pointerleave', clear, options);
    document.addEventListener('pointercancel', clear, options);
    document.addEventListener('pointerup', clear, options);
    window.addEventListener('scroll', clear, options);
    return () => { controller.abort(); clear(); };
  }, []);

  useEffect(() => {
    const node = canvas.current!;
    const context = node.getContext('2d');
    if (!context) return;
    const ctx = context;
    // Спрайт готовится один раз на все частицы, вне цикла кадров.
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 24;
    const brush = sprite.getContext('2d');
    if (!brush) return;
    const glow = brush.createRadialGradient(12,12,0,12,12,12);
    glow.addColorStop(0,'#ffffff');
    glow.addColorStop(0.53,'#fffffff2');
    glow.addColorStop(1,'#ffffff00');
    brush.fillStyle = glow;
    brush.fillRect(0,0,24,24);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const flakes = Array.from({length:180},()=>({
      x:Math.random(), y:Math.random(), r:1.4+Math.random()*3, phase:Math.random()*Math.PI*2,
    }));
    let width=0, height=0, count=0, frame=0, last=0, time=0;
    function draw(now:number) {
      const dt = last ? Math.min((now-last)/1000,0.05) : 0;
      last=now;
      time+=dt;
      ctx.clearRect(0,0,width,height);
      for (let i=0;i<count;i++) {
        const f=flakes[i];
        f.y=(f.y+dt*(22+f.r*15)/(height+8))%1;
        const x=f.x*width+12*Math.sin(time*0.85+f.phase);
        const y=f.y*(height+8)-4;
        ctx.drawImage(sprite,x-f.r,y-f.r,f.r*2,f.r*2);
      }
      if (!reduced.matches && !document.hidden) frame=requestAnimationFrame(draw);
    }
    function resize() {
      cancelAnimationFrame(frame);
      // Для мягких снежинок достаточно одного пикселя на CSS-пиксель.
      width=innerWidth;
      height=innerHeight;
      count=Math.min(flakes.length,Math.ceil(width*height/7600));
      node.width=width;
      node.height=height;
      last=0;
      draw(performance.now());
    }
    resize();
    window.addEventListener('resize',resize);
    document.addEventListener('visibilitychange',resize);
    reduced.addEventListener('change',resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize',resize);
      document.removeEventListener('visibilitychange',resize);
      reduced.removeEventListener('change',resize);
      node.width = node.height = sprite.width = sprite.height = 0;
    };
  },[host]);

  return createPortal(<canvas ref={canvas} aria-hidden="true" data-snow className="fixed inset-0 pointer-events-none z-30 h-dvh w-full"/>,host);
}
