const ready=!CONFIG.url.includes('TWOJ');
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
async function db(path,opt={},token){
  const headers={apikey:CONFIG.key,'Content-Type':'application/json',Prefer:'return=representation'};
  if(token)headers.Authorization='Bearer '+token;
  const r=await fetch(CONFIG.url.replace(/\/$/,'')+path,{...opt,headers});
  const t=await r.text(),d=t?JSON.parse(t):null;
  if(!r.ok){const e=new Error(d?.msg||d?.message||d?.error_description||'Błąd '+r.status);e.status=r.status;throw e}
  return d;
}
const LIST='/rest/v1/turnieje?select=*&order=kolejnosc.asc,created_at.desc';

/* karta turnieju (strona główna i archiwum) */
const kind=l=>l.includes('/broadcast/')?'Transmisja':l.includes('/swiss/')?'Szwajcar':l.includes('/tournament/')?'Arena':'Partia';
const norm=s=>String(s||'').toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const day=v=>new Date(v).toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric'});
const when=t=>t.start_at?[...new Set([t.start_at,t.koniec_at].filter(Boolean).map(day))].join(' – '):'';
/* own: turniej dopisany ręcznie, który nie musi mieć transmisji ani nawet linku */
const card=(t,state='',own=false)=>{
  const inside=!own||/^https:\/\/lichess\.org\//.test(t.link),el=t.link?'a':'div';
  const href=!t.link?'':inside?` href="turniej.html?t=${encodeURIComponent(t.link)}"`:` href="${esc(t.link)}" target="_blank" rel="noopener"`;
  return `<${el} class="card"${href}><span class="tags"><span class="tag">${inside&&t.link?kind(t.link):'Turniej'}</span>${state?`<span class="tag state">${esc(state)}</span>`:''}</span><b>${esc(t.nazwa)}</b>${when(t)||t.miejsce?`<span class="meta">${esc([when(t),t.miejsce].filter(Boolean).join(' · '))}</span>`:''}${t.opis?`<span class="desc">${esc(t.opis)}</span>`:''}${t.link?`<span class="go">${inside?'Oglądaj':'Strona turnieju'} →</span>`:''}</${el}>`};
/* zakończony dawniej niż dobę temu i nieprzeniesiony do archiwum (działa dopiero po dodaniu kolumny archiwum) */
const expired=t=>'archiwum' in t&&!t.archiwum&&Date.parse(t.koniec_at)+86400000<Date.now();
