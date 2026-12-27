/* Czat przy turnieju. Teraz anonimowy.
   LOGOWANIE W PRZYSZŁOŚCI: ustaw przed tym plikiem
   window.czatKonto = { token: () => tokenSupabase, nick: () => 'Nazwa z konta' };
   Baza sama zapisze wtedy user_id autora. */
(()=>{
  const q=new URLSearchParams(location.search),room=q.get('t')||q.get('gry');
  if(!room||/[?&#]obs=/.test(location.href)||typeof CONFIG==='undefined'||CONFIG.url.includes('TWOJ'))return;
  const account=()=>window.czatKonto||{};
  const box=document.createElement('details');
  box.id='chat';box.open=true;
  box.innerHTML=`<summary>Czat</summary>
    <div id="chatList" aria-live="polite"></div>
    <form id="chatForm">
      <input id="chatNick" placeholder="Twój nick" minlength="2" maxlength="24" required aria-label="Nick">
      <input id="chatText" placeholder="Napisz wiadomość" maxlength="300" required autocomplete="off" aria-label="Wiadomość">
      <button>Wyślij</button>
    </form>
    <p id="chatMsg"></p><small>Czat jest publiczny. Nie podawaj swoich danych.</small>`;
  /* komputer: czat w kolumnie po prawej; telefon: pod partiami */
  const layout=document.createElement('div'),content=document.createElement('div'),style=document.createElement('style');
  layout.id='chatLayout';
  content.append(...[...document.body.children].filter(e=>!e.matches('header,script,.site-footer,#float')));
  layout.append(content,box);
  document.querySelector('.site-footer').before(layout);
  style.textContent=`@media (min-width:1000px){
    #chatLayout{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;align-items:start}
    #chatLayout #chat{position:sticky;top:12px;margin:0}
    #chatLayout #chatList{height:calc(100vh - 390px);min-height:160px;max-height:none}
    #float:not([style*="left"]){left:8px;right:auto}
    /* zwinięty czat: krótki pasek w rogu, a partie na środku */
    #chatLayout:has(#chat:not([open])){grid-template-columns:minmax(0,1fr)}
    #chatLayout #chat:not([open]){position:fixed;top:auto;right:12px;bottom:12px;width:auto;padding:8px 18px;z-index:9;box-shadow:0 6px 18px #17251f33}
    /* partie i zawodnicy obok siebie, całość na środku i tej samej szerokości */
    #commentary{display:block;max-width:1040px;margin:0 auto 8px}
    #chatLayout main{flex-wrap:nowrap}
    #chatLayout #boards{flex:3 1 0;grid-template-columns:repeat(auto-fit,minmax(240px,330px));justify-content:center}
    #chatLayout #table{flex:0 0 340px;min-width:0}
    #chatLayout:has(#chat[open]) main{flex-wrap:wrap}
    #chatLayout:has(#chat:not([open])) #boards>p{grid-column:1/-1;text-align:center}
  }`;
  document.head.append(style);
  const el=id=>document.getElementById(id);
  try{el('chatNick').value=localStorage.getItem('chatNick')||''}catch(e){}
  async function api(path,opt={}){
    const headers={apikey:CONFIG.key,'Content-Type':'application/json'},token=account().token?.();
    if(token)headers.Authorization='Bearer '+token;
    const r=await fetch(CONFIG.url.replace(/\/$/,'')+'/rest/v1/'+path,{...opt,headers});
    const t=await r.text();
    if(!r.ok){const e=new Error((t&&JSON.parse(t).message)||'Błąd '+r.status);throw e}
    return t?JSON.parse(t):null;
  }
  let shown='';
  async function load(){
    try{
      const rows=(await api('czat?select=id,nick,tresc,created_at&order=id.desc&limit=50&turniej=eq.'+encodeURIComponent(room))).reverse();
      const key=rows.map(r=>r.id).join();
      if(key===shown)return;
      shown=key;
      const list=el('chatList'),bottom=list.scrollHeight-list.scrollTop-list.clientHeight<40;
      list.replaceChildren(...rows.map(r=>{
        const p=document.createElement('p'),b=document.createElement('b'),time=document.createElement('small');
        b.textContent=r.nick+': ';
        time.textContent=' '+new Date(r.created_at).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'});
        p.append(b,r.tresc,time);return p;
      }));
      if(!rows.length)list.textContent='Napisz pierwszą wiadomość.';
      if(bottom)list.scrollTop=list.scrollHeight;
    }catch(e){el('chatList').textContent='Czat jest niedostępny.';shown='';console.warn(e)}
  }
  async function status(){
    try{
      const on=(await api('ustawienia?select=czat&id=eq.1'))[0]?.czat!==false;
      el('chatForm').hidden=!on;
      el('chatMsg').textContent=on?'':'Czat został wyłączony przez organizatora.';
    }catch(e){}
  }
  el('chatForm').onsubmit=async e=>{
    e.preventDefault();
    const nick=(account().nick?.()||el('chatNick').value).trim(),tresc=el('chatText').value.trim(),button=e.target.querySelector('button');
    if(nick.length<2||!tresc)return;
    button.disabled=true;
    try{
      await api('czat',{method:'POST',body:JSON.stringify({turniej:room,nick,tresc})});
      el('chatText').value='';el('chatMsg').textContent='';
      try{localStorage.setItem('chatNick',nick)}catch(err){}
      await load();el('chatList').scrollTop=el('chatList').scrollHeight;
    }catch(err){
      el('chatMsg').textContent=/check constraint/.test(err.message)?'Nie wysłano. Linki i nicki typu „admin” są niedozwolone.':'Nie wysłano: '+err.message;
    }
    setTimeout(()=>button.disabled=false,3000);
  };
  const tick=()=>{if(box.open&&!document.hidden)load()};
  status();load();setInterval(tick,5000);setInterval(status,60000);
  box.ontoggle=tick;
})();
