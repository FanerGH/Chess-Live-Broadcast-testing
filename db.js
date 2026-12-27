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
