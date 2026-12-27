/* Wczytuje logo, stopkę i autora zapisane w panelu. Gdy się nie uda, zostają napisy z pliku HTML. */
(async()=>{
  if(typeof CONFIG==='undefined'||CONFIG.url.includes('TWOJ'))return;
  try{
    const r=await fetch(CONFIG.url.replace(/\/$/,'')+'/rest/v1/ustawienia?select=*&id=eq.1',{headers:{apikey:CONFIG.key}});
    if(!r.ok)return;
    const u=(await r.json())[0];
    if(!u)return;
    const q=s=>document.querySelector(s);
    if(u.nazwa)q('.site-footer strong').textContent=u.nazwa;
    if(u.autor)q('.site-footer-brand span').textContent='Autor: '+u.autor;
    if(u.copyright)q('.site-footer .copy span').textContent=u.copyright;
    const links=(u.linki||[]).filter(l=>l.nazwa&&/^(https?:\/\/|mailto:)/i.test(l.url));
    if(links.length)q('.site-footer nav').replaceChildren(...links.map(l=>Object.assign(document.createElement('a'),{textContent:l.nazwa,href:l.url})));
    const logo=q('.logo'),icon=q('link[rel="icon"]');
    /* logo z panelu także na karcie przeglądarki */
    if(icon&&/^data:image\/png;base64,/.test(u.logo)){icon.type='image/png';icon.href=u.logo}
    if(logo&&/^data:image\/png;base64,/.test(u.logo))logo.replaceWith(Object.assign(document.createElement('img'),{className:'logo',src:u.logo,alt:u.nazwa||'Logo'}));
  }catch(e){console.warn(e)}
})();
