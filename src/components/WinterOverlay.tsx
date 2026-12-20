import { useEffect, useRef, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useCampus } from '../context/CampusContext';
import { useOverlayHost } from './useOverlayHost';

const shapes = [
  'M0 8 Q12 3 32 5 T65 5 Q80 3 100 8 V16 H0Z',
  'M0 8 Q13 10 31 6 C54 0 73 2 83 6 Q91 9 100 8 V16 H0Z',
  'M0 8 Q16 4 29 7 T60 7 Q72 5 100 8 V16 H0Z',
  'M0 8 Q19 11 31 8 T62 5 Q88 4 100 8 V16 H0Z',
];

export function SnowCap({ segments = 8 }: { segments?: number }) {
  const { winterEnabled } = useCampus();
  const pending = useRef(new Map<HTMLElement, number>());
  useEffect(() => {
    const timers = pending.current;
    return () => {
      timers.forEach(id => window.clearTimeout(id));
      timers.clear();
    };
  }, [winterEnabled]);
  function melt(event: PointerEvent<HTMLSpanElement>) {
    const bank = event.currentTarget;
    window.clearTimeout(pending.current.get(bank));
    pending.current.delete(bank);
    bank.dataset.melt = '';
  }
  function settle(event: PointerEvent<HTMLSpanElement>) {
    const bank = event.currentTarget;
    if (pending.current.has(bank)) return;
    // Даже короткое касание должно успеть растопить снег до начала восстановления.
    pending.current.set(bank, window.setTimeout(() => {
      delete bank.dataset.melt;
      pending.current.delete(bank);
    }, 240));
  }
  if (!winterEnabled) return null;
  return <span aria-hidden="true" className="snow-cap">
    {Array.from({ length: segments }, (_, i) => (
      <span key={i} className="snow-bank"
        onPointerEnter={melt}
        onPointerDown={event => {
          const bank = event.currentTarget;
          melt(event);
          if (bank.hasPointerCapture(event.pointerId)) bank.releasePointerCapture(event.pointerId);
        }}
        onPointerUp={event => { if (event.pointerType === 'touch') settle(event); }}
        onPointerLeave={settle} onPointerCancel={settle}>
        <svg viewBox="0 0 100 16" preserveAspectRatio="none"><path d={shapes[i % shapes.length]} /></svg>
      </span>
    ))}
  </span>;
}

export function WinterOverlay() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const host = useOverlayHost() ?? document.body;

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
      alpha:0.55+Math.random()*0.4,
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
        ctx.globalAlpha=f.alpha;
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
