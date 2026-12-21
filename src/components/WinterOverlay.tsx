import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useCampus } from '../context/CampusContext';
import { useOverlayHost } from './useOverlayHost';

const shapes = [
  'M0 18 Q1 6 8 6 C14 -2 22 4 27 9 S42 10 51 15 C61 18 70 12 77 13 C85 14 86 5 94 8 Q100 9 100 19 C93 23 82 17 68 18 S41 17 24 19 Q2 24 0 18Z',
  'M0 19 C1 9 7 8 13 10 C20 11 25 16 39 16 Q43 17 36 18 C17 17 7 24 0 19Z M46 17 C57 13 64 16 72 9 S86 0 91 5 Q99 5 100 19 C94 24 86 17 79 19 S59 17 46 17Z',
  'M0 18 Q1 3 10 3 C19 2 18 10 29 11 C40 10 41 17 57 15 S73 8 81 10 C88 11 96 1 100 18 Q99 22 92 20 C75 16 64 19 52 18 S31 17 16 20 Q1 23 0 18Z',
];

export function SnowCap({ segments = 8 }: { segments?: number }) {
  const { winterEnabled } = useCampus();
  const id = useId();
  const variant = Array.from(id).reduce((sum,c)=>sum+c.charCodeAt(0),0) % shapes.length;
  if (!winterEnabled) return null;
  return <span aria-hidden="true" className="snow-cap">
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="size-full">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop offset="0.35" stopColor="#FFFFFF"/><stop offset="1" stopColor="#E2E8F0"/>
        </linearGradient>
        <mask id={`${id}-melt`}>
          <rect width="100" height="24" fill="white"/>
          {Array.from({length:segments},(_,i)=><ellipse key={i} className="snow-bank"
            cx={(i+0.5)*100/segments} cy="3" rx={78/segments} ry="19" fill="black"/>)}
        </mask>
      </defs>
      <path d={shapes[variant]} fill={`url(#${id})`} mask={`url(#${id}-melt)`}/>
    </svg>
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
        const banks = cap.getElementsByClassName('snow-bank');
        next = banks[Math.floor((x - r.left) / r.width * banks.length)];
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
