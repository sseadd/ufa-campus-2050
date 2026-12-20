import type { FeatureCollection, Point } from 'geojson';
import type { FillExtrusionLayerSpecification, GeoJSONSource, Map, StyleSpecification } from 'maplibre-gl';
import { BUILDING_DETAILS, CAMPUS_GEOJSON, CAMPUS_MASK, CITY_2050, MAP_BUILDINGS, MAP_LABELS, SHUTTLE_LOOP } from '../../data/campusData';
import type { Coordinates } from '../../types/campus';
import { elevatedLines } from './elevatedLines';

const font = ['Inter'];
const halo = { 'text-color': '#475569', 'text-halo-color': 'rgba(255,255,255,0.94)', 'text-halo-width': 1.6 };
const attribution = '<a href="https://openfreemap.org/">OpenFreeMap</a> · © OpenMapTiles · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>';
const buildings = CAMPUS_GEOJSON.features.filter(f => MAP_BUILDINGS.some(b => b.id === f.id));
const localData = CAMPUS_GEOJSON.features.filter(f => !buildings.includes(f));

function setupDistrict(map: Map, before?: string) {
  if (map.getLayer('ufa-buildings')) return;
  const paint: FillExtrusionLayerSpecification['paint'] = {
    'fill-extrusion-height':['coalesce',['get','render_height'],['get','height'],12],
    'fill-extrusion-base':['coalesce',['get','render_min_height'],0],
    'fill-extrusion-color':['case',['>', ['coalesce',['get','render_height'],['get','height'],12],24],'#CBD5E1','#E2E8F0'],
    'fill-extrusion-opacity':0.72,
    'fill-extrusion-vertical-gradient':false,
  };
  if (!map.getSource('openmaptiles')) {
    map.addLayer({ id:'ufa-buildings', type:'fill-extrusion', source:'ufa', filter:['==','kind','block'], paint },before);
    return;
  }
  // distance учитывает пересечение полигонов, в том числе частичное.
  map.addLayer({ id:'ufa-buildings', type:'fill-extrusion', source:'openmaptiles', 'source-layer':'building',
    filter:['>', ['distance', CAMPUS_MASK],0], paint },before);
  // В тайле z14 площадка и соседние дома объединены в MultiPolygon одной высоты.
  // Возвращаем только соседей из локального среза этого же тайла.
  map.addSource('ufa-neighbours',{ type:'geojson', data:{ type:'FeatureCollection', features:localData.filter(f=>f.properties.restore) } });
  map.addLayer({ id:'ufa-neighbours', type:'fill-extrusion', source:'ufa-neighbours', paint },before);
}

export function localStyle(): StyleSpecification {
  return {
    version: 8, transition: { duration: 0 },
    sources: { ufa: { type: 'geojson', attribution, data: { type: 'FeatureCollection', features: localData } } },
    layers: [
      { id: 'paper', type: 'background', paint: { 'background-color': '#F8FAFC' } },
      { id: 'land', type: 'fill', source: 'ufa', filter: ['==',['geometry-type'],'Polygon'], paint: {
        'fill-color': ['match',['get','kind'],'river','#DBEAFE','green','#DCFCE7','#E6EBF1'],
      } },
      { id: 'grid', type: 'line', source: 'ufa', filter: ['==','kind','grid'], paint: { 'line-color':'#94A3B8', 'line-width': 0.65, 'line-opacity':0.25 } },
      { id: 'streets', type: 'line', source: 'ufa', filter: ['in','kind','road','street'], paint: {
        'line-color':'#E2E8F0', 'line-width':['interpolate',['linear'],['zoom'],13,1.5,17,['case',['==',['get','kind'],'street'],22,10]],
      } },
      { id: 'street-names', type: 'symbol', source: 'ufa', filter: ['==','kind','street'], layout: {
        'symbol-placement':'line', 'text-field':['get','name'], 'text-size':13, 'text-font':font, 'symbol-spacing':440,
      }, paint:halo },
    ],
  };
}

// Используем векторную основу Positron. Подписи набираются локально, без
// запросов к серверу шрифтов, растровых слоёв и спрайтов дорожных щитов.
export function daylightStyle(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.filter(layer => layer.type !== 'raster' && layer.id !== 'building' &&
    (layer.type !== 'symbol' || layer.id.startsWith('highway-name-')));
  for (const layer of layers) {
    if (layer.type === 'background') layer.paint = { 'background-color':'#F8FAFC' };
    if (layer.type === 'symbol') {
      layer.layout = { ...layer.layout, 'text-field': ['get','name'], 'text-font': font, 'text-letter-spacing':0.01 };
      layer.paint = { ...layer.paint, ...halo };
    }
    if (layer.type === 'fill' && layer.id === 'water') layer.paint = { 'fill-color':'#DBEAFE' };
    if (layer.type === 'fill' && layer.id === 'landuse_residential') layer.paint = { 'fill-color':'#F1F5F9' };
    if (layer.type === 'fill' && ['park','landcover_wood'].includes(layer.id)) layer.paint = { 'fill-color':'#DCFCE7' };
  }
  return { version:8, sources: { openmaptiles: style.sources.openmaptiles }, layers, transition:{ duration:0 } };
}

// Доля именно пройденного пути: длинные перегоны занимают больше времени.
const lengths = [0];
for (let i=1; i<SHUTTLE_LOOP.length; i++) {
  const [x,y] = SHUTTLE_LOOP[i-1];
  const [u,v] = SHUTTLE_LOOP[i];
  lengths.push(lengths[i-1] + Math.hypot((u-x)*Math.cos(y*Math.PI/180), v-y));
}
function alongLoop(t: number) {
  const distance = lengths[lengths.length-1] * t;
  let i = 1;
  while (lengths[i] < distance && i < lengths.length-1) i++;
  const [x,y] = SHUTTLE_LOOP[i-1];
  const [u,v] = SHUTTLE_LOOP[i];
  const k = (distance-lengths[i-1]) / (lengths[i]-lengths[i-1]);
  const point: Coordinates = [x+(u-x)*k, y+(v-y)*k];
  return { i, point };
}
const movingPoints = (phase: number): FeatureCollection<Point> => ({
  type: 'FeatureCollection', features: [0,1,2].map(id => ({
    type:'Feature', id, properties:{}, geometry: { type:'Point', coordinates:alongLoop((phase + id/3)%1).point },
  })),
});

export function setupCampusLayers(map: Map, hubs: number[][]) {
  map.setLight({ anchor:'viewport', color:'#FFFFFF', intensity:0.45, position:[1.15,210,30] });
  const labels = map.getStyle().layers.find(layer => layer.type === 'symbol')?.id;
  setupDistrict(map,labels);
  map.addSource('places', { type:'geojson', data:{ type:'FeatureCollection', features:MAP_LABELS.filter(([name])=>!MAP_BUILDINGS.some(b=>b.name===name)).map(([name,coordinates],id) => ({
    type:'Feature', id, properties:{ name }, geometry:{ type:'Point', coordinates },
  })) } });
  map.addLayer({ id:'place-names', source:'places', type:'symbol', layout:{
    'text-field':['get','name'], 'text-font':font, 'text-size':['case',['==',['get','name'],'Белая'],17,12],
    'text-letter-spacing':['case',['==',['get','name'],'Белая'],0.22,0.01], 'text-padding':7,
  }, paint:{ ...halo, 'text-color':['case',['==',['get','name'],'Белая'],'#326898','#334155'] } });

  // Геометрию кольца передаём воркеру один раз. Граница цвета идёт от 0 до 1
  // по накопленной длине линии, в том числе через границы тайлов.
  map.addSource('loop', { type:'geojson', data:{type:'LineString',coordinates:SHUTTLE_LOOP}, lineMetrics:true, tolerance:0, maxzoom:14, buffer:12 });
  map.addLayer({ id:'future-loop', type:'line', source:'loop', layout:{ 'line-join':'round', 'line-cap':'round' },
    paint:{ 'line-opacity':0, 'line-gradient':['case',['<',['line-progress'],0],'#059669','transparent'],
      'line-width':['interpolate',['linear'],['zoom'],13,2.5,17,6] } },labels);
  map.addSource('shuttles', { type:'geojson', data:movingPoints(0), maxzoom:14, buffer:12 });
  map.addLayer({ id:'future-shuttles', type:'circle', source:'shuttles', paint:{
    'circle-radius':6, 'circle-opacity':0, 'circle-stroke-opacity':0,'circle-color':'#065F46', 'circle-stroke-color':'#FFFFFF', 'circle-stroke-width':2.5,
  } },labels);
  map.addSource('campus', { type:'geojson', promoteId:'id', tolerance:0, data:{ type:'FeatureCollection', features:[...buildings,...BUILDING_DETAILS] } });
  map.addLayer({ id:'campus-shadow', type:'fill', source:'campus', paint:{
    'fill-color':'#475569', 'fill-opacity':0.15, 'fill-translate':[5,6], 'fill-translate-anchor':'viewport',
  }, filter:['!=','kind','detail'] },labels);
  map.addLayer({ id:'campus-buildings', type:'fill-extrusion', source:'campus', paint:{
    'fill-extrusion-height':['get','height'], 'fill-extrusion-base':['get','base'],
    'fill-extrusion-opacity':0.92,
    'fill-extrusion-color':['case',
      ['==',['get','kind'],'detail'], ['interpolate',['linear'],['number',['feature-state','growth'],0],0,'#F8FAFC',1,['case',['boolean',['feature-state','winter'],false],'#F59E0B','#10B981']],
      ['boolean',['feature-state','selected'],false], ['to-color',['feature-state','accent'],'#2563EB'],
      ['boolean',['feature-state','hover'],false], ['to-color',['feature-state','accent'],'#2563EB'],
      ['==',['get','kind'],'terrace'],'#86D3B3', ['==',['get','kind'],'facade'],'#67B6E5',
      ['==',['get','kind'],'podium'],'#B1C8D7', ['==',['get','kind'],'building'],'#94B5D3',
      ['interpolate',['linear'],['number',['feature-state','growth'],0],0,['case',['>', ['get','height'],70],'#BAE6FD','#E0F2FE'],1,['case',['boolean',['feature-state','winter'],false],'#E0F2FE','#D1FAE5']]],
  } });

  // Общее состояние для всех частей сооружений: смена высот не пересобирает тайлы.
  map.addSource('city', { type:'geojson', promoteId:'group', tolerance:0, maxzoom:18, data:{ type:'FeatureCollection',
    features:CITY_2050.map(({ring,...properties},id) => ({ type:'Feature', id, properties:{ ...properties, group:'growth' },
      geometry:{type:'Polygon',coordinates:[ring]} })),
  } });
  // При первой отрисовке готовим статические буферы с нулевой высотой и
  // прозрачностью. Первый переход не ждёт разбиения купола и опор на тайлы.
  map.addLayer({ id:'future-city', type:'fill-extrusion', source:'city', paint:{
    'fill-extrusion-color':['get','color'], 'fill-extrusion-opacity':0,
    'fill-extrusion-height':['*',['get','height'],['number',['feature-state','progress'],0]],
    'fill-extrusion-base':['*',['get','base'],['number',['feature-state','progress'],0]],
  } });
  let progress = 0;
  map.addSource('walk',{type:'geojson',tolerance:0,data:{type:'FeatureCollection',features:[]}});
  for (const [id,color,width] of [['walk-edge','#DBEAFE',10],['walk-line','#2563EB',5]] as const) {
    map.addLayer({id,type:'line',source:'walk',layout:{'line-cap':'round','line-join':'round'},
      paint:{'line-width':width,'line-color':color}});
  }
  let winter = false;
  map.addLayer(elevatedLines(() => progress,hubs,()=>winter));
  const shuttles = map.getSource<GeoJSONSource>('shuttles')!;
  const paint = { validate:false };
  let lastLine = -Infinity;
  let lastProgress = -1;
  function paintLoop() {
    map.setPaintProperty('future-loop','line-gradient',['case',['<=',['line-progress'],progress],winter?'#0284C7':'#10B981','transparent'],paint);
  }
  function applyGrowth() {
    for (const {id} of MAP_BUILDINGS) map.setFeatureState({ source:'campus', id }, { growth: progress });
  }
  return {
    theme(future:boolean,snow:boolean) {
      winter = snow;
      const accent = winter ? '#0284C7' : future ? '#10B981' : '#2563EB';
      map.setPaintProperty('walk-line','line-color',accent);
      map.setPaintProperty('walk-edge','line-color',winter ? '#BAE6FD' : future ? '#A7F3D0' : '#DBEAFE');
      map.setPaintProperty('future-shuttles','circle-color',winter ? '#F59E0B' : '#065F46');
      map.setPaintProperty('future-city','fill-extrusion-color',winter ? ['match',['get','color'],
        '#047857','#0369A1','#10B981',accent,'#34D399','#BAE6FD','#2DD4BF','#7DD3FC','#0F766E','#075985','#F0F9FF'] : ['get','color']);
      for (const {id} of MAP_BUILDINGS) map.setFeatureState({source:'campus',id},{accent,winter});
      paintLoop();
    },
    route(path?: Coordinates[]) {
      void map.getSource<GeoJSONSource>('walk')!.setData(path ? {type:'LineString',coordinates:path} : {type:'FeatureCollection',features:[]});
    },
    grow(p: number, now: number) {
      progress = p;
      map.setFeatureState({ source:'city', id:'growth' }, { progress:p });
      map.setPaintProperty('future-city','fill-extrusion-opacity',p,paint);
      // Раскраска фасадов и текстура линии обновляются не чаще 30 раз/с.
      // Мелкие изменения в конце easing меньше пикселя; крайние кадры обязательны.
      if (p!==0 && p!==1 && (now-lastLine < 1000/30-1 || Math.abs(lastProgress-p)<0.001)) return;
      lastLine = now;
      lastProgress = p;
      applyGrowth();
      paintLoop();
      map.setPaintProperty('future-loop','line-opacity',p,paint);
      const opacity = Math.min(1, Math.max(0, (p-0.95)*20));
      map.setPaintProperty('future-shuttles','circle-opacity',opacity,paint);
      map.setPaintProperty('future-shuttles','circle-stroke-opacity',opacity,paint);
    },
    move(phase: number) {
      void shuttles.setData(movingPoints(phase));
    },
  };
}
