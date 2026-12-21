import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Building2, ChevronDown, ChevronUp, Crosshair, Flower2, LandPlot, Layers,
  Maximize2, Minimize2, Minus, Mouse, Pause, Play, Plus, Route, Waves } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { AIR_CORRIDOR, BRIDGE, CITY_TOPICS, COURT, FUTURE_TRACKS, MAP_BUILDINGS, MARTEN_EGGS, ROUTE_TRACKS } from '../data/campusData';
import { MapMarkers } from './map/MapMarkers';
import { MapCard, Walks } from './map/MapCards';
import { SnowCap } from './WinterOverlay';
import type { Coordinates } from '../types/campus';
import { EraSwitch } from './EraSwitch';
import { buildingLabel, createMap, type Building, type MapStatus } from './map/mapController';
import './map/map.css';

const views = [
  { name:'Цветок курая', icon:Flower2, center:COURT, zoom:16, pitch:56, bearing:-25 },
  { name:'Склон и р. Белая', icon:Waves, center:[55.9333,54.7159] as Coordinates, zoom:14.8, pitch:58, bearing:-65 },
  { name:'План сверху', icon:LandPlot, center:[55.9347,54.7172] as Coordinates, zoom:15.2, pitch:0, bearing:0 },
];
const statusText = { loading:'Загрузка карты…', online:'Уфа · 3D', local:'Уфа · локальная карта', lost:'Восстановление 3D…', failed:'Карта недоступна' };
type Camera = Pick<typeof views[number],'center'|'pitch'|'bearing'|'zoom'>;

export default function CampusMap3D({ hint }: { hint: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const control = useRef<ReturnType<typeof createMap> | null>(null);
  const { era, setEra, selectedObjectId, setSelectedObjectId, mapFocusRequest, activeRouteId, setActiveRouteId,
    foundMartens, findMarten, setWinterEnabled, winterEnabled } = useCampus();
  const future = era === '2050';
  const reduced = !!useReducedMotion();
  const [status,setStatus] = useState<MapStatus>('loading');
  const [full,setFull] = useState(false);
  const [view,setView] = useState('');
  const [topic,setTopic] = useState(0);
  const [openPanel,setPanel] = useState<'city'|'walks'|null>(()=>window.innerWidth>860 ? 'walks' : null);
  const panel = !future && openPanel==='city' ? 'walks' : openPanel;
  const [unlock,setUnlock] = useState(false);
  const tracks = future ? FUTURE_TRACKS : ROUTE_TRACKS;
  const route = tracks.find(r=>r.id===activeRouteId);
  const egg = MARTEN_EGGS.find(e=>e.id===selectedObjectId);
  const folded = panel===null;
  const [paused,setPaused] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const selected = MAP_BUILDINGS.find(b => b.id === selectedObjectId);
  const ready = status === 'online' || status === 'local';
  function pickId(id:string) {
    setView('');
    const stop = route?.stops.find(s => s.buildingId === id);
    if (route && stop && !MAP_BUILDINGS.some(b => b.id === id)) {
      setSelectedObjectId(null);
      if (frame.current && frame.current.clientWidth <= 860) setPanel(null);
      control.current?.map.flyTo({ center: route.path[stop.pathIndex], zoom: id === 'future-eco-bridge' ? 15.6 : 16.5,
        pitch: 52, bearing: -25, duration: reduced ? 0 : 850 });
      return;
    }
    const marten = MARTEN_EGGS.find(e=>e.id===id);
    if (marten) {
      const last = !foundMartens.includes(id) && foundMartens.length===MARTEN_EGGS.length-1;
      setUnlock(last);
      findMarten(id);
      if (last) setWinterEnabled(true);
    } else if (selectedObjectId === id) control.current?.select(id);
    setSelectedObjectId(id);
  }
  const pick = useEffectEvent((building: Building) => pickId(building.id));
  function choose(id:string|null) {
    setSelectedObjectId(null);
    setView('');
    setPanel('walks');
    setActiveRouteId(id);
    if (route && route.id===id) requestAnimationFrame(()=>control.current?.fit(route.path));
    if (!id) control.current?.map.easeTo({...views[0],duration:reduced ? 0 : 700});
  }
  const locateMarten = useEffectEvent(() => {
    const target = MARTEN_EGGS.find(e=>!foundMartens.includes(e.id)) ?? MARTEN_EGGS[0];
    setSelectedObjectId(null);
    setActiveRouteId(null);
    setPanel(null);
    setView('');
    control.current?.map.flyTo({center:target.coordinates,zoom:16,pitch:52,bearing:-18,duration:reduced ? 0 : 1150});
  });

  useEffect(() => {
    const locate = () => locateMarten();
    window.addEventListener('campus:search-marten',locate);
    return () => window.removeEventListener('campus:search-marten',locate);
  },[]);

  useEffect(() => {
    const host = frame.current!;
    const node = container.current!;
    try {
      control.current = createMap(host,node,tip.current!,{
        status:setStatus, fullscreen:setFull, manual:() => setView(''),
        pick,
      });
    } catch (error) {
      console.error('Не удалось запустить MapLibre',error);
      node.replaceChildren();
      queueMicrotask(() => { if (!control.current) setStatus('failed'); });
    }
    return () => {
      control.current?.dispose();
      control.current = null;
    };
  },[attempt]);

  useEffect(() => { control.current?.configure(future,paused,reduced,winterEnabled); },[attempt,future,paused,reduced,winterEnabled]);
  useEffect(() => { control.current?.route(route?.path); },[attempt,route?.path]);
  useEffect(() => { control.current?.select(selectedObjectId); },[attempt,selectedObjectId,mapFocusRequest]);

  function fly({center,zoom,pitch,bearing}: Camera, name = '') {
    const map = control.current?.map;
    if (!map) return;
    setView(name);
    setSelectedObjectId(null);
    const narrow = map.getContainer().clientWidth <= 860;
    const panorama = zoom <= 15.2;
    const bridge = center === BRIDGE;
    const offset: [number,number] = [future && !folded && !narrow && !panorama ? 72 : 0, panorama ? -10 : bridge ? -30 : 45];
    if (narrow || panorama) setPanel(null);
    if (center===AIR_CORRIDOR.from) {
      setPanel(null);
      setActiveRouteId(null);
      requestAnimationFrame(()=>control.current?.fit([AIR_CORRIDOR.from,AIR_CORRIDOR.to],true));
      return;
    }
    const camera = {center,zoom,pitch,bearing,offset,duration:reduced ? 0 : 1100};
    map.flyTo(camera);
  }
  function zoomBy(step: number) {
    setView('');
    const map = control.current?.map;
    if (map) map.zoomTo(map.getZoom()+step,{duration:reduced ? 0 : 300});
  }
  const entry = CITY_TOPICS[topic];
  const fullLabel = full ? 'Свернуть карту' : 'На весь экран';
  return (<>
    <div ref={frame} className="campus-map relative w-full h-full rounded-3xl overflow-hidden border border-slate-200 bg-page shadow-sm"
      role="region" aria-label="Интерактивная карта кампуса" data-status={status} data-full={full}
      onKeyDown={event=>{
        if(event.key!=='Escape' || full) return;
        if (selectedObjectId) setSelectedObjectId(null);
        else setPanel(null);
      }}>
      <div ref={container} className="absolute inset-0" />
      <div ref={tip} hidden className="map-tip pointer-events-none absolute top-0 left-0 z-10 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white" />
      {!ready && <div role="status" className="absolute inset-0 grid place-content-center gap-4 bg-page px-6 text-center text-sm text-ink-muted">
        {status === 'failed' ? <>
          <p>Не удалось открыть 3D-карту. Проверьте поддержку WebGL 2 в браузере.</p>
          <button type="button" className="map-panel mx-auto px-5" onClick={() => { setStatus('loading'); setAttempt(a => a+1); }}>Повторить</button>
        </> : statusText[status]}
        <p className="text-xs">{hint}</p>
      </div>}
      {ready && <>
        <MapMarkers control={control} future={future} route={route} found={foundMartens} pick={pickId}/>
        <div className="map-hint map-panel absolute top-4 left-4 z-20 flex items-start gap-2.5 px-3 py-2 text-xs leading-relaxed text-ink-muted">
          <SnowCap segments={5} />
          <Mouse size={17} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
          <div><span role="status" className="font-semibold text-ink">{statusText[status]}</span>
            <span className="map-help block">{full ? 'Колесо меняет масштаб' : 'Удерживайте Ctrl или откройте на весь экран для зума колесом'} · Перетаскивайте правой кнопкой для наклона</span>
            <span className="map-short-help">{full ? ' · Зум колесом' : ' · Ctrl + колесо'}</span>
            {full && <span className="map-help block text-[11px]">{hint}</span>}
          </div>
        </div>
        <div className="map-tools absolute top-4 right-4 z-20 flex flex-col items-end gap-2">
          {full && <EraSwitch expanded idSuffix="map" era={era} onChange={setEra} />}
          <div className="map-presets map-panel relative flex flex-col p-1" role="group" aria-label="Ракурсы камеры">
            <SnowCap segments={4} />
            {views.map(({name,icon:Icon,...camera}) => (
              <button key={name} type="button" title={name} aria-label={name} aria-pressed={view===name} onClick={() => fly(camera,name)}>
                <Icon size={17} aria-hidden /><span>{name}</span>
              </button>
            ))}
          </div>
          <div className="map-actions map-panel flex p-1">
            <button type="button" aria-label="Приблизить" title="Приблизить" onClick={() => zoomBy(1)}><Plus size={18} /></button>
            <button type="button" aria-label="Отдалить" title="Отдалить" onClick={() => zoomBy(-1)}><Minus size={18} /></button>
            <button type="button" aria-label={fullLabel} title={fullLabel} onClick={() => void control.current?.fullscreen()}>
              {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}<span className="sr-only">{fullLabel}</span>
            </button>
          </div>
          <label className="map-picker map-panel relative flex cursor-pointer items-center gap-2 px-3 text-xs font-semibold">
            <Building2 size={16} aria-hidden />{selected ? buildingLabel(selected) : 'Корпуса'}<ChevronDown size={14} aria-hidden />
            <select className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label="Выбрать корпус" value={selected?.id ?? ''}
              onChange={event => {
                if (event.target.value) pickId(event.target.value);
                else setSelectedObjectId(null);
              }}>
              <option value="">Все корпуса</option>
              {MAP_BUILDINGS.map(b => <option key={b.id} value={b.id}>{buildingLabel(b)}</option>)}
            </select>
          </label>
        </div>
        <aside aria-label="Навигатор кампуса" className="map-guide map-panel absolute bottom-4 left-4 z-20 w-[356px] max-w-[calc(100%-2rem)]">
          <SnowCap />
          <div key={route?.id ?? 'routes'} className="map-panel-scroll">
          <div className="map-guide-title flex items-center p-1 gap-1">
            <button type="button" aria-expanded={panel==='walks'} aria-label="Маршруты по интересам" onClick={()=>{
              setPanel(panel==='walks' ? null : 'walks');
              if (route && panel!=='walks') {setSelectedObjectId(null);requestAnimationFrame(()=>control.current?.fit(route.path));}
            }}>
              <Route size={16}/>{future ? 'Маршруты' : 'Маршруты по интересам'}
              {panel==='walks' ? <ChevronDown size={14}/> : <ChevronUp size={14}/>}
            </button>
            {future && <button type="button" aria-expanded={panel==='city'} onClick={()=>setPanel(panel==='city'?null:'city')}><Layers size={16}/>Уфа 2050</button>}
          </div>
          <AnimatePresence initial={false} mode="wait">
          {panel && <motion.div key={panel} className="overflow-hidden"
            initial={{height:0, opacity:0}} animate={{height:'auto', opacity:1}} exit={{height:0, opacity:0}}
            transition={{duration:reduced ? 0 : 0.28, ease:[0.22,1,0.36,1]}}>
          {panel==='walks' && <Walks tracks={tracks} route={route} selectedId={selectedObjectId} choose={choose} pick={pickId}/>}
          {future && panel==='city' && <div id="city-topics" className="border-t border-border px-3 pb-3">
              <div className="line-key"><span>Кольцо электро-шаттлов</span><span>Коридор БАС</span></div>
              <div className="map-topics flex flex-wrap gap-x-1 py-1" role="group" aria-label="Городские проекты">
                {CITY_TOPICS.map((item,i) => <button type="button" key={item.title} aria-pressed={topic===i}
                  onClick={() => setTopic(i)}>{item.title}</button>)}
              </div>
              <p className="text-[13px] leading-[1.52] text-ink-muted" aria-live="polite">{entry.text}</p>
              <div className="mt-2 flex gap-1.5">
                <button type="button" className="flex grow items-center justify-center gap-2 rounded-xl bg-accent-ink text-xs font-semibold text-white" onClick={() => fly(entry)}>
                  <Crosshair size={16} />Показать на карте
                </button>
                {!reduced && <button type="button" className="grid size-11 place-items-center rounded-xl bg-slate-100" aria-label={paused ? 'Запустить шаттлы' : 'Остановить шаттлы'} title={paused ? 'Запустить шаттлы' : 'Остановить шаттлы'} onClick={() => setPaused(!paused)}>
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                </button>}
              </div>
            </div>}
          </motion.div>}
          </AnimatePresence>
          </div>
        </aside>
        <AnimatePresence key={era} mode="wait">
          {(selected || egg) && <motion.aside key={selectedObjectId} className="map-card map-panel" aria-label={egg?.place ?? selected?.name}
            initial={{opacity:0,x:reduced?0:16}} animate={{opacity:1,x:0}} exit={{opacity:0,x:reduced?0:12}} transition={{duration:reduced?0:0.18}}>
            <SnowCap />
            <div className="map-panel-scroll">
            <MapCard building={selected} egg={egg} unlocked={unlock && winterEnabled}
              close={()=>setSelectedObjectId(null)} exitFull={async()=>{if(full) await control.current?.fullscreen();}}/>
            </div>
          </motion.aside>}
        </AnimatePresence>
      </>}
    </div>
    {ready && !full && <p className="mt-2 px-2 text-xs text-ink-muted">{hint}</p>}
  </>);
}
