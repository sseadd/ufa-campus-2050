import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Building2, ChevronDown, ChevronUp, Crosshair, Flower2, LandPlot, Layers,
  Maximize2, Minimize2, Minus, Mouse, Pause, Play, Plus, Waves } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { BRIDGE, CITY_TOPICS, COURT, MAP_BUILDINGS } from '../data/campusData';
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

export default function CampusMap3D() {
  const frame = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const control = useRef<ReturnType<typeof createMap> | null>(null);
  const { era, setEra, selectedObjectId, setSelectedTower, setSelectedObjectId, mapFocusRequest } = useCampus();
  const future = era === '2050';
  const reduced = !!useReducedMotion();
  const [status,setStatus] = useState<MapStatus>('loading');
  const [full,setFull] = useState(false);
  const [view,setView] = useState('');
  const [topic,setTopic] = useState(0);
  const [folded,setFolded] = useState(false);
  const [paused,setPaused] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const selected = MAP_BUILDINGS.find(b => b.id === selectedObjectId);
  const ready = status === 'online' || status === 'local';
  const pick = useEffectEvent((building: Building) => {
    setView('');
    if (selectedObjectId === building.id) control.current?.select(building.id);
    else if (building.kind === 'tower') setSelectedTower(building.id);
    else setSelectedObjectId(building.id);
    if (frame.current && frame.current.clientWidth < 710) setFolded(true);
  });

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

  useEffect(() => { control.current?.configure(future,paused,reduced); },[attempt,future,paused,reduced]);
  useEffect(() => { control.current?.select(selectedObjectId); },[attempt,selectedObjectId,mapFocusRequest]);

  function fly({center,zoom,pitch,bearing}: Camera, name = '') {
    const map = control.current?.map;
    if (!map) return;
    setView(name);
    setSelectedObjectId(null);
    const narrow = map.getContainer().clientWidth < 710;
    const panorama = zoom <= 15.2;
    const bridge = center === BRIDGE;
    const offset: [number,number] = [future && !folded && !narrow && !panorama ? 72 : 0, panorama ? -10 : bridge ? -30 : 45];
    if (future && (narrow || panorama)) setFolded(true);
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
  return (
    <div ref={frame} className="campus-map relative w-full h-[82vh] min-h-[600px] max-h-[860px] rounded-3xl overflow-hidden border border-slate-200 bg-page shadow-sm"
      role="region" aria-label="Интерактивная карта кампуса" data-status={status} data-full={full}>
      <div ref={container} className="absolute inset-0" />
      <div ref={tip} hidden className="map-tip pointer-events-none absolute top-0 left-0 z-10 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white" />
      {!ready && <div role="status" className="absolute inset-0 grid place-content-center gap-4 bg-page px-6 text-center text-sm text-ink-muted">
        {status === 'failed' ? <>
          <p>Не удалось открыть 3D-карту. Проверьте поддержку WebGL 2 в браузере.</p>
          <button type="button" className="map-panel mx-auto px-5" onClick={() => { setStatus('loading'); setAttempt(a => a+1); }}>Повторить</button>
        </> : statusText[status]}
      </div>}
      {ready && <>
        <div className="map-hint map-panel absolute top-4 left-4 z-20 flex items-start gap-2.5 px-3 py-2 text-xs leading-relaxed text-ink-muted">
          <Mouse size={17} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
          <div><span role="status" className="font-semibold text-ink">{statusText[status]}</span>
            <span className="map-help block">{full ? 'Колесо меняет масштаб' : 'Удерживайте Ctrl или откройте на весь экран для зума колесом'} · Перетаскивайте правой кнопкой для наклона</span>
            <span className="map-short-help">{full ? ' · Зум колесом' : ' · Ctrl + колесо'}</span>
          </div>
        </div>
        <div className="map-tools absolute top-4 right-4 z-20 flex flex-col items-end gap-2">
          {full && <EraSwitch expanded idSuffix="map" era={era} onChange={setEra} />}
          <div className="map-presets map-panel flex flex-col p-1" role="group" aria-label="Ракурсы камеры">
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
            <select className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label="Выбрать корпус" value={selectedObjectId ?? ''}
              onChange={event => {
                setView('');
                if (frame.current && frame.current.clientWidth < 710) setFolded(true);
                setSelectedObjectId(event.target.value || null);
              }}>
              <option value="">Все корпуса</option>
              {MAP_BUILDINGS.map(b => <option key={b.id} value={b.id}>{buildingLabel(b)}</option>)}
            </select>
          </label>
        </div>
        <AnimatePresence>
          {future && <motion.aside key="city" aria-label="Уфа 2050: Трансформация среды" className="map-guide map-panel absolute bottom-4 left-4 z-20 w-[370px] max-w-[calc(100%-2rem)]"
            initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}} transition={{duration:reduced ? 0 : 0.22}}>
            <button type="button" aria-expanded={!folded} aria-controls="city-topics" className="map-guide-title flex w-full items-center gap-2 px-3 text-left font-semibold" onClick={() => setFolded(!folded)}>
              <Layers size={17} className="shrink-0 text-accent-ink" aria-hidden />
              <span className="grow">Уфа <span className="font-mono">2050</span>: Трансформация среды</span>
              {folded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            <div id="city-topics" hidden={folded} className="border-t border-border px-3 pb-3">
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
            </div>
          </motion.aside>}
        </AnimatePresence>
      </>}
    </div>
  );
}
