/* Ustawienia przeglądarki (ciasteczko) i tryb ciemny: przyciski w nagłówku.
   Bez wyboru motywu strona idzie za ustawieniem urządzenia.
   W nakładce OBS domyślnie jasny; ciemny po dopisaniu &motyw=ciemny. */
/* Konta użytkowników, czat i forum. false = ukryte; żeby włączyć, zmień na true
   (i podbij numer motyw.js?v= w plikach HTML, a rejestrację włącz w Supabase). */
window.KONTA=false;
if(!KONTA&&/\/(konto|forum)(\.html)?$/.test(location.pathname))location.replace('index.html');

(()=>{
  const root=document.documentElement,q=new URLSearchParams(location.search),obs=/[?&#]obs=/.test(location.href);
  const DEFAULTS={motyw:'auto',dzwiek:false,strzalki:1,pasek:true,oceny:true};
  let saved={};
  try{saved=JSON.parse(decodeURIComponent((document.cookie.match(/(?:^|; )ustawienia=([^;]*)/)||[])[1]||'{}'))}catch(e){}
  /* wcześniej motyw był zapisywany inaczej */
  if(!saved.motyw)try{saved.motyw=localStorage.getItem('motyw')||'auto'}catch(e){}
  const data={...DEFAULTS,...saved};
  const dark=matchMedia('(prefers-color-scheme: dark)');
  const theme=()=>obs?q.get('motyw')||'jasny':data.motyw==='auto'?(dark.matches?'ciemny':'jasny'):data.motyw;
  let label=()=>{};
  const apply=()=>{root.dataset.theme=theme()==='ciemny'?'dark':'light';label()};
  window.ustawienia={
    get:k=>data[k],
    set(k,v){
      data[k]=v;
      document.cookie=`ustawienia=${encodeURIComponent(JSON.stringify(data))}; max-age=31536000; path=/; SameSite=Lax`;
      apply();
      dispatchEvent(new CustomEvent('ustawienia',{detail:k}));
    }
  };
  apply();
  dark.addEventListener?.('change',apply);
  const d='html[data-theme=dark] ',style=document.createElement('style');
  style.textContent=`
  html[data-theme=dark]{color-scheme:dark;--bg:#141a21;--card:#1e2732;--ink:#e8ecef;--soft:#9aa7b0;--line:#33404d}
  ${d}body:not(.obs){background:#141a21;color:#e8ecef}
  ${d}header{background:#1f4a75!important}
  ${d}body:not(.obs) :is(input,select,textarea){background:#161d26!important;color:#e8ecef!important;border-color:#33404d!important}
  ${d}:is(body:not(.obs) .game,.obs .game,.obs #table,form#login,form#add,.box,#chat,#options,.guide){background:#1e2732!important;color:#e8ecef!important;border-color:#33404d!important}
  ${d}body:not(.obs) :is(#status,h3,#chat small,#chatList small){color:#9aa7b0!important}
  ${d}body:not(.obs) :is(td,.row){border-color:#33404d}
  ${d}body:not(.obs) a:not(.card){color:#8cc4ff}
  ${d}header a{color:#fff!important}
  ${d}body:not(.obs) #graph{background:#1e2732;border-color:#33404d}
  ${d}.tag{background:#24405c;color:#cfe4ff}
  ${d}.featured .tag{background:#d9a441;color:#17251f}
  ${d}body:has(form#login) #msg:not(:empty){background:#2b3441}
  :is(#theme,#gear,#account){position:absolute;top:10px;right:12px;z-index:3;width:40px;height:40px;margin:0;padding:0;border:1px solid #ffffff66!important;border-radius:50%!important;background:#ffffff22!important;color:#fff;font:19px/1 system-ui,sans-serif;cursor:pointer}
  #gear{right:60px}
  #account{right:108px;display:grid;place-items:center;text-decoration:none;color:#fff!important}
  #options{width:min(92vw,360px);padding:20px;border:1px solid #e3dbc9;border-radius:16px;background:#fffdf8;color:#17251f;font:15px/1.45 system-ui,sans-serif}
  #options::backdrop{background:#0008}
  #options h2{margin:0 0 12px;font:700 21px Georgia,serif}
  #options label{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0}
  #options select{font:inherit;padding:6px 8px;border-radius:8px;width:auto;margin:0}
  #options input{width:20px;height:20px;margin:0}
  #options small{display:block;opacity:.7;margin:8px 0 12px}
  #options button{font:inherit;padding:9px 18px;border:0;border-radius:10px;background:#3576bd;color:#fff;cursor:pointer}`;
  if(!KONTA){
    root.classList.add('bez-kont');
    style.textContent+=`html.bez-kont :is(a[href^="forum.html"],a[href^="konto.html"],#zg){display:none!important}`;
  }else style.textContent+='.tylko-bez-kont{display:none}';
  document.head.append(style);
  if(obs)return;
  addEventListener('DOMContentLoaded',()=>{
    const header=document.querySelector('header');
    if(!header)return;
    const make=(tag,props)=>Object.assign(document.createElement(tag),props);
    const themeButton=make('button',{id:'theme',type:'button'}),gear=make('button',{id:'gear',type:'button',textContent:'⚙',title:'Ustawienia',ariaLabel:'Ustawienia'});
    label=()=>{const on=theme()==='ciemny';themeButton.textContent=on?'☀':'☾';themeButton.title=themeButton.ariaLabel=on?'Włącz jasny tryb':'Włącz ciemny tryb'};
    themeButton.onclick=()=>ustawienia.set('motyw',theme()==='ciemny'?'jasny':'ciemny');
    label();
    const dialog=make('dialog',{id:'options'});
    dialog.innerHTML=`<h2>Ustawienia</h2>
      <label>Motyw <select data-k="motyw"><option value="auto">Jak w urządzeniu</option><option value="jasny">Jasny</option><option value="ciemny">Ciemny</option></select></label>
      <label>Dźwięk ruchów <input type="checkbox" data-k="dzwiek"></label>
      <label>Strzałki silnika <select data-k="strzalki"><option value="1">Jedna</option><option value="3">Trzy</option><option value="0">Brak</option></select></label>
      <label>Pasek oceny <input type="checkbox" data-k="pasek"></label>
      <label>Oznaczenia ruchów <input type="checkbox" data-k="oceny"></label>
      <small>Ustawienia zapisują się w ciasteczku w tej przeglądarce.</small>
      <form method="dialog"><button>Gotowe</button></form>`;
    const fields=[...dialog.querySelectorAll('[data-k]')];
    for(const f of fields)f.onchange=()=>ustawienia.set(f.dataset.k,f.type==='checkbox'?f.checked:f.dataset.k==='strzalki'?+f.value:f.value);
    gear.onclick=()=>{for(const f of fields)f.type==='checkbox'?f.checked=data[f.dataset.k]:f.value=data[f.dataset.k];dialog.showModal()};
    if(KONTA&&!location.pathname.endsWith('konto.html'))header.append(make('a',{id:'account',href:'konto.html',textContent:'♟',title:'Twoje konto',ariaLabel:'Twoje konto'}));
    header.append(gear,themeButton);
    document.body.append(dialog);
  });
})();
