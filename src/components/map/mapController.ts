import { LngLatBounds, Map, setWorkerUrl, type MapLayerMouseEvent } from 'maplibre-gl';
import type { Coordinates } from '../../types/campus';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { CAMPUS_CENTER, COURT, MAP_BUILDINGS } from '../../data/campusData';
import { daylightStyle, localStyle, setupCampusLayers } from './campusLayers';

setWorkerUrl(workerUrl);
const POSITRON = 'https://tiles.openfreemap.org/styles/positron';
const layer = 'campus-buildings';
export type MapStatus = 'loading' | 'online' | 'local' | 'lost' | 'failed';
export type Building = typeof MAP_BUILDINGS[number];
export const buildingLabel = (b: Building) => `${b.name} · ${b.id === 'iq-park' ? '7 и 15' : b.floors} эт.`;

type Handlers = {
  status: (status: MapStatus) => void;
  pick: (building: Building) => void;
  fullscreen: (active: boolean) => void;
  manual: () => void;
};

export function createMap(frame: HTMLElement, container: HTMLElement, tooltip: HTMLElement, handlers: Handlers) {
  const map = new Map({
    container, center: CAMPUS_CENTER, zoom:15.35, pitch:54, bearing:-28,
    maxPitch:70, minZoom:12.5, maxZoom:18.5, maxBounds:[[55.889,54.693],[55.972,54.748]],
    pixelRatio:Math.min(window.devicePixelRatio,1.5), scrollZoom:false, cooperativeGestures:true,
    attributionControl:{ compact:true, customAttribution:'<a href="https://maplibre.org/" target="_blank">MapLibre</a>' },
    locale:{ 'Map.Title':'3D-карта кампуса Уфы', 'AttributionControl.ToggleAttribution':'Источники данных',
      'CooperativeGesturesHandler.WindowsHelpText':'Удерживайте Ctrl для масштабирования',
      'CooperativeGesturesHandler.MacHelpText':'Удерживайте ⌘ для масштабирования',
      'CooperativeGesturesHandler.MobileHelpText':'Перемещайте карту двумя пальцами' },
  });
  map.scrollZoom.disable();
  // В v6 compact начинает с раскрытого <details>. Открытие и закрытие
  // по нажатию и с клавиатуры по-прежнему обрабатывает MapLibre.
  const attribution = container.querySelector<HTMLDetailsElement>('.maplibregl-ctrl-attrib');
  if (attribution) {
    attribution.open = false;
    attribution.classList.remove('maplibregl-compact-show');
  }
  const events = new AbortController();
  const {signal} = events;
  let layers: ReturnType<typeof setupCampusLayers> | undefined;
  const hubs: number[][] = [];
  let path: Coordinates[] | undefined;
  function fit(points: Coordinates[], air = false) {
    framed = true;
    const bounds = new LngLatBounds();
    points.forEach(point => bounds.extend(point));
    const mobile = frame.clientWidth <= 860;
    const bottom = frame.querySelector<HTMLElement>('.map-guide')?.offsetHeight ?? 0;
    const top = frame.dataset.full==='true' ? 198 : 136;
    const padding = mobile ? {left:air?68:36,right:air?68:36,top,bottom:Math.min(container.clientHeight-top-72,bottom+76)}
      : {left:air ? 140 : 414,right:210,top:110,bottom:120};
    map.fitBounds(bounds,{padding,pitch:52,bearing:0,maxZoom:air ? 15.5 : 17,duration:reduced ? 0 : 1050});
  }
  function route(next?: Coordinates[]) {
    path = next;
    layers?.route(path);
    if (path && layers) fit(path);
  }
  let offline = false;
  let tileTimer = 0;
  let visible = false;
  let hovered: string | undefined;
  let selected: string | null = null;
  let framed = false;
  let target = 0;
  let progress = 0;
  let from = 0;
  let start = 0;
  let phase = 0;
  let last = 0;
  let paused = false;
  let winter = false;
  let reduced = false;
  let frameId = 0;
  function stop() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    last = 0;
  }
  function schedule() {
    if (!frameId && layers && visible && !document.hidden && (progress !== target || (target && !paused && !reduced))) {
      frameId = requestAnimationFrame(tick);
    }
  }
  function tick(now: number) {
    frameId = 0;
    if (!layers) return;
    if (progress !== target) {
      start ||= now;
      const t = reduced ? 1 : Math.min(1,(now-start)/(target ? 1200 : 700));
      progress = t === 1 ? target : from + (target-from)*(1-(1-t)**3);
      layers.grow(progress,now);
    } else if (target && !paused && !reduced) {
      if (!last || now-last >= 1000/30-1) {
        if (last) phase = (phase+(now-last)/60000)%1;
        layers.move(phase);
        last = now;
      }
    }
    schedule();
  }
  function configure(
    future: boolean,
    pause: boolean,
    reduceMotion: boolean,
    snow: boolean,
  ) {
    if (winter!==snow || +future!==target) layers?.theme(future,snow);
    winter = snow;
    paused = pause;
    reduced = reduceMotion;
    if (+future !== target) {
      from = progress;
      target = +future;
      start = 0;
    }
    stop();
    schedule();
  }
  function frameCampus() {
    if (!layers || framed || !visible) return;
    framed = true;
    // Оставляем место для панелей управления на узком экране.
    const point = map.project(COURT);
    if (point.x > container.clientWidth - 150 || point.y > container.clientHeight - 150) {
      map.easeTo({ center:COURT, offset:frame.clientWidth>860 ? [70,0] : [0,0], duration: reduced ? 0 : 950 });
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { frameCampus(); schedule(); } else stop();
  });
  observer.observe(frame);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : schedule(), {signal});

  function select(id: string | null, focus = true) {
    if (layers && selected) map.setFeatureState({source:'campus',id:selected},{selected:false});
    selected = id;
    const building = MAP_BUILDINGS.find(b => b.id === id);
    if (!layers || !building) return;
    map.setFeatureState({source:'campus',id:building.id},{selected:true});
    if (focus) {
      framed = true;
      const genome = building.id==='genome-center';
      map.easeTo({ center:building.center, zoom:Math.max(genome ? 17.5 : 16.6,map.getZoom()),
        pitch:genome ? 40 : Math.max(45,map.getPitch()), ...(genome && {bearing:10}),
        offset:frame.clientWidth<=860 ? [0,-54] : [0,55], duration:reduced ? 0 : 820 });
    }
  }
  function leave() {
    if (hovered && layers) map.setFeatureState({source:'campus',id:hovered},{hover:false});
    hovered = undefined;
    map.getCanvas().style.cursor = '';
    tooltip.hidden = true;
  }
  const hit = (event: MapLayerMouseEvent) => MAP_BUILDINGS.find(b => b.id === event.features?.[0]?.id);
  function hover(event: MapLayerMouseEvent) {
    const building = hit(event);
    if (!building || !layers || map.isMoving()) return leave();
    if (hovered !== building.id) {
      leave();
      hovered = building.id;
      map.setFeatureState({source:'campus',id:hovered},{hover:true});
      map.getCanvas().style.cursor = 'pointer';
      tooltip.textContent = buildingLabel(building);
      tooltip.hidden = false;
    }
    const x = Math.max(8,Math.min(event.point.x+12, container.clientWidth-tooltip.offsetWidth-8));
    const y = event.point.y < 60 ? event.point.y+16 : event.point.y-48;
    tooltip.style.transform = `translate(${x}px,${y}px)`;
  }
  function click(event: MapLayerMouseEvent) {
    const building = hit(event);
    if (building) handlers.pick(building);
  }
  function manual() { framed = true; handlers.manual(); }
  map.on('mousemove',layer,hover);
  map.on('mouseleave',layer,leave);
  map.on('click',layer,click);
  map.on('movestart',leave);
  map.on('dragstart',manual);
  map.on('rotatestart',e => { if (e.originalEvent) manual(); });
  map.on('zoomstart',e => { if (e.originalEvent) manual(); });

  let hintTimer = 0;
  let modifier = false;
  const expanded = () => document.fullscreenElement === frame || frame.dataset.expanded === 'true';
  function syncZoom(enabled: boolean) {
    if (expanded() || enabled) map.scrollZoom.enable();
    else map.scrollZoom.disable();
    if (expanded() || enabled) map.cooperativeGestures.disable();
    else if (!map.cooperativeGestures.isEnabled()) map.cooperativeGestures.enable();
  }
  function keys(e: KeyboardEvent) {
    modifier = e.ctrlKey || e.metaKey;
    syncZoom(modifier);
    if (e.key === 'Escape' && frame.dataset.expanded === 'true') setExpanded(false);
  }
  function resize() {
    const full = expanded();
    handlers.fullscreen(full);
    syncZoom(modifier);
    map.resize();
  }
  function setExpanded(active: boolean) {
    frame.dataset.expanded = String(active);
    resize();
  }
  async function fullscreen() {
    if (document.fullscreenElement === frame) return document.exitFullscreen();
    if (expanded()) return setExpanded(false);
    try { await frame.requestFullscreen(); }
    catch { if (!signal.aborted) setExpanded(true); }
  }
  document.addEventListener('fullscreenchange',resize,{signal});
  window.addEventListener('keydown',keys,{signal});
  window.addEventListener('keyup',keys,{signal});
  window.addEventListener('blur',() => { modifier = false; syncZoom(false); },{signal});
  container.addEventListener('wheel',e => {
    syncZoom(e.ctrlKey || e.metaKey);
    clearTimeout(hintTimer);
    frame.toggleAttribute('data-wheel',!map.scrollZoom.isEnabled());
    hintTimer = window.setTimeout(() => {
      frame.removeAttribute('data-wheel');
      syncZoom(modifier);
    },1200);
  },{capture:true,passive:true,signal});

  function fallback() {
    if (offline || signal.aborted) return;
    offline = true;
    clearTimeout(timer);
    clearTimeout(tileTimer);
    stop();
    leave();
    layers = undefined;
    map.setStyle(localStyle(),{diff:false});
  }
  function ready() {
    clearTimeout(timer);
    // При восстановлении WebGL MapLibre возвращает сериализуемые слои из снимка.
    if (map.getSource('campus')) {
      for (const id of ['walk-edge','walk-line','future-air','place-names','future-loop','future-shuttles','campus-shadow','campus-buildings','future-city']) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      for (const id of ['walk','places','loop','shuttles','campus','city']) map.removeSource(id);
    }
    layers = setupCampusLayers(map,hubs);
    layers.theme(Boolean(target),winter);
    if (path) { layers.route(path); if (!framed && !selected) fit(path); }
    // Сам JSON стиля иногда доступен, а TileJSON или тайлы заблокированы.
    // Не оставляем зрителя с одним кварталом на пустой подложке.
    if (!offline) {
      clearTimeout(tileTimer);
      // На обработку загруженных векторных тайлов не распространяется дедлайн стиля.
      tileTimer = window.setTimeout(fallback,6500);
    }
    if (progress) { layers.grow(progress,performance.now()); layers.move(phase); }
    handlers.status(offline ? 'local' : 'online');
    select(selected,!framed);
    frameCampus();
    schedule();
  }
  map.on('style.load', ready);
  map.on('sourcedata',event => {
    if (event.sourceId === 'openmaptiles' && event.coord) {
      clearTimeout(tileTimer);
    }
  });
  map.on('error',e => {
    if (!offline && (!layers || ('sourceId' in e && e.sourceId === 'openmaptiles'))) fallback();
    else console.error('Карта кампуса:',e.error);
  });
  map.on('webglcontextlost',() => {
    clearTimeout(tileTimer);
    stop();
    layers = undefined;
    handlers.status('lost');
  });
  window.addEventListener('offline',fallback,{signal});
  const timer = window.setTimeout(fallback,2500);
  if (!navigator.onLine) fallback();
  else map.setStyle(POSITRON,{diff:false, transformStyle:(_,style) => daylightStyle(style)});
  return {
    map, configure, select, fullscreen, route, fit, hubs,
    dispose() {
      events.abort();
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(tileTimer);
      clearTimeout(hintTimer);
      stop();
      map.off('mousemove',layer,hover);
      map.off('mouseleave',layer,leave);
      map.off('click',layer,click);
      map.off('style.load',ready);
      map.remove();
    },
  };
}
