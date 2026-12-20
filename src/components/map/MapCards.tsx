import { Building2, Dna, Drone, Gamepad2, RotateCcw, Snowflake, X } from 'lucide-react';
import { BUILD_STATUS, LABS, MAIN_TOWER } from '../../data/campusData';
import { useCampus } from '../../context/CampusContext';
import type { MartenEasterEgg, RouteTrack } from '../../types/campus';
import type { Building } from './mapController';

const icons = {architect:Building2,'uas-engineer':Drone,'berloga-developer':Gamepad2,bioengineer:Dna};

export function Walks({tracks,route,selectedId,choose,pick}: {tracks:RouteTrack[];route?:RouteTrack;selectedId:string|null;choose:(id:string|null)=>void;pick:(id:string)=>void}) {
  const routeBuildingSelected = !!route && route.stops.some(stop => stop.buildingId === selectedId);
  return <div className="walks border-t border-border p-2">
    {!route ? tracks.map(item=>{
      const Icon = icons[item.recommendedFor];
      return <button type="button" className="walk-choice" key={item.id} onClick={()=>choose(item.id)}>
        <span className="flex w-full items-center gap-2"><Icon size={17} className="shrink-0 text-accent"/>{item.title}<small className="ml-auto shrink-0 font-mono">{item.durationMin} мин</small></span>
        <span className="text-xs font-normal leading-snug text-slate-500">{item.description}</span>
      </button>;
    }) : <>
      <div aria-live="polite" className="px-2 pt-1">
        <h3 className="font-semibold">{route.title}</h3>
        <p className="font-mono text-xs text-accent-ink mt-1">{route.distanceKm.toLocaleString('ru-RU', {minimumFractionDigits: 2})} км / ≈ {route.durationMin} мин пешком</p>
      </div>
      <ol className="my-1">{route.stops.map((stop,i)=><li key={stop.buildingId}>
        <button type="button" onClick={()=>pick(stop.buildingId)}><span>{i+1}</span>{stop.title}</button>
      </li>)}</ol>
      <div className="flex gap-1">
        <button type="button" className="text-accent-ink bg-accent-soft" onClick={()=>choose(null)}><RotateCcw size={15}/>Сбросить маршрут</button>
        {routeBuildingSelected && <button type="button" className="text-accent-ink" onClick={()=>choose(route.id)}>Весь путь</button>}
      </div>
    </>}
  </div>;
}

export function MapCard({building,egg,unlocked,close,exitFull}: {
  building?:Building;egg?:MartenEasterEgg;unlocked:boolean;close:()=>void;exitFull:()=>Promise<void>;
}) {
  const {era} = useCampus();
  const labs = LABS.filter(l=>l.buildingId===building?.id);
  const info = building && 'profile' in building ? building : null;
  const tower = building?.kind === 'tower';
  const construction = tower || building?.kind === 'podium';
  return <>
    <div className="card-heading sticky top-0 flex items-center justify-between gap-2 bg-card">
      <h3 className="text-lg font-bold tracking-tight">{egg?.place ?? (building?.kind==='tower' ? `Башня «${building.name}»` : building?.name)}</h3>
      <button type="button" aria-label="Закрыть карточку" onClick={close} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-slate-100"><X size={17}/></button>
    </div>
    {egg && <>
      <strong className="text-accent-ink">Куница найдена!</strong>
      {unlocked && <p role="status" className="flex gap-2 text-accent-ink font-semibold"><Snowflake size={20}/>Новогодний режим разблокирован и включён!</p>}
      <p>{egg.fact}</p>
    </>}
    {building && <>
      <strong className="text-accent-ink">{building.id==='iq-park' ? '7 и 15 этажей' : `${building.floors} ${building.floors===3 || building.floors===4 ? 'этажа' : 'этажей'}`}
        {building.id===MAIN_TOWER.id && ' · почти 100 м'}
        {era==='2026' && (construction ? ' · Строится' : ' · Работает')}
      </strong>
      {construction && era==='2026' && <p>{BUILD_STATUS}</p>}
      {tower && <h4>Проектируемый профиль · авторская концепция</h4>}
      <p>{info?.profile ?? 'В авторской модели у семи башен общее трёхэтажное основание с амфитеатром и зелёной кровлей.'}</p>
      {info && info.universities.length>0 && <><h4>{tower ? 'Концепция резидентов' : 'Вузы-резиденты'}</h4>
      <p>{info.universities.join(', ')}</p></>}
      {labs.length>0 && <><h4>Лаборатории и программы</h4><ul>{labs.map(lab=><li key={lab.id}>{lab.name}</li>)}</ul></>}
      <h4>Для школьников</h4>
      <p>{info?.schoolPrograms.join(' ') || 'На макете найдите место, где соединяются все семь башен.'}</p>
      {era==='2050' && <><h4 className="text-accent-ink">Трансформация к <span className="font-mono">2050</span> году</h4>
      <p>{info?.future2050 ?? 'С кровли стилобата к Белой спускаются каскадные оранжереи с биофильтрацией дождевой воды.'}</p>
      </>}
      {building.id===MAIN_TOWER.id && <a className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-accent font-semibold text-white" href="#tower"
        onClick={async event=>{
          event.preventDefault();
          await exitFull();
          const section = document.getElementById('tower');
          if (!section) return;
          if (location.hash !== '#tower') history.pushState(null, '', '#tower');
          section.focus({preventScroll:true});
          section.firstElementChild?.scrollIntoView({block:'start'});
        }}>К разрезу башни</a>}
    </>}
  </>;
}
