/* Turnieje z wieloma etapami (grupy transmisji na Lichess): gdy jeden etap jest dodany,
   pozostałe aktywne same pojawiają się na stronie głównej. Nic nie zapisujemy w bazie.
   Popularny etap daje popularność pozostałym; zakończony schodzi do „Pozostałych”. */
const DAY=86400000;
function stageInfo(d,now=Date.now()){
  const r=d.rounds||[],ongoing=r.some(x=>x.ongoing),begun=ongoing||r.some(x=>x.finished),starts=r.map(x=>x.startsAt).filter(Boolean);
  const end=Math.max(0,d.tour?.dates?.[1]||0,...starts);
  const done=!ongoing&&r.length>0&&(r.every(x=>x.finished)||end>0&&now-end>1.5*DAY);
  /* aktywny: trwa albo rusza w ciągu doby */
  return {done,recent:done&&end>0&&now-end<1.5*DAY,active:!done&&(begun||starts.length>0&&Math.min(...starts)-now<DAY)};
}
function store(box,key,value){
  try{
    if(value===undefined)return JSON.parse(box.getItem(key));
    box.setItem(key,JSON.stringify(value));
  }catch(e){return null}
}
async function lichess(path){
  const r=await fetch('https://lichess.org'+path,{headers:{Accept:'application/json'}});
  if(!r.ok)throw Object.assign(new Error(r.status),{status:r.status});
  return r.json();
}
async function stageData(id){
  const cached=store(sessionStorage,'etap:'+id);
  if(cached&&Date.now()-cached.at<10*60000)return cached.d;
  const full=await lichess('/api/broadcast/'+id),t=full.tour||{};
  const d={tour:{id,name:t.name,slug:t.slug,dates:t.dates,location:t.info?.location},
    rounds:(full.rounds||[]).map(({ongoing,finished,startsAt})=>({ongoing,finished,startsAt})),group:full.group?.tours?.map(x=>x.id)};
  store(sessionStorage,'etap:'+id,{at:Date.now(),d});
  return d;
}
/* numer transmisji z linku; dla linku do rundy trzeba zapytać Lichess */
async function tourOf(link){
  const round=link.match(/\/broadcast\/[^\/]+\/[^\/]+\/([A-Za-z0-9]{8})(?![A-Za-z0-9-])/);
  if(!round)return link.match(/\/broadcast\/(?:[^\/]+\/)?([A-Za-z0-9]{8})(?![A-Za-z0-9-])/)?.[1];
  let id=store(localStorage,'runda-turniej:'+round[1]);
  if(!id){id=(await lichess('/api/broadcast/-/-/'+round[1])).tour?.id;store(localStorage,'runda-turniej:'+round[1],id)}
  return id;
}
/* rows: turnieje z bazy; found(extra, changes) dostaje po każdej grupie:
   dodatkowe etapy oraz zmiany popularności dla turniejów z bazy (link -> true/false) */
async function addStages(rows,found){
  const mine=new Map(),seen=new Set(),extra=[],changes=new Map(),states=new Map();
  const skip=e=>{if(e.status===429)throw e;console.warn(e)};
  for(const t of rows){
    if(!t.link.includes('/broadcast/')||Date.parse(t.koniec_at)<Date.now()-14*DAY)continue;
    try{const id=await tourOf(t.link);if(id)mine.set(id,t)}catch(e){skip(e)}
  }
  for(const seed of mine.keys()){
    if(seen.has(seed))continue;
    try{
      const group=(await stageData(seed)).group;
      if(!group||group.length<2)continue;
      group.forEach(id=>seen.add(id));
      const popular=group.some(id=>mine.get(id)?.popularny);
      for(const id of group){
        try{
          const d=await stageData(id),info=stageInfo(d),row=mine.get(id),popularny=popular&&!info.done;
          if(row){changes.set(row.link,popularny);continue}
          if(!info.active&&!info.recent)continue;
          const [start,end]=d.tour.dates||[],iso=v=>v?new Date(v).toISOString():null;
          const link=`https://lichess.org/broadcast/${d.tour.slug||'turniej'}/${id}`;
          extra.push({link,nazwa:d.tour.name,miejsce:d.tour.location||'',start_at:iso(start),koniec_at:iso(end||start),popularny});
          states.set(link,info.done?'Zakończony':nextRoundLabel(d.rounds));
        }catch(e){skip(e)}
      }
      found(extra,changes,states);
    }catch(e){skip(e)}
  }
}
