/* forum: czyta każdy; pisanie, reakcje i zgłoszenia po zalogowaniu (konto.html).
   Usuwać może autor i organizator; pilnuje tego baza (RLS). */
const ADMIN='a5e4b331-7396-4925-b7c4-30753371bd7f';
const CATS={turnieje:'Turnieje',partie:'Partie i analizy',debiuty:'Debiuty',nauka:'Nauka i porady',strona:'Sprawy strony',inne:'Inne'};
const EMOJI=['👍','❤️','😂','😮','😢','👎'],PIECE={p:'♙',n:'♘',b:'♗',r:'♖',q:'♕',k:'♔'},PAGE=30;
const AUTHOR=t=>`profile!${t}_autor_fkey(nick,avatar)`;
let me=null,nick=null,shown=0,draw=0,target=null;
const say=m=>$('msg').textContent=m;
function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(x=>x!=null&&x!==false));return e}
const hash=()=>new URLSearchParams(location.hash.slice(1));

/* sesja zapisana przez konto.html; po wygaśnięciu odnawiana */
async function token(){
  let s=null;
  try{s=JSON.parse(localStorage.getItem('konto'))}catch(e){}
  if(!s)return null;
  if(Date.now()>s.until-60000){
    try{
      const d=await db('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.refresh})});
      s={access:d.access_token,refresh:d.refresh_token,until:Date.now()+d.expires_in*1000};
      localStorage.setItem('konto',JSON.stringify(s));
    }catch(e){
      if(e.status>=400&&e.status<500){localStorage.removeItem('konto');return null}
      throw e;
    }
  }
  return s.access;
}
const rest=async(path,opt)=>db('/rest/v1/'+path,opt,await token());
const post=(table,row)=>rest(table,{method:'POST',body:JSON.stringify(row)});
const remove=path=>rest(path,{method:'DELETE'});

async function whoami(){
  me=nick=null;
  try{
    const t=await token();
    if(t){
      me=(await db('/auth/v1/user',{},t)).id;
      nick=(await rest('profile?select=nick&id=eq.'+me))[0]?.nick||null;
    }
  }catch(e){
    if(e.status===401||e.status===403)try{localStorage.removeItem('konto')}catch(err){}
    me=nick=null;console.warn(e);
  }
  $('me').replaceChildren(...!me?[el('a',{href:'konto.html',textContent:'Zaloguj się'}),', żeby pisać, reagować i zgłaszać posty.']
    :!nick?[el('a',{href:'konto.html',textContent:'Ustaw nick w profilu'}),', żeby pisać na forum.']
    :[`Piszesz jako ${nick}${me===ADMIN?' (organizator: możesz usuwać posty)':''}.`]);
}
const problem=e=>e.status===404||/does not exist|schema cache|could not find/i.test(e.message)?'Forum nie jest jeszcze włączone w bazie.'
  :/foreign key/.test(e.message)?'Tego posta już nie ma.':/check constraint/.test(e.message)?'Tekst jest za krótki albo za długi.':e.message;

const stamp=v=>new Date(v).toLocaleString('pl-PL',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const byline=x=>el('div',{className:'meta',textContent:`${PIECE[x.profile?.avatar]||'♙'} ${x.profile?.nick||'[deleted-user]'} · ${stamp(x.created_at)}`});
const tag=c=>el('span',{className:'tag',textContent:CATS[c]||CATS.inne});

/* --- lista --- */
async function list(append){
  const mine=++draw,cat=CATS[hash().get('k')]?hash().get('k'):'';
  $('cats').replaceChildren(...[['','Wszystkie'],...Object.entries(CATS)].map(([k,label])=>{
    const a=el('a',{href:k?'#k='+k:'#',textContent:label});
    if(k===cat)a.setAttribute('aria-current','page');
    return a;
  }));
  $('newBtn').hidden=!nick||!$('newForm').hidden;
  if(!append){shown=0;$('threads').replaceChildren();$('more').hidden=true;say('Ładuję…')}
  try{
    const rows=await rest(`forum_watki?select=id,kategoria,tytul,created_at,${AUTHOR('forum_watki')},forum_posty!forum_posty_watek_fkey(count),forum_reakcje!forum_reakcje_watek_fkey(count)&order=created_at.desc&limit=${PAGE+1}&offset=${shown}`+(cat?'&kategoria=eq.'+cat:''));
    if(mine!==draw)return;
    const page=rows.slice(0,PAGE);
    shown+=page.length;$('more').hidden=rows.length<=PAGE;
    $('threads').append(...page.map(w=>el('a',{className:'card',href:'#w='+w.id},tag(w.kategoria),el('b',{textContent:w.tytul}),byline(w),
      el('div',{className:'meta',textContent:`Odpowiedzi: ${w.forum_posty?.[0]?.count||0} · Reakcje: ${w.forum_reakcje?.[0]?.count||0}`}))));
    say(shown?'':cat?'W tej kategorii nie ma jeszcze postów.':'Nie ma jeszcze żadnych postów.');
  }catch(e){if(mine===draw)say(problem(e))}
}

/* --- jeden post z odpowiedziami --- */
/* kind: 'watek' albo 'post' (odpowiedź) */
function entry(x,kind){
  const mineEmoji=new Set(),count={};
  for(const r of x.forum_reakcje||[]){count[r.emoji]=(count[r.emoji]||0)+1;if(r.autor===me)mineEmoji.add(r.emoji)}
  const bar=el('div',{className:'bar'},...EMOJI.map(emoji=>{
    const b=el('button',{type:'button',textContent:emoji+(count[emoji]?' '+count[emoji]:'')});
    b.setAttribute('aria-pressed',mineEmoji.has(emoji));
    b.onclick=()=>react(b,kind,x.id,emoji,mineEmoji.has(emoji));
    return b;
  }));
  if(nick&&x.autor!==me)bar.append(el('button',{type:'button',className:'act',textContent:'Zgłoś',onclick:()=>{target={[kind]:x.id};$('reason').value='';$('reportMsg').textContent='';$('report').showModal()}}));
  if(me&&(x.autor===me||me===ADMIN))bar.append(el('button',{type:'button',className:'act',textContent:'Usuń',onclick:()=>del(kind,x.id)}));
  return el('article',{className:'post',id:kind+x.id},kind==='watek'&&tag(x.kategoria),kind==='watek'&&el('h2',{textContent:x.tytul}),byline(x),el('div',{className:'body',textContent:x.tresc}),bar);
}
async function thread(scroll){
  const mine=++draw,id=+hash().get('w'),marked=+hash().get('p');
  try{
    const [[w],replies]=await Promise.all([
      rest(`forum_watki?select=*,${AUTHOR('forum_watki')},forum_reakcje!forum_reakcje_watek_fkey(autor,emoji)&id=eq.${id}`),
      rest(`forum_posty?select=*,${AUTHOR('forum_posty')},forum_reakcje!forum_reakcje_post_fkey(autor,emoji)&watek=eq.${id}&order=created_at.asc,id.asc`)]);
    if(mine!==draw)return;
    $('topic').replaceChildren(...w?[entry(w,'watek')]:[]);
    $('replies').replaceChildren(...replies.map(p=>entry(p,'post')));
    $('replyForm').hidden=!w||!nick;
    $('back').href=w&&hash().get('k')?'#k='+hash().get('k'):'#';
    say(w?'':'Tego posta już nie ma.');
    const m=scroll&&marked&&$('post'+marked);
    if(m){m.classList.add('mark');m.scrollIntoView({block:'center'})}
  }catch(e){if(mine===draw)say(problem(e))}
}
async function react(button,kind,id,emoji,on){
  if(!nick)return say(me?'Najpierw ustaw nick w profilu.':'Zaloguj się, żeby reagować.');
  button.disabled=true;
  try{
    if(on)await remove(`forum_reakcje?${kind}=eq.${id}&autor=eq.${me}&emoji=eq.${encodeURIComponent(emoji)}`);
    else await post('forum_reakcje',{[kind]:id,emoji});
    await thread();
  }catch(e){button.disabled=false;say(problem(e))}
}
async function del(kind,id){
  if(!confirm(kind==='watek'?'Usunąć ten post razem z odpowiedziami?':'Usunąć tę odpowiedź?'))return;
  try{
    const done=await remove(`${kind==='watek'?'forum_watki':'forum_posty'}?id=eq.${id}`);
    if(!done.length)return say('Nie usunięto: brak uprawnień.');
    if(kind==='watek')location.hash='';else await thread();
  }catch(e){say(problem(e))}
}

async function send(form,action){
  const button=form.querySelector('button');
  button.disabled=true;
  try{await action()}catch(e){say(problem(e))}
  button.disabled=false;
}
$('newCat').append(el('option',{value:'',textContent:'Wybierz…'}),...Object.entries(CATS).map(([value,textContent])=>el('option',{value,textContent})));
$('newBtn').onclick=()=>{$('newForm').hidden=false;$('newBtn').hidden=true;$('newCat').value=CATS[hash().get('k')]?hash().get('k'):''};
$('newCancel').onclick=()=>{$('newForm').hidden=true;$('newBtn').hidden=!nick};
$('newForm').onsubmit=e=>{e.preventDefault();send(e.target,async()=>{
  const [w]=await post('forum_watki',{kategoria:$('newCat').value,tytul:$('newTitle').value.trim(),tresc:$('newText').value.trim()});
  e.target.reset();e.target.hidden=true;location.hash='w='+w.id;
})};
$('replyForm').onsubmit=e=>{e.preventDefault();send(e.target,async()=>{
  await post('forum_posty',{watek:+hash().get('w'),tresc:$('replyText').value.trim()});
  e.target.reset();await thread();
})};
$('more').onclick=()=>list(true);
$('reportCancel').onclick=()=>$('report').close();
$('reportForm').onsubmit=async e=>{
  e.preventDefault();
  try{
    await post('forum_zgloszenia',{...target,powod:$('reason').value.trim()||null});
    $('report').close();say('Dziękujemy, zgłoszenie trafiło do organizatora.');
  }catch(err){$('reportMsg').textContent=/duplicate|unique/.test(err.message)?'Ten post już zgłosiłeś.':problem(err)}
};

async function route(){
  const one=!!hash().get('w');
  $('listView').hidden=one;$('threadView').hidden=!one;
  say('');
  if(one){$('topic').replaceChildren();$('replies').replaceChildren();$('replyForm').reset();$('replyForm').hidden=true;say('Ładuję…');await thread(true)}
  else await list();
}
if(!ready)say('Strona nie ma jeszcze ustawionej bazy.');
else whoami().then(()=>{route();addEventListener('hashchange',route)});
