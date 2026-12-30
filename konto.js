/* konto użytkownika: logowanie przez Supabase Auth i prosty profil */
const SESSION='konto',HERE=location.origin+location.pathname;
let session=null,userId=null;
const say=m=>$('msg').textContent=m;
const ADMIN='a5e4b331-7396-4925-b7c4-30753371bd7f'; /* tego konta nie usuwa się ze strony */
const show=id=>{['login','newPass','profile'].forEach(x=>$(x).hidden=x!==id);$('danger').hidden=id!=='profile'||!userId||userId===ADMIN};
function keep(d){
  session=d&&{access:d.access_token,refresh:d.refresh_token,until:Date.now()+(+d.expires_in||3600)*1000};
  try{session?localStorage.setItem(SESSION,JSON.stringify(session)):localStorage.removeItem(SESSION)}catch(e){}
}
const auth=(path,body,token,method='POST')=>db('/auth/v1/'+path,{method,body:body&&JSON.stringify(body)},token);
/* aktualny token; po wygaśnięciu odnawiany */
async function token(){
  if(!session)return null;
  if(Date.now()>session.until-60000)try{keep(await auth('token?grant_type=refresh_token',{refresh_token:session.refresh}))}
  catch(e){if(e.status>=400&&e.status<500)keep(null);throw e}
  return session.access;
}
const POLISH=[[/invalid login credentials/i,'Zły e-mail lub hasło.'],[/email not confirmed/i,'Najpierw potwierdź e-mail, klikając link z wiadomości.'],
  [/already registered/i,'Takie konto już istnieje.'],[/signups? not allowed|signups are disabled/i,'Rejestracja jest jeszcze wyłączona.'],
  [/rate limit|only request this after/i,'Za dużo prób. Spróbuj za kilka minut.'],[/not authorized/i,'Na ten adres nie można jeszcze wysłać wiadomości.'],
  [/password/i,'Hasło jest za słabe (co najmniej 8 znaków).']];
const fail=e=>say(POLISH.find(([r])=>r.test(e.message))?.[1]||'Nie udało się: '+e.message);

async function open_(){
  if(!session){show('login');return}
  try{
    const t=await token(),user=await auth('user',null,t,'GET');
    userId=user.id;$('who').textContent='Zalogowano: '+user.email;show('profile');
    const [pub]=await db('/rest/v1/profile?select=nick,avatar&id=eq.'+userId,{},t),[own]=await db('/rest/v1/profile_dane?select=lichess,chesscom,fide&id=eq.'+userId,{},t);
    for(const [k,v] of Object.entries({...pub,...own}))$(k).value=v||'';
  }catch(e){
    if(e.status===401||e.status===403){keep(null);show('login');return say('Zaloguj się ponownie.')}
    say(e.status===404?'Profile nie są jeszcze włączone w bazie.':'Nie udało się wczytać profilu: '+e.message);
  }
}
/* zmienia swój wiersz, a gdy go jeszcze nie ma, dodaje */
async function save(table,row,t){
  const done=await db(`/rest/v1/${table}?id=eq.${userId}`,{method:'PATCH',body:JSON.stringify(row)},t);
  if(!done.length)await db('/rest/v1/'+table,{method:'POST',body:JSON.stringify({id:userId,...row})},t);
}
$('profile').onsubmit=async e=>{
  e.preventDefault();say('Zapisuję…');
  const v=id=>$(id).value.trim()||null;
  try{
    const t=await token();
    await save('profile',{nick:v('nick'),avatar:v('avatar')||'p'},t);
    await save('profile_dane',{lichess:v('lichess'),chesscom:v('chesscom'),fide:v('fide')},t);
    say('Zapisano.');
  }catch(err){say(/duplicate|unique/i.test(err.message)?'Ten nick jest już zajęty.':/check constraint/i.test(err.message)?'Nick może mieć litery, cyfry, spacje, _ i - (bez „admin” i „organizator”).':err.status===404?'Profile nie są jeszcze włączone w bazie.':'Nie zapisano: '+err.message)}
};
$('login').onsubmit=async e=>{
  e.preventDefault();say('Loguję…');
  try{keep(await auth('token?grant_type=password',{email:$('email').value,password:$('pass').value}));$('pass').value='';say('');await open_()}catch(err){fail(err)}
};
$('signup').onclick=async()=>{
  if(!$('login').reportValidity())return;
  if(!$('agree').checked)return say('Żeby założyć konto, zaznacz zgodę na regulamin i politykę prywatności.');
  say('Zakładam konto…');
  try{
    const d=await auth('signup?redirect_to='+encodeURIComponent(HERE),{email:$('email').value,password:$('pass').value});
    $('pass').value='';
    if(d.access_token){keep(d);say('');await open_()}else say('Sprawdź pocztę i kliknij link potwierdzający.');
  }catch(err){fail(err)}
};
$('forgot').onclick=async()=>{
  if(!$('email').reportValidity()||!$('email').value)return say('Wpisz swój e-mail.');
  try{await auth('recover?redirect_to='+encodeURIComponent(HERE),{email:$('email').value});say('Jeśli takie konto istnieje, wysłaliśmy link do zmiany hasła.')}catch(err){fail(err)}
};
$('newPass').onsubmit=async e=>{
  e.preventDefault();
  try{await auth('user',{password:$('pass2').value},await token(),'PUT');$('pass2').value='';say('Hasło zmienione.');await open_()}catch(err){fail(err)}
};
$('logout').onclick=async()=>{
  try{await auth('logout?scope=local',null,await token())}catch(e){console.warn(e)}
  keep(null);$('profile').reset();say('Wylogowano.');show('login');
};

$('delete').onclick=async()=>{
  if(!confirm('Na pewno usunąć konto? Posty na forum zostaną jako [deleted-user]. Tego nie da się cofnąć.'))return;
  say('Usuwam…');
  try{
    await db('/rest/v1/rpc/usun_konto',{method:'POST',body:'{}'},await token());
    userId=null;keep(null);$('profile').reset();show('login');say('Konto zostało usunięte.');
  }catch(e){say(e.status===404?'Usuwanie konta nie jest jeszcze włączone w bazie. Napisz do organizatora.':'Nie usunięto konta: '+e.message)}
};

(()=>{
  if(!ready)return say('Strona nie ma jeszcze ustawionej bazy.');
  /* powrót z linku w e-mailu albo z Google: dane logowania są po znaku # */
  const hash=new URLSearchParams(location.hash.slice(1));
  if(location.hash)history.replaceState(null,'',location.pathname);
  if(hash.get('error'))say('Link jest nieważny lub wygasł. Spróbuj jeszcze raz.');
  if(hash.get('access_token')){keep(Object.fromEntries(hash));if(hash.get('type')==='recovery')return show('newPass')}
  else try{session=JSON.parse(localStorage.getItem(SESSION))}catch(e){}
  $('google').href=CONFIG.url.replace(/\/$/,'')+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(HERE);
  db('/auth/v1/settings').then(s=>$('google').hidden=!s.external?.google).catch(()=>{});
  open_();
})();
