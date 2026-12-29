/* Czat przy turnieju: tylko dla zalogowanych. Sesję zapisuje konto.html,
   a nick pochodzi z profilu (baza sama go wpisuje do wiadomości). */
(()=>{
  const q=new URLSearchParams(location.search),room=q.get('t')||q.get('gry');
  if(!room||/[?&#]obs=/.test(location.href)||typeof CONFIG==='undefined'||CONFIG.url.includes('TWOJ'))return;
  const box=document.createElement('details');
  box.id='chat';box.open=true;
  box.innerHTML=`<summary>Czat</summary>
    <p id="chatLogin" hidden></p>
    <div id="chatList" aria-live="polite"></div>
    <form id="chatForm" hidden>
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
    #chatLayout:has(#chat:not([open])) #boards>p{grid-column:1/-1;text-align:center}
  }`;
  document.head.append(style);
  const el=id=>document.getElementById(id);
  async function send(path,opt={},token){
    const headers={apikey:CONFIG.key,'Content-Type':'application/json'};
    if(token)headers.Authorization='Bearer '+token;
    const r=await fetch(CONFIG.url.replace(/\/$/,'')+path,{...opt,headers});
    const t=await r.text();
    if(!r.ok){let d={};try{d=JSON.parse(t)}catch(e){}const e=new Error(d.message||d.msg||'Błąd '+r.status);e.status=r.status;throw e}
    return t?JSON.parse(t):null;
  }
  const session=()=>{try{return JSON.parse(localStorage.getItem('konto'))}catch(e){return null}};
  /* token z konta; po wygaśnięciu odnawiany */
  async function token(){
    let s=session();
    if(!s)return null;
    if(Date.now()>s.until-60000){
      try{
        const d=await send('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.refresh})});
        s={access:d.access_token,refresh:d.refresh_token,until:Date.now()+d.expires_in*1000};
        localStorage.setItem('konto',JSON.stringify(s));
      }catch(e){
        if(e.status>=400&&e.status<500){localStorage.removeItem('konto');return null}
        throw e;
      }
    }
    return s.access;
  }
  const api=async(path,opt)=>send('/rest/v1/'+path,opt,await token());
  let enabled=true,hasNick=false;
  /* co widać: zachęta do logowania, prośba o nick albo czat z polem wiadomości */
  function show(t){
    const note=el('chatLogin');
    note.hidden=!!t&&hasNick;
    note.innerHTML=!t?'<a href="konto.html">Zaloguj się</a>, żeby czytać i pisać na czacie.':'<a href="konto.html">Ustaw nick w profilu</a>, żeby pisać na czacie.';
    el('chatList').hidden=!t;
    el('chatForm').hidden=!t||!hasNick||!enabled;
    el('chatMsg').hidden=!t;
  }
  async function refresh(){
    try{
      const t=await token();
      if(t&&!hasNick){
        const user=await send('/auth/v1/user',{},t);
        hasNick=!!(await send('/rest/v1/profile?select=nick&id=eq.'+user.id,{},t))[0];
      }
      if(!t){hasNick=false;shown='';el('chatList').replaceChildren()}
      show(t);
      return t;
    }catch(e){
      if(e.status===401)try{localStorage.removeItem('konto')}catch(err){}
      console.warn(e);return null;
    }
  }
  let shown='';
  async function load(){
    if(!await refresh())return;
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
      enabled=on;show(session());
      el('chatMsg').textContent=on?'':'Czat został wyłączony przez organizatora.';
    }catch(e){}
  }
  el('chatForm').onsubmit=async e=>{
    e.preventDefault();
    const tresc=el('chatText').value.trim(),button=e.target.querySelector('button');
    if(!tresc)return;
    button.disabled=true;
    try{
      await api('czat',{method:'POST',body:JSON.stringify({turniej:room,tresc})});
      el('chatText').value='';el('chatMsg').textContent='';
      await load();el('chatList').scrollTop=el('chatList').scrollHeight;
    }catch(err){
      el('chatMsg').textContent=/check constraint/.test(err.message)?'Nie wysłano. Linki są niedozwolone.':'Nie wysłano: '+err.message;
    }
    setTimeout(()=>button.disabled=false,3000);
  };
  const tick=()=>{if(box.open&&!document.hidden)load()};
  status();load();setInterval(tick,5000);setInterval(status,60000);
  box.ontoggle=tick;
})();
