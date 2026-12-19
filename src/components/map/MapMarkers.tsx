import { useLayoutEffect, useRef, type RefObject } from 'react';
import { Check } from 'lucide-react';
import { AIR_HUBS, MAP_BUILDINGS, MAP_LABELS, MARTEN_EGGS } from '../../data/campusData';
import type { Coordinates, RouteTrack } from '../../types/campus';
import type { createMap } from './mapController';

type Props = {
  control: RefObject<ReturnType<typeof createMap> | null>;
  route?: RouteTrack;
  future: boolean;
  found: string[];
  pick: (id: string) => void;
};

function Marten() {
  return <svg viewBox="0 0 48 36" width="34" aria-hidden="true">
    <path fill="currentColor" d="M2 14 8 10 10 5 14 10 24 12 32 17 37 15 40 6 46 3 45 14 40 21 33 23 37 30 30 30 27 24 22 31 16 31 23 22 14 20 8 27 3 26 10 18 4 17Z"/>
    <path fill="var(--fur)" d="M14 10 23 22 32 17 24 12ZM33 23 40 21 45 14 37 15ZM8 10 14 10 10 5Z"/>
    <path fill="var(--accent-gold)" d="M10 18 14 10 18 16 14 20ZM37 15 46 3 40 6Z"/>
    <circle cx="8" cy="13" r="1.1" fill="white"/>
  </svg>;
}

const labels = MAP_LABELS.filter(([name]) => MAP_BUILDINGS.some(b => b.name === name));

export function MapMarkers({control,route,future,found,pick}: Props) {
  const group = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const api = control.current;
    if (!api) return;
    const {map,hubs} = api;
    const root = group.current!;
    const frame = root.parentElement!;
    // При наклоне даже удалённые друг от друга точки могут совпасть на экране.
    // Сначала резервируем панели, затем остановки, хабы, куниц и подписи.
    const nodes = Array.from(root.children, child => {
      const el = child as HTMLElement;
      return {el, point:el.dataset.point?.split(',').map(Number) as Coordinates | undefined,
        hub:Number(el.dataset.hub), w:el.offsetWidth/2,h:el.offsetHeight/2};
    });
    let obstacles: {x:number;y:number;w:number;h:number}[] = [];
    function layout() {
      root.toggleAttribute('data-close',map.getZoom()>=15.7);
      const boxes = obstacles.slice();
      const width = root.clientWidth, height = root.clientHeight;
      for (const {el,point,hub,w,h} of nodes) {
        const pos = point ? map.project(point) : null;
        const x = pos?.x ?? hubs[hub]?.[0]*width;
        const y = pos ? pos.y - (el.classList.contains('building-pin') ? 40 : 0) : hubs[hub]?.[1]*height;
        const visible = x>w && y>h && x<width-w && y<height-h &&
          !boxes.some(b=>Math.abs(x-b.x)<b.w+w+4 && Math.abs(y-b.y)<b.h+h+4);
        const visibility = visible ? 'visible' : 'hidden';
        if (el.style.visibility !== visibility) el.style.visibility = visibility;
        if (!visible) continue;
        const translate = `${Math.round(x-w)}px ${Math.round(y-h)}px`;
        if (el.style.translate !== translate) el.style.translate = translate;
        boxes.push({x,y,w,h});
      }
    }
    function measure() {
      const rect = root.getBoundingClientRect();
      obstacles = Array.from(frame.querySelectorAll('.map-panel, [data-era-switch], .maplibregl-ctrl-attrib, .map-tip:not([hidden])'),el=>{
        const r = el.getBoundingClientRect();
        const left = el.classList.contains('map-card') ? (el as HTMLElement).offsetLeft : r.left-rect.left;
        return {x:left+r.width/2,y:r.top-rect.top+r.height/2,w:r.width/2,h:r.height/2};
      }).filter(b=>b.w>0);
      for (const node of nodes) { node.w=node.el.offsetWidth/2; node.h=node.el.offsetHeight/2; }
      layout();
    }
    const sizes = new ResizeObserver(measure);
    const panels = new MutationObserver(observe);
    function observe() {
      sizes.disconnect();
      sizes.observe(root);
      frame.querySelectorAll('.map-panel, [data-era-switch], .maplibregl-ctrl-attrib, .map-tip').forEach(el=>sizes.observe(el));
      measure();
    }
    observe();
    panels.observe(frame,{childList:true});
    panels.observe(frame.querySelector('.map-tip')!,{attributes:true});
    map.on('render',layout);
    return () => { map.off('render',layout); sizes.disconnect(); panels.disconnect(); };
  },[control,route,future]);
  return <div ref={group} className="map-pins absolute inset-0 pointer-events-none">
    {route?.stops.map((stop,i)=><button type="button" className="walk-pin" key={stop.buildingId}
      data-point={route.path[stop.pathIndex ?? (i ? route.path.length-1 : 0)].join(',')}
      aria-label={`${i+1}. ${stop.title}`} onClick={()=>pick(stop.buildingId)}><span>{i+1}</span></button>)}
    {future && AIR_HUBS.map((name,i)=><span key={name} data-hub={i} className="hub-pin">{name}</span>)}
    {MARTEN_EGGS.map(egg=><button key={egg.id} type="button" className="egg-pin" data-point={egg.coordinates.join(',')}
      aria-label={`Куница: ${egg.place}`} data-found={found.includes(egg.id)} onClick={()=>pick(egg.id)}>
      {found.includes(egg.id) ? <Check size={16} strokeWidth={3}/> : <Marten/>}
    </button>)}
    {labels.map(([name,point])=><span key={name} data-point={point.join(',')} className="building-pin">{name}</span>)}
  </div>;
}
