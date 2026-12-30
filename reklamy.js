/* Reklamy Google AdSense. Po założeniu konta AdSense wpisz poniżej swój identyfikator, np. 'ca-pub-1234567890123456'.
   Okno zgody na ciasteczka wyświetla wtedy sam Google: włącz je w AdSense w „Prywatność i wyświetlanie reklam”
   (komunikat dla europejskich przepisów). Własne, niecertyfikowane okienko nie wystarcza do pełnych reklam w Europie.
   Gdzie i ile reklam, ustawia się w AdSense („Reklamy automatyczne”). */
(()=>{
  const ADSENSE='';
  /* bez reklam w nakładce OBS */
  if(!/^ca-pub-\d+$/.test(ADSENSE)||/[?&#]obs=/.test(location.href))return;
  document.head.append(Object.assign(document.createElement('script'),{async:true,crossOrigin:'anonymous',
    src:'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+ADSENSE}));
})();
