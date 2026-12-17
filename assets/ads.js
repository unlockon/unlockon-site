/* 広告計測（社長室の広告用LPだけで読み込む）
   - Metaピクセル・Google広告タグ：IDが未設定（XXXX）のあいだは何も送らない
   - 広告の流入元（utm_*・fbclid・gclid）を保存し、フォーム送信に付ける
   - フォーム送信：ENDPOINT（Apps Script）へ送ったあと完了ページへ移動。完了ページでLeadを計測 */
(function(){
  var META_PIXEL_ID='29634424059531563', GADS_ID='AW-XXXX', GADS_LABEL='XXXX';
  var ENDPOINT='https://script.google.com/macros/s/AKfycbzWrNEeXJljbr2SBX_82g8r1h_f2uPRGn1JdrXZ4u4V01GPxmTdn4dqg2tzyq8ymNXyRA/exec'; // Apps ScriptのウェブアプリURL（デプロイ後に差し替え）
  var on=function(id){return id&&id.indexOf('XXXX')<0;};

  // 流入元の保存（最初の値を30日保持）
  var P=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'],src={};
  try{src=JSON.parse(localStorage.getItem('uo_src')||'{}');}catch(e){}
  var qs=new URLSearchParams(location.search),hit=false;
  P.forEach(function(k){var v=qs.get(k);if(v){src[k]=v;hit=true;}});
  if(hit){src._t=Date.now();try{localStorage.setItem('uo_src',JSON.stringify(src));}catch(e){}}
  if(src._t&&Date.now()-src._t>30*864e5)src={};

  // Metaピクセル
  if(on(META_PIXEL_ID)){
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init',META_PIXEL_ID);fbq('track','PageView');
  }
  var fb=function(ev,p,id){if(window.fbq)fbq('track',ev,p||{},id?{eventID:id}:undefined);};
  var ga=function(ev,p){if(window.gtag)gtag('event',ev,p||{});};

  // Google広告タグ（GA4のgtagに相乗り）
  if(on(GADS_ID)){var w=function(){if(window.gtag){gtag('config',GADS_ID);}else setTimeout(w,300);};w();}

  var thanks=/\/thanks\/?$/.test(location.pathname);
  if(thanks){
    var lead={};try{lead=JSON.parse(sessionStorage.getItem('uo_lead')||'{}');}catch(e){}
    if(lead.id&&!lead.sent){
      fb('Lead',{content_name:lead.want,fv:lead.fv},lead.id);
      ga('generate_lead',{form_name:'社長室広告LP',want:lead.want,fv:lead.fv});
      if(on(GADS_ID)&&on(GADS_LABEL)&&window.gtag)gtag('event','conversion',{send_to:GADS_ID+'/'+GADS_LABEL,transaction_id:lead.id});
      lead.sent=1;try{sessionStorage.setItem('uo_lead',JSON.stringify(lead));}catch(e){}
    }
    document.documentElement.setAttribute('data-want',lead.want==='資料＋相談'?'consult':'doc');
    return;
  }

  fb('ViewContent',{content_name:'社長室LP',fv:window.UO_FV});
  // フォームが見えたら「フォームを開いた」
  var f=document.getElementById('adform');if(!f)return;
  var seen=false;
  if('IntersectionObserver' in window){new IntersectionObserver(function(es,o){es.forEach(function(e){if(e.isIntersecting&&!seen){seen=true;fb('InitiateCheckout',{content_name:'社長室フォーム'});ga('form_view',{form_name:'社長室広告LP'});o.disconnect();}});},{threshold:.4}).observe(f);}

  f.addEventListener('submit',function(e){
    e.preventDefault();
    var err=document.getElementById('aderr'),ok=f.checkValidity();
    err.hidden=ok;if(!ok){var bad=f.querySelector(':invalid');if(bad)bad.focus();return;}
    var btn=document.getElementById('adsend');btn.disabled=true;btn.textContent='送信しています…';
    var d={};new FormData(f).forEach(function(v,k){d[k]=v;});
    d.id='L'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    d.fv=window.UO_FV||'';d.page=location.pathname;d.ua=navigator.userAgent;
    for(var k in src)if(k!=='_t')d[k]=src[k];
    var c=document.cookie.match(/_fbp=([^;]+)/);if(c)d.fbp=c[1];
    var c2=document.cookie.match(/_fbc=([^;]+)/);if(c2)d.fbc=c2[1];
    try{sessionStorage.setItem('uo_lead',JSON.stringify({id:d.id,want:d.want,fv:d.fv}));}catch(x){}
    var go=function(){location.href='thanks/';};
    if(!on(ENDPOINT)){go();return;}
    fetch(ENDPOINT,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(d)}).then(go,go);
    setTimeout(go,4000);
  });
})();
