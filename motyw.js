/* Tryb ciemny: przycisk w nagłówku. Bez wyboru strona idzie za ustawieniem urządzenia.
   W nakładce OBS domyślnie jasny; ciemny po dopisaniu &motyw=ciemny. */
(()=>{
  const root=document.documentElement,q=new URLSearchParams(location.search),obs=/[?&#]obs=/.test(location.href);
  let saved='';
  try{saved=localStorage.getItem('motyw')||''}catch(e){}
  const system=matchMedia('(prefers-color-scheme: dark)').matches?'ciemny':'jasny';
  let theme=obs?q.get('motyw')||'jasny':saved||system;
  const apply=()=>root.dataset.theme=theme==='ciemny'?'dark':'light';
  apply();
  const d='html[data-theme=dark] ',style=document.createElement('style');
  style.textContent=`
  html[data-theme=dark]{color-scheme:dark;--bg:#141a21;--card:#1e2732;--ink:#e8ecef;--soft:#9aa7b0;--line:#33404d}
  ${d}body:not(.obs){background:#141a21;color:#e8ecef}
  ${d}header{background:#1f4a75!important}
  ${d}body:not(.obs) :is(input,select,textarea){background:#161d26!important;color:#e8ecef!important;border-color:#33404d!important}
  ${d}:is(body:not(.obs) .game,.obs .game,.obs #table,form#login,form#add,.box,#chat){background:#1e2732!important;color:#e8ecef!important;border-color:#33404d!important}
  ${d}body:not(.obs) :is(#status,h3,#chat small,#chatList small){color:#9aa7b0!important}
  ${d}body:not(.obs) :is(td,.row){border-color:#33404d}
  ${d}body:not(.obs) a:not(.card){color:#8cc4ff}
  ${d}header a{color:#fff!important}
  ${d}body:not(.obs) #graph{background:#1e2732;border-color:#33404d}
  ${d}.tag{background:#24405c;color:#cfe4ff}
  ${d}.featured .tag{background:#d9a441;color:#17251f}
  ${d}body:has(form#login) #msg:not(:empty){background:#2b3441}
  #theme{position:absolute;top:10px;right:12px;z-index:3;width:40px;height:40px;margin:0;padding:0;border:1px solid #ffffff66!important;border-radius:50%!important;background:#ffffff22!important;color:#fff;font-size:19px;cursor:pointer}`;
  document.head.append(style);
  if(obs)return;
  addEventListener('DOMContentLoaded',()=>{
    const header=document.querySelector('header');
    if(!header)return;
    const b=document.createElement('button');
    b.id='theme';b.type='button';
    const label=()=>{b.textContent=theme==='ciemny'?'☀':'☾';b.title=b.ariaLabel=theme==='ciemny'?'Włącz jasny tryb':'Włącz ciemny tryb'};
    b.onclick=()=>{theme=theme==='ciemny'?'jasny':'ciemny';apply();label();try{localStorage.setItem('motyw',theme)}catch(e){}};
    label();header.append(b);
  });
})();
