/* Quisper: scan a card's QR, play a 30-second preview without showing the title, reveal the year.
   The song list is loaded from canciones.txt (title|artist|year|spotifyId|deezerId|itunesId). */
/* ---------- install on the home screen ---------- */
{
  const btn=document.getElementById('installBtn');
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let deferred=null;
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
  // Android / Chrome: the browser offers installation through this event
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;btn.hidden=false});
  addEventListener('appinstalled',()=>{deferred=null;btn.hidden=true});
  // iPhone / iPad: Safari has no install event, so explain the Share → Add to Home Screen steps
  if(ios&&!standalone)btn.hidden=false;
  btn.onclick=async()=>{
    if(deferred){deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;btn.hidden=true}
    else if(ios)document.getElementById('iosHelp').hidden=false;
  };
  document.getElementById('iosClose').onclick=()=>{document.getElementById('iosHelp').hidden=true};
}

(async()=>{
let RAW='';
try{const r=await fetch('canciones.txt',{cache:'no-cache'});if(!r.ok)throw 0;RAW=await r.text()}
catch(e){document.getElementById('deck').innerHTML='<div class="info"><h2>No se pudo cargar Quisper</h2><p>Revisa tu internet y recarga la página.</p></div>';return}
const SONGS=RAW.trim().split('\n').map((l,i)=>{const p=l.split('|');return{id:i,t:p[0],a:p[1],y:+p[2],sp:p[3],dz:/^\d+$/.test(p[4]||'')?p[4]:'',it:/^\d+$/.test(p[5]||'')?p[5]:''}});
const BYSP=new Map(SONGS.map(s=>[s.sp,s]));
const DEC={1940:['#8a6a3f','#fff'],1950:['#7a5cc4','#fff'],1960:['#2f7fc9','#fff'],1970:['#f0b429','#1d1310'],1980:['#e0457b','#fff'],1990:['#159a83','#fff'],2000:['#ef6c2e','#fff'],2010:['#3d55d1','#fff'],2020:['#9cc93a','#1d1310']};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const song=id=>SONGS[id];
const dec=y=>DEC[Math.min(2020,Math.max(1940,Math.floor(y/10)*10))];
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const C={cur:null,shown:false};

/* ---------- sound: 30-second previews, Deezer first and iTunes as backup ---------- */
// Both services answer by JSONP (no CORS). Preview links can expire, so they are fetched
// when the card is scanned and fetched again if playing fails.
const A={state:'idle',id:null,msg:'',url:'',urlFor:null};
const au=new Audio();au.preload='auto';
au.onended=()=>{if(A.state==='playing'){A.state='idle';refreshDeck()}};
let jpn=0;
function jsonp(url){return new Promise((ok,no)=>{
  const cb='__qp'+(++jpn),sc=document.createElement('script');
  const done=()=>{clearTimeout(tm);try{delete window[cb]}catch(e){window[cb]=undefined}sc.remove()};
  const tm=setTimeout(()=>{done();no(new Error('timeout'))},9000);
  window[cb]=d=>{done();ok(d)};
  sc.onerror=()=>{done();no(new Error('net'))};
  sc.src=url+'&callback='+cb;document.head.appendChild(sc);
})}
async function fromDeezer(s){const d=await jsonp('https://api.deezer.com/track/'+s.dz+'?output=jsonp');if(d&&d.preview)return d.preview;throw new Error('deezer')}
async function fromItunes(s){
  for(const c of ['&country=pe','']){const d=await jsonp('https://itunes.apple.com/lookup?id='+s.it+c);const r=d&&d.results&&d.results[0];if(r&&r.previewUrl)return r.previewUrl}
  throw new Error('itunes');
}
const sources=s=>[s.dz&&fromDeezer,s.it&&fromItunes].filter(Boolean);
const hasPreview=s=>sources(s).length>0;
async function firstUrl(s){for(const f of sources(s)){try{return await f(s)}catch(e){}}throw new Error('nopreview')}
function prefetch(s){A.url='';A.urlFor=null;if(hasPreview(s))firstUrl(s).then(u=>{if(A.id===s.id){A.url=u;A.urlFor=s.id}}).catch(()=>{})}
function prep(s){au.pause();A.id=s.id;A.state='idle';A.msg='';prefetch(s)}
async function toggle(){
  const s=song(A.id);if(!s)return;const was=A.state;
  if(was==='playing'){au.pause();A.state='paused';refreshDeck();return}
  if(was==='paused'){A.state='playing';refreshDeck();au.play().catch(()=>{A.state='paused';refreshDeck()});return}
  if(!hasPreview(s))return;
  A.msg='';let p=null;
  // play() must start inside the tap on iPhone: use the link fetched at scan time if we have it
  if(A.url&&A.urlFor===s.id){au.src=A.url;p=au.play()}
  A.state='loading';refreshDeck();
  try{
    let ok=false;
    if(p){try{await p;ok=true}catch(e){if(e&&e.name==='NotAllowedError')throw e}}
    if(!ok){let last=null;
      for(const f of sources(s)){try{const u=await f(s);au.src=u;await au.play();A.url=u;A.urlFor=s.id;ok=true;break}
        catch(e){last=e;if(e&&e.name==='NotAllowedError')throw e}}
      if(!ok)throw last||new Error('nopreview')}
    A.state='playing';
  }catch(e){A.state='idle';A.url='';
    A.msg=e&&e.name==='NotAllowedError'?'Toca Escuchar otra vez.':'No se pudo cargar la canción. Revisa tu internet y prueba otra vez.'}
  if(A.id===s.id)refreshDeck();
}
function stopAudio(){au.pause();A.state='idle';A.id=null;A.msg=''}
function playButtons(){
  const s=song(A.id);
  if(s&&!hasPreview(s))return `<p class="alt" style="flex-basis:100%">Esta carta no tiene canción disponible. Adivinen sin música o pasen a otra.</p>`;
  const lbl={idle:'▶ Escuchar',loading:'Un momento…',playing:'❚❚ Pausa',paused:'▶ Seguir'}[A.state];
  return `<button class="play" id="play" type="button" ${A.state==='loading'?'disabled':''}>${lbl}</button>${A.msg?`<p class="alt" style="flex-basis:100%">${esc(A.msg)}</p>`:''}`;
}

/* ---------- drawing ---------- */
function sleeve(id,cls=''){
  const s=song(id),[bg,fg]=dec(s.y);
  return `<div class="sl ${cls}" style="background:${bg};color:${fg}"><span class="y">${s.y}</span><span><span class="t">${esc(s.t)}</span><span class="a">${esc(s.a)}</span></span></div>`;
}
function vinyl(label,spin){
  const rings=[128,116,104,92,80,68].map(r=>`<circle cx="150" cy="150" r="${r}" fill="none" stroke="#3a2a26" stroke-width="1.4"/>`).join('');
  const arm=spin?'M262 42 L248 150 L222 188':'M262 42 L262 130 L246 170';
  return `<svg viewBox="0 0 300 300" role="img" aria-label="Tocadiscos">
  <rect x="6" y="6" width="288" height="288" rx="22" fill="#232560"/><circle class="glow" cx="150" cy="150" r="146" fill="none" stroke="#f28c28" stroke-opacity=".55" stroke-width="4"/>
  <circle cx="150" cy="156" r="140" fill="#1b1c48"/>
  <g class="${spin?'spin':''}"><circle cx="150" cy="150" r="138" fill="#151010"/>${rings}
   <path d="M60 80 A110 110 0 0 1 150 40" stroke="#fff" stroke-opacity=".18" stroke-width="8" fill="none" stroke-linecap="round"/>
   <circle cx="150" cy="150" r="48" fill="#d6246e"/><circle cx="150" cy="150" r="42" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 6"/></g>
  <text x="150" y="${label.length>2?162:168}" text-anchor="middle" font-family="Shrikhand,cursive" font-size="${label.length>2?30:52}" fill="#fff">${esc(label)}</text>
  <circle cx="262" cy="42" r="18" fill="#d9d2cf"/><circle cx="262" cy="42" r="8" fill="#7d7470"/>
  <path class="arm" d="${arm}" stroke="#d9d2cf" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
function bindDeck(){
  const b=$('#play');if(b)b.onclick=toggle;
}
function refreshDeck(){deckCards()}

/* ---------- mode: physical cards ---------- */
function deckCards(){
  const s=C.cur!==null?song(C.cur):null;let info;
  const scanIco=`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8"/></svg>`;
  if(!s)info=`<h2>Escanea una carta</h2><p>La canción sonará sin que Quisper muestre el título.</p><div class="row"><button class="play" id="scanBtn" type="button">${scanIco}Escanear carta</button></div>`;
  else if(!C.shown)info=`<h2>¿De qué año es?</h2>${A.state==='playing'?`<span class="status"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>Sonando · 30 segundos</span>`:''}<div class="row">${playButtons()}</div><div class="row"><button class="play ghost" id="revealC" type="button">Revelar</button><button class="play ghost" id="scanBtn" type="button">Otra carta</button></div>`;
  else{const[bg,fg]=dec(s.y);info=`<div class="reveal" style="background:${bg};color:${fg}"><div class="yr">${s.y}</div><h2>${esc(s.t)}</h2><p>${esc(s.a)}</p></div><div class="row"><button class="play" id="scanBtn" type="button">${scanIco}Escanear otra</button></div>`}
  const d=$('#deck');d.classList.toggle('playing',A.state==='playing');
  d.innerHTML=`<div>${vinyl(s&&C.shown?String(s.y):'?',A.state==='playing')}</div><div class="info">${info}</div>`;
  bindDeck();
  $('#scanBtn').onclick=openScan;
  const r=$('#revealC');if(r)r.onclick=()=>{C.shown=true;renderCards()};
}
function renderCards(){
  deckCards();
  $('#board').innerHTML=`<h2>Cómo se juega</h2><p class="sub">Nadie ve la canción hasta que la revelan.</p>
   <ol class="steps"><li><span>Toca <strong>Escanear carta</strong> y apunta al QR.</span></li><li><span>Toca <strong>Escuchar</strong>: suena la canción.</span></li><li><span>Coloca la carta en tu fila, sin voltearla, donde creas que va.</span></li><li><span>Toca <strong>Revelar</strong> y voltea la carta para comprobarlo. Luego, a seguir con las reglas de su mesa.</span></li></ol>`;

}
function pickCard(s){C.cur=s.id;C.shown=false;prep(s);renderCards()}

/* ---------- QR scanner ---------- */
let stream=null,detector=null,scanning=false,tick=0,track=null,zooms=[],zi=0;
const cv=$('#cv'),ctx=cv.getContext('2d',{willReadFrequently:true});
function trackFrom(text){const m=String(text).match(/track[\/:]([A-Za-z0-9]{22})/);return m?BYSP.get(m[1]):null}
async function decode(src,w,h){
  if(detector){try{const r=await detector.detect(src);if(r&&r[0])return r[0].rawValue}catch(e){}}
  if(window.jsQR){if(src!==cv){cv.width=w;cv.height=h;ctx.drawImage(src,0,0,w,h)}const d=ctx.getImageData(0,0,w,h);const r=window.jsQR(d.data,w,h);if(r)return r.data}
  return null;
}
/* Read the centre square (where the on-screen frame is) at full camera resolution,
   so a small printed QR keeps enough pixels; every third try reads the whole picture. */
function crop(src,sw,sh,part,max){
  const side=Math.round(Math.min(sw,sh)*part),sx=(sw-side)>>1,sy=(sh-side)>>1,out=Math.min(side,max);
  cv.width=out;cv.height=out;ctx.drawImage(src,sx,sy,side,side,0,0,out,out);return out;
}
async function decodeFrame(v){
  const vw=v.videoWidth,vh=v.videoHeight;tick++;
  if(tick%3===0){const w=Math.min(1280,vw);return decode(v,w,Math.round(vh*w/vw))}
  const out=crop(v,vw,vh,tick%3===1?.6:.85,1100);return decode(cv,out,out);
}
async function setupTrack(){
  track=stream.getVideoTracks()[0];zooms=[];zi=0;
  const c=track&&track.getCapabilities?track.getCapabilities():{};const adv=[];
  if(c.focusMode&&c.focusMode.includes('continuous'))adv.push({focusMode:'continuous'});
  if(c.zoom&&c.zoom.max>1){zooms=[1,2,3].filter(z=>z>=c.zoom.min&&z<=c.zoom.max);if(zooms.length>1){zi=Math.min(1,zooms.length-1);adv.push({zoom:zooms[zi]})}}
  if(adv.length){try{await track.applyConstraints({advanced:adv})}catch(e){}}
  const b=$('#zoomBtn');b.hidden=zooms.length<2;b.textContent='Zoom '+(zooms[zi]||1)+'×';
}
$('#zoomBtn').onclick=async()=>{if(!track||zooms.length<2)return;zi=(zi+1)%zooms.length;try{await track.applyConstraints({advanced:[{zoom:zooms[zi]}]})}catch(e){}$('#zoomBtn').textContent='Zoom '+zooms[zi]+'×'};
function handle(text){
  if(!text)return false;
  const s=trackFrom(text);
  if(!s){$('#scanMsg').textContent='Ese QR no es de una carta de Quisper. Prueba con otra.';return false}
  try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
  closeScan();pickCard(s);return true;
}
async function openScan(){
  stopAudio();$('#scan').hidden=false;$('#scanMsg').textContent='Apunta al código QR de la carta';
  if(!detector&&'BarcodeDetector' in window){try{detector=new BarcodeDetector({formats:['qr_code']})}catch(e){detector=null}}
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
    const v=$('#video');v.srcObject=stream;await v.play();await setupTrack();scanning=true;loop();
  }catch(e){$('#scanMsg').textContent='No se pudo abrir la cámara. Toca «Tomar foto» y fotografía el QR.'}
}
function loop(){
  if(!scanning)return;
  const v=$('#video');
  setTimeout(async()=>{
    if(!scanning)return;
    if(v.readyState>=2&&v.videoWidth){
      if(handle(await decodeFrame(v)))return;
    }
    loop();
  },120);
}
function closeScan(){scanning=false;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;track=null;$('#scan').hidden=true}
$('#scanClose').onclick=()=>{closeScan();refreshDeck()};
$('#photo').onchange=async e=>{
  const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  try{
    let b;
    try{b=await createImageBitmap(f)}catch(x){
      const u=URL.createObjectURL(f);
      b=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=u});
      setTimeout(()=>URL.revokeObjectURL(u),5000);
    }
    const k=Math.min(1,1800/Math.max(b.width,b.height));
    const w=Math.round(b.width*k),h=Math.round(b.height*k);
    cv.width=w;cv.height=h;ctx.drawImage(b,0,0,w,h);
    let txt=await decode(cv,w,h);
    for(const part of [.5,.75]){if(txt)break;const out=crop(b,b.width,b.height,part,1400);txt=await decode(cv,out,out)}
    if(!handle(txt))$('#scanMsg').textContent='No encontré un QR de Quisper en la foto. Acércate más y prueba otra vez.';
  }catch(err){$('#scanMsg').textContent='No pude leer esa foto. Prueba otra vez.'}
};

/* ---------- start ---------- */
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#scan').hidden){closeScan();refreshDeck()}});
['qp-tok','qp-cid'].forEach(store.del);  // old Spotify login, no longer used
renderCards();
})();
