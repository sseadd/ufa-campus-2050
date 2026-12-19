import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function WinterOverlay() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [host,setHost] = useState<Element>(document.body);

  // В полноэкранном режиме браузер показывает только потомков карты.
  useEffect(() => {
    const map = document.querySelector('.campus-map');
    const sync = () => setHost(document.fullscreenElement ?? (map?.matches('[data-expanded="true"]') ? map : document.body));
    const observer = new MutationObserver(sync);
    if (map) observer.observe(map,{attributes:true,attributeFilter:['data-expanded']});
    document.addEventListener('fullscreenchange',sync);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange',sync);
    };
  },[]);

  useEffect(() => {
    const node = canvas.current!;
    const context = node.getContext('2d');
    if (!context) return;
    const ctx = context;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const flakes = Array.from({length:180},()=>({
      x:Math.random(), y:Math.random(), r:1+Math.random()*2.2, phase:Math.random()*Math.PI*2,
    }));
    let width=0, height=0, count=0, frame=0, last=0, time=0;
    function draw(now:number) {
      const dt = last ? Math.min((now-last)/1000,0.05) : 0;
      last=now;
      time+=dt;
      ctx.clearRect(0,0,width,height);
      ctx.beginPath();
      for (let i=0;i<count;i++) {
        const f=flakes[i];
        f.y=(f.y+dt*(22+f.r*15)/(height+8))%1;
        const x=f.x*width+12*Math.sin(time*0.85+f.phase);
        const y=f.y*(height+8)-4;
        ctx.moveTo(x+f.r,y);
        ctx.arc(x,y,f.r,0,Math.PI*2);
      }
      ctx.fill();
      ctx.stroke();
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
      ctx.fillStyle='rgba(255,255,255,.88)';
      ctx.strokeStyle='rgba(2,132,199,.28)';
      ctx.lineWidth=.85;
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
    };
  },[host]);

  return createPortal(<canvas ref={canvas} aria-hidden="true" data-snow className="fixed inset-0 pointer-events-none z-40 h-dvh w-full"/>,host);
}
