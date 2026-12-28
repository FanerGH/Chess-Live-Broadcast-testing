/* licznik odwiedzin: bez ciasteczek i bez danych o osobach, same sumy z każdego dnia */
(()=>{
  if(typeof CONFIG==='undefined'||CONFIG.url.includes('TWOJ'))return;
  const q=new URLSearchParams(location.search);
  /* nie liczymy nakładki OBS, strony testowej na GitHub Pages ani kopii otwartej z dysku */
  if(q.has('obs')||location.protocol!=='https:'||location.hostname.endsWith('github.io'))return;
  const strona={'':'glowna',index:'glowna',turniej:'turniej',archiwum:'archiwum',artykul:'artykul',obs:'obs'}[location.pathname.split('/').pop().replace(/\.html$/,'')];
  if(!strona)return;
  let nowy=false;
  try{
    if(localStorage.getItem('bezLiczenia'))return; /* przeglądarka organizatora */
    const dzis=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'});
    nowy=localStorage.getItem('ruchDzien')!==dzis;
    localStorage.setItem('ruchDzien',dzis);
  }catch(e){}
  let zrodlo=null;
  try{const h=new URL(document.referrer).hostname;if(h&&h!==location.hostname)zrodlo=h}catch(e){}
  const t=strona==='turniej'?(q.get('t')||'').split(/[?#]/)[0]:'';
  fetch(CONFIG.url.replace(/\/$/,'')+'/rest/v1/rpc/zlicz',{method:'POST',keepalive:true,
    headers:{apikey:CONFIG.key,'Content-Type':'application/json'},
    body:JSON.stringify({strona,nowy,turniej:t.startsWith('https://lichess.org/')?t:null,zrodlo})}).catch(()=>{});
})();
