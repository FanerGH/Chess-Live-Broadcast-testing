/* Turnieje stacjonarne z Polski znalezione na Lichess (dla strony głównej i panelu). */
const PL_PLACE=/(poland|polska|polen|pologne|warsaw|warszawa|krak[oó]w|cracow|wroc[lł]aw|pozna[nń]|gda[nń]sk|gdynia|sopot|szczecin|[lł][oó]d[zź]|katowice|lublin|bia[lł]ystok|bydgoszcz|toru[nń]|rzesz[oó]w|kielce|olsztyn|opole|cz[eę]stochowa|radom|gliwice|bielsko|zakopane|zielona g[oó]ra|j[oó]zef[oó]w|legnica|ustro[nń]|karpacz|szklarska|sielpia|ko[lł]obrzeg)/i;
function isPolishOtb(tour){
  const place=tour.info?.location||'',name=tour.name||'';
  if(/online|lichess\.org|chess\.com/i.test(place+' '+name))return false;
  /* gdy organizator podał miejsce, decyduje miejsce; inaczej nazwa */
  return place?PL_PLACE.test(place):/\b(poland|polish|polska|polski|polskie|polsce)\b/i.test(name);
}
/* Data końca z Lichess to często start ostatniej rundy, stąd kilka godzin zapasu,
   chyba że Lichess sam mówi, że ta runda jeszcze trwa albo już się skończyła. */
const isOver=(end,round,now=Date.now())=>!round?.ongoing&&end+(round?.finished?0:6*3600000)<now;
async function lichessPoland(){
  try{const c=JSON.parse(sessionStorage.getItem('polska2'));if(c&&Date.now()-c.at<10*60000)return c.list}catch(e){}
  const found=new Map();
  let answered=false;
  for(const q of ['Poland','Polska','Polish','Mistrzostwa','Warsaw','Warszawa','Krakow']){
    const r=await fetch('https://lichess.org/api/broadcast/search?q='+q,{headers:{Accept:'application/json'}});
    if(r.status===429)break;
    if(!r.ok)continue;
    answered=true;
    for(const {tour,round} of (await r.json()).currentPageResults||[]){
      const [start,end=start]=tour?.dates||[];
      if(!tour?.id||!start||isOver(end,round)||!isPolishOtb(tour))continue;
      found.set(tour.id,{id:tour.id,nazwa:tour.name,miejsce:tour.info?.location||'',start,koniec:end,link:`https://lichess.org/broadcast/${tour.slug||'turniej'}/${tour.id}`});
    }
  }
  if(!answered)throw new Error('Lichess nie odpowiada. Spróbuj za chwilę.');
  /* trwające i najbliższe na początku */
  const list=[...found.values()].sort((a,b)=>a.start-b.start);
  try{sessionStorage.setItem('polska2',JSON.stringify({at:Date.now(),list}))}catch(e){}
  return list;
}
/* ustawienia organizatora: ukryte turnieje, poprawione nazwy, limit */
const polandConfig=c=>({limit:c?.limit??8,ukryte:c?.ukryte||[],zmiany:c?.zmiany||{},dodane:c?.dodane||[]});
function polandView(list,cfg,now=Date.now()){
  const c=polandConfig(cfg);
  const found=list.filter(t=>!c.ukryte.includes(t.id)).slice(0,c.limit).map(t=>({...t,...c.zmiany[t.id]}));
  /* dodane ręcznie nie liczą się do limitu i znikają po dacie końca */
  const own=c.dodane.filter(t=>t.koniec>=now).map(t=>({...t,reczny:true}));
  return [...found,...own].sort((a,b)=>a.start-b.start);
}
