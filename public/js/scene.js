/* The railway: draws the moving scene and runs the ride between stations. */
const $ = id => document.getElementById(id);
export const calm = matchMedia('(prefers-reduced-motion:reduce)');
const cities = { // x is the station's place on the line
  jaipur: { name: 'Jaipur', x: 0, hi: 'जयपुर', en: 'JAIPUR' },
  delhi: { name: 'Delhi', x: 4200, hi: 'नई दिल्ली', en: 'NEW DELHI' },
  meerut: { name: 'Meerut', x: 8400, hi: 'मेरठ सिटी', en: 'MEERUT CITY' },
  lucknow: { name: 'Lucknow', x: 14400, hi: 'लखनऊ', en: 'LUCKNOW' },
  varanasi: { name: 'Varanasi', x: 19400, hi: 'वाराणसी जं.', en: 'VARANASI JN.' }
};
const stops = Object.values(cities);
let whenArrived = () => {};
/* How dark it is in India right now: 0 by day, 1 at night, in between at dawn and dusk */
function darkness() {
  const h = ((Date.now() / 36e5 + 5.5) % 24 + 24) % 24;
  return h < 5 || h >= 19 ? 1 : h < 6.5 ? (6.5 - h) / 1.5 : h >= 17.5 ? (h - 17.5) / 1.5 : 0;
}
let night = darkness();

/* ---------- 2. THE SCENE ----------
   Everything stands at a world position X. Layers with a smaller "p" move slower, which gives depth. */
const cv = $('scene'), c = cv.getContext('2d');
let W=0, H=0, k=1, rail=0, sayEnd=0;            // canvas size, drawing scale, height of the track
const START = 6980;
let cam = START, vel = 0, go = false; // camera (train) position, speed, signal state
const RIVERS = [[5560, 'Crossing the Yamuna'], [11250, 'Crossing the Ganga']], HALF = 560; // middle of each river, and half its width
const GHAT = cities.varanasi.x; // in Varanasi the river runs beside the line

const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rnd=i=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// colours of the land along the line: position, sky, hills, field
const land=[[0,'#F2B59B','#C98570','#C79F66'],[2100,'#F0C7A4','#B98C66','#BFA45F'],[4200,'#A9C9DC','#8AA09A','#8FA257'],[7000,'#86C0DB','#6FA38E','#7FA544'],
            [9400,'#86C0DB','#6FA38E','#6F9A3C'],[11250,'#9CCBD3','#6E9F86','#7D9E4A'],[14400,'#93C7B2','#5F9478','#5C8E48'],[17000,'#BFD3C4','#7FA083','#B7A53A'],[19400,'#F4C98F','#C79A72','#8C9A55']];
function tint(n){let i=0;while(i<land.length-2&&cam>land[i+1][0])i++;
  const a=land[i],b=land[i+1],t=clamp((cam-a[0])/(b[0]-a[0]),0,1),p=hex(a[n]),q=hex(b[n]);
  return `rgb(${p.map((v,j)=>Math.round(lerp(v,q[j],t)))})`}
const sx=(X,p)=>W/2+(X-cam)*p*k;
const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
const poly=(f,...pts)=>{c.fillStyle=f;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.fill()};
const disc=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const arch=(x,y,w,h,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x-w/2,y-h+w/2);c.quadraticCurveTo(x-w/2,y-h+w*.12,x,y-h);c.quadraticCurveTo(x+w/2,y-h+w*.12,x+w/2,y-h+w/2);c.lineTo(x+w/2,y);c.fill()};
function each(step,p,pad,fn){const r=(W/2)/(p*k)+pad;for(let i=Math.ceil((cam-r)/step);i*step<cam+r;i++)fn(i,i*step)}
// draw at a place using unscaled units, y going up from the ground
function at(X,p,y,fn){const x=sx(X,p);if(x<-460*k||x>W+460*k)return;c.save();c.translate(x,y);c.scale(k,k);fn();c.restore()}

function hawaMahal(){const w=23,h=31;[11,11,9,5,3].forEach((n,r)=>{const y=-r*h;
  box(-n*w/2,y-h,n*w,h,r%2?'#D07F6C':'#D98B78');box(-n*w/2,y-h,n*w,2.5,'#F8E3D6');
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w;arch(x,y-4,14,21,'#F8E3D6');arch(x,y-4,9,17,'#8F4336');
    if(r===4||i===0||i===n-1||n-2>[11,9,5,3,0][r]&&(i<(n-[11,9,5,3,0][r])/2||i>=n-(n-[11,9,5,3,0][r])/2)){c.fillStyle='#F8E3D6';c.beginPath();c.arc(x,y-h,8,Math.PI,0);c.fill();box(x-.8,y-h-13,1.6,6,'#F8E3D6')}}})}
function clockFace(f){ // shows the real time in India
  disc(0,-160,19,f);const min=Math.floor(Date.now()/6e4)+330,m=min%60/60*6.283,hh=min/60%12/12*6.283;
  c.strokeStyle='#161616';c.lineCap='round';for(const[a,l,t]of[[m,15,2.2],[hh,9.5,3.2]]){c.lineWidth=t;c.beginPath();c.moveTo(0,-160);c.lineTo(Math.sin(a)*l,-160-Math.cos(a)*l);c.stroke()}}
function ghantaGhar(){ // the real one is dark red with three arches
  const wall='#8C3B34',trim='#B5655A',dark='#4A1D1A';
  box(-104,-86,208,86,wall);box(-108,-90,216,6,trim);box(-104,-68,208,3,trim);
  for(const x of[-66,0,66]){arch(x,0,48,62,trim);arch(x,0,38,55,dark)}
  box(-78,-116,156,27,wall);for(const x of[-58,-42,42,58])arch(x,-92,10,18,dark);
  for(const x of[-66,66]){box(x-15,-128,30,14,wall);c.fillStyle=trim;c.beginPath();c.arc(x,-128,15,Math.PI,0);c.fill();box(x-1,-152,2,10,trim)}
  box(-29,-190,58,102,wall);box(-33,-194,66,6,trim);box(-31,-128,62,4,trim);for(const x of[-9,9])arch(x,-100,9,20,'#E9D9B0');
  disc(0,-160,22,trim);clockFace('#fff');
  for(const x of[-26,26])disc(x,-198,5,trim);
  c.fillStyle=wall;c.beginPath();c.arc(0,-194,21,Math.PI,0);c.fill();box(-1,-230,2,16,trim)}
function rumiDarwaza(){
  for(const s of[-1,1]){box(s*98-15,-150,30,150,'#D8C08E');for(let i=0;i<4;i++)arch(s*98,-8-i*36,13,25,'#8C7146');c.fillStyle='#EBDDB6';c.beginPath();c.arc(s*98,-150,15,Math.PI,0);c.fill();box(s*98-1,-176,2,14,'#8C7146')}
  arch(0,0,176,206,'#D8C08E');
  for(let i=-6;i<=6;i++){const a=i/6*1.25;disc(Math.sin(a)*80,-112-Math.cos(a)*78,7.5,'#EBDDB6')}
  arch(0,0,136,172,'#EBDDB6');arch(0,0,118,154,'#C6A970');arch(0,0,96,130,'#EBDDB6');arch(0,0,82,116,'#B4945A');arch(0,0,54,82,'#6E5631');
  box(-13,-226,26,24,'#D8C08E');arch(0,-203,12,19,'#8C7146');c.fillStyle='#EBDDB6';c.beginPath();c.arc(0,-226,16,Math.PI,0);c.fill();box(-1,-254,2,14,'#8C7146')}
function lalQila(){ // the Lahori Gate, with the domes of Jama Masjid behind it
  const red='#B0492F',lit='#C9654A',deep='#7A2C1C',white='#F3ECE0';
  for(const[x,r]of[[-118,17],[-78,23],[-38,17]]){box(x-r*.8,-116,r*1.6,30,'#D9C3AE');c.fillStyle=white;c.beginPath();c.moveTo(x-r,-114);c.bezierCurveTo(x-r*1.5,-114-r*1.3,x-r*.3,-114-r*1.6,x,-114-r*2.2);c.bezierCurveTo(x+r*.3,-114-r*1.6,x+r*1.5,-114-r*1.3,x+r,-114);c.fill();for(const j of[-.5,0,.5])box(x+j*r-1,-114-r*(j?1.1:1.7),1.6,r*(j?1.1:1.7),'#8E8A84')}
  for(const x of[-150,-8]){box(x-6,-196,12,110,lit);for(let i=0;i<6;i++)box(x-1,-190+i*17,2,14,white);chhatri(x,-196,9,white,'#D9C3AE')}
  box(-260,-82,520,82,red);box(-260,-60,520,4,lit); // the long wall
  for(let x=-256;x<256;x+=15){box(x,-92,9,11,red);c.fillStyle=red;c.beginPath();c.arc(x+4.5,-92,4.5,Math.PI,0);c.fill()}
  for(let x=-240;x<250;x+=30)if(Math.abs(x)>84)arch(x,-12,15,34,deep);
  box(-52,-124,104,124,red);box(-52,-124,104,5,lit);arch(0,0,58,96,lit);arch(0,0,44,82,deep); // the gate
  for(const s of[-1,1]){box(s*66-17,-150,34,150,lit);box(s*66-17,-150,7,150,red);box(s*66-20,-153,40,6,white);for(const y of[-124,-92,-58])arch(s*66+2,y+16,11,20,deep);chhatri(s*66,-153,16,white,lit)}
  for(let i=-3;i<=3;i++){box(i*13-4,-134,8,10,white);c.fillStyle=white;c.beginPath();c.arc(i*13,-134,5.5,Math.PI,0);c.fill()}
  const wave=calm.matches?0:Math.sin(performance.now()/420)*2;box(-1.2,-214,2.4,80,'#4A5357'); // the flag
  ['#E8822B','#FFFFFF','#2E7D3B'].forEach((f,i)=>poly(f,[1,-213+i*8],[40,-213+i*8+wave],[40,-205+i*8+wave],[1,-205+i*8]));disc(20,-201+wave/2,2.6,'#1D3C82')}
function chhatri(x,y,r,dome,post){box(x-r,y-r*.9,2.4,r*.9,post);box(x+r-2.4,y-r*.9,2.4,r*.9,post);box(x-r-2,y-r*1.05,r*2+4,r*.25,post);c.fillStyle=dome;c.beginPath();c.arc(x,y-r,r*.9,Math.PI,0);c.fill();box(x-.8,y-r*2.3,1.6,r*.6,post)}
function shikhara(x,y,w,h,f,d){ // a tall temple spire
  c.fillStyle=f;c.beginPath();c.moveTo(x-w/2,y);c.bezierCurveTo(x-w/2,y-h*.55,x-w*.16,y-h*.8,x-w*.07,y-h);c.lineTo(x+w*.07,y-h);c.bezierCurveTo(x+w*.16,y-h*.8,x+w/2,y-h*.55,x+w/2,y);c.fill();
  for(const j of[-.24,0,.24])box(x+j*w-1,y-h*(j?.52:.86),2,h*(j?.52:.86),d);disc(x,y-h-2,w*.1,d);box(x-.8,y-h-18,1.6,16,d);poly('#E8622B',[x+1,y-h-18],[x+14,y-h-13],[x+1,y-h-8])}
function ghat(){ // houses, temples and the long steps down to the river
  const walls=['#E3A15F','#D9775A','#EBD3A0','#B9574A','#E8BE6B','#CF8F6B','#E9DCC0'];
  for(let i=0;i<13;i++){const x=-370+i*57,h=62+rnd(i+21)*62,f=walls[i%7];box(x,-58-h,56,h,f);box(x-2,-58-h,60,5,'#7B4A33');
    for(let r=0;r<Math.floor(h/30);r++)for(let j=0;j<3;j++)arch(x+11+j*17,-68-r*29,9,17,(i+r+j)%4?'#6B3B2C':'#2F6E7E')}
  shikhara(-150,-104,54,112,'#C8553D','#F2B705');shikhara(-104,-92,34,72,'#D9775A','#8C3B2A');shikhara(52,-112,62,132,'#F2B705','#B87A12');shikhara(104,-98,38,82,'#E8BE6B','#B87A12');shikhara(210,-100,46,96,'#B9574A','#F2B705');
  for(let i=0;i<8;i++)box(-400-i*3,-58+i*8,800+i*6,8.5,i%2?'#C9A67C':'#DDBE94'); // steps
  for(const x of[-300,-190,-70,120,290])box(x,-58,13,60,'#B28B62');
  for(const[x,y,f]of[[-236,-14,'#E8622B'],[-128,-24,'#F2B705'],[-18,-10,'#E8622B'],[84,-20,'#C4161C'],[182,-10,'#F2B705'],[250,-22,'#E8622B']]){box(x-1,y-26,2,26,'#5A3A22');c.fillStyle=f;c.beginPath();c.moveTo(x-19,y-22);c.quadraticCurveTo(x,y-41,x+19,y-22);c.fill()}
  for(let i=0;i<22;i++){const x=-330+rnd(i+70)*660,y=-6-Math.floor(rnd(i+90)*6)*8;box(x-1.6,y-10,3.2,10,['#fff','#E8622B','#1F4E9E','#C4161C'][i%4]);disc(x,y-12,2,'#6B4630')}}
const landmark={jaipur:hawaMahal,delhi:lalQila,meerut:ghantaGhar,lucknow:rumiDarwaza,varanasi:ghat};
function boat(x,y,f,t){c.save();c.translate(x,y+(calm.matches?0:Math.sin(t/700+x)*1.2));c.scale(k*.8,k*.8);c.fillStyle=f;c.beginPath();c.moveTo(-46,-9);c.quadraticCurveTo(0,13,46,-9);c.lineTo(36,5);c.quadraticCurveTo(0,14,-36,5);c.fill();box(-30,-6,60,3,'#F3ECE0');box(-1.5,-22,3,16,'#3A3A3A');disc(0,-25,4,'#6B4630');box(-5,-21,10,12,'#fff');c.restore()}

function person(x,s,shirt){box(x-3,-s*.42,6,s*.42,'#2F3336');box(x-5,-s*.82,10,s*.44,shirt);disc(x,-s*.92,4.4,'#6B4630')}
function board(ct){box(-222,-182,232,82,'#161616');box(-218,-178,224,74,'#F7C600');
  c.fillStyle='#161616';c.textAlign='center';c.font='700 27px Mukta,"Noto Sans Devanagari",sans-serif';c.fillText(ct.hi,-106,-149);
  c.font='700 34px Khand,"Arial Narrow",sans-serif';c.fillText(ct.en,-106,-114)}
function station(ct){ // platform, shelter, passengers and the yellow board
  box(-640,-15,1280,15,'#A9A79F');box(-640,-15,1280,3,'#F7C600');
  for(const s of[-1,1]){for(let i=0;i<3;i++)box(s*(330+i*110)-3,-104,6,90,'#4A5357');box(s>0?300:-590,-112,290,10,'#7C3A2C')}
  c.save();c.translate(0,-15);[[-300,34,'#B3231B'],[-268,30,'#1F4E9E'],[262,35,'#fff'],[292,31,'#0B5D3B'],[420,34,'#B3231B'],[-430,33,'#F2B705']].forEach(a=>person(...a));c.restore();
  box(-198,-176,8,162,'#161616');box(-22,-176,8,162,'#161616');
  board(ct);
  // tea stall
  box(-318,-92,84,78,'#0B5D3B');box(-326,-100,100,9,'#F2B705');box(-316,-134,80,34,'#fff');c.fillStyle='#B3231B';c.font='700 27px Mukta,sans-serif';c.fillText('चाय',-276,-108);person(-276,40,'#fff')}

function tree(x,y,r,f,trunk='#5E4630'){box(x-r*.1,y-r*.8,r*.2,r*.8,trunk);disc(x-r*.45,y-r*1.05,r*.55,f);disc(x+r*.45,y-r*1.05,r*.55,f);disc(x,y-r*1.45,r*.65,f)}

/* the train: an engine at each end, so it can leave in either direction */
const LOCO=172, COACH=206, GAP=7, UNITS=[LOCO,COACH,COACH,COACH,LOCO], LEN=UNITS.reduce((a,b)=>a+b+GAP,-GAP);
function wheels(x,w){for(const u of[24,48,w-48,w-24]){disc(x+u,-9,9,'#2A2A2A');disc(x+u,-9,3.4,'#B9B9B4');const a=cam/14;c.strokeStyle='#B9B9B4';c.lineWidth=1.6;c.beginPath();c.moveTo(x+u-Math.cos(a)*7,-9-Math.sin(a)*7);c.lineTo(x+u+Math.cos(a)*7,-9+Math.sin(a)*7);c.stroke()}}
function windows(x,coach,glass,head){for(let j=0;j<8;j++){const a=x+32+j*18.4;box(a,-54,12,13,glass);
  if(rnd(coach*31+j*7)>.45){disc(a+6,-46.5,3,head);box(a+2,-43.5,8,2.5,head)}}}
function lights(x0){ // drawn again after dark, so they stay bright
  let x=x0-LEN/2;UNITS.forEach((w,i)=>{if(w===LOCO){const f=i?1:-1,m=x+w/2+f*80;if(f>0===vel>=0){c.fillStyle='#FFF3B030';c.beginPath();c.moveTo(m,-32);c.lineTo(m+f*330,-62);c.lineTo(m+f*330,0);c.fill()}disc(m,-30,4.5,'#FFF3B0')}else windows(x,i,'#FFD76A','#7A5A2A');x+=w+GAP})}
function train(){
  let x=-LEN/2;
  UNITS.forEach((w,i)=>{
    c.save();c.translate(0,vel?Math.sin(cam/55+i*1.7)*.8:0);
    box(x+8,-19,w-16,7,'#2A2A2A');
    if(w===LOCO){const f=i?1:-1,m=x+w/2;c.save();c.translate(m,0);c.scale(f,1);
      poly('#C4161C',[-86,-18],[-86,-70],[60,-70],[80,-50],[86,-40],[86,-18]);
      box(-86,-40,172,9,'#fff');poly('#24343C',[50,-64],[60,-64],[75,-49],[50,-49]);
      for(let j=0;j<5;j++)box(-74+j*20,-62,13,15,'#8E1015');
      disc(80,-30,3.6,'#FFF3B0');box(-60,-75,96,5,'#5F6568');
      c.strokeStyle='#2A2A2A';c.lineWidth=2.4;c.beginPath();c.moveTo(-34,-75);c.lineTo(-14,-92);c.lineTo(-30,-108);c.moveTo(-46,-108);c.lineTo(-14,-108);c.stroke();c.restore()}
    else{box(x,-70,w,52,'#1D4E89');box(x+2,-74,w-4,5,'#8E989C');box(x,-56,w,17,'#A9C6E0');
      windows(x,i,'#24343C','#6B4630');
      c.fillStyle='#fff';c.textAlign='center';c.font='700 10.500px Mukta,sans-serif';c.fillText(i===2?'मेरी गली एक्सप्रेस':'MERI GALI EXPRESS',x+w/2,-27);
      for(const d of[8,w-20]){box(x+d,-64,12,44,'#163E6E');box(x+d+3,-54,6,11,'#A9C6E0')}}
    c.restore();wheels(x,w);x+=w;if(i<4)box(x,-26,GAP,5,'#2A2A2A');x+=GAP})}

function draw(t){
  const hz=rail-62*k, field=tint(3);
  box(0,0,W,H,tint(1));
  if(night){c.globalAlpha=night;box(0,0,W,H,'#86C0DB');c.globalAlpha=1} // a warm sky turns blue before dark
  if(night<.7)disc(W*.78,hz-(H>W?235:300)*k*.9+night*150*k,30*k,'#FFF1C2');
  each(900,.12,400,(i,X)=>{const x=sx(X,.12)+(calm.matches?0:(t/260+i*400)%60),y=Math.max(hz-(200+rnd(i)*70)*k,sayEnd+(40+rnd(i)*50)*k);if(night>.7)return;c.fillStyle='#fff';c.beginPath();c.moveTo(x-52*k,y);for(const[a,r]of[[-36,13],[-10,22],[18,16],[40,11]])c.arc(x+a*k,y,r*k,Math.PI,0);c.lineTo(x+56*k,y);c.lineTo(x+50*k,y+5*k);c.lineTo(x-46*k,y+5*k);c.fill()});
  // far hills, high near Jaipur (the Aravallis), low tree line elsewhere
  const far=tint(2);
  each(300,.3,500,(i,X)=>{const x=sx(X,.3),hill=clamp((3200-X)/2600,0,1),h=lerp(16,64+rnd(i)*74,hill)*k,w=lerp(130,235,hill)*k;
    if(hill>.05)poly(far,[x-w,hz],[x-w*.35,hz-h*.78],[x,hz-h],[x+w*.3,hz-h*.7],[x+w,hz]);
    else for(let j=0;j<6;j++)disc(x+(j*22-55)*k,hz,(12+rnd(i*7+j)*12)*k,far)});
  for(const id in cities)at(cities[id].x+ (118/.55),.55,hz+3*k,landmark[id]);
  box(0,hz,W,H-hz,field);
  // the Ganga beside the ghats of Varanasi, between the steps and the track
  const g1=sx(GHAT-1150,.8),g2=sx(GHAT+1500,.8);
  if(g1<W){poly('#4E93A8',[g1,hz],[g2,hz],[g2,hz+48*k],[g1-90*k,hz+48*k]);for(let i=0;i<34;i++)box(sx(GHAT-1080+rnd(i+5)*2400,.8),hz+(4+rnd(i+31)*40)*k,(18+rnd(i)*34)*k,1.8*k,'#A8D3DC');}
  // the river under a bridge, if one is near
  const RIVER=RIVERS.reduce((a,b)=>Math.abs(b[0]-cam)<Math.abs(a[0]-cam)?b:a)[0];
  const r1=sx(RIVER-HALF,1),r2=sx(RIVER+HALF,1);
  if(r2>0&&r1<W){poly('#4E93A8',[r1+70*k,hz],[r2-70*k,hz],[r2,H],[r1,H]);
    for(let i=0;i<16;i++){const x=sx(RIVER-430+rnd(i)*860,1);box(x,hz+(10+rnd(i+40)*90)*k,(26+rnd(i+9)*34)*k,2*k,'#A8D3DC')}}
  // what grows beside the line
  each(62,.8,100,(i,X)=>{const x=sx(X,.8),y=hz+(10+rnd(i)*14)*k,near=stops.some(s=>Math.abs(X-s.x)<560)||X>GHAT-1300;
    if(near||RIVERS.some(r=>Math.abs(X-r[0])<760))return;
    if(X<3000){if(rnd(i+3)>.62)tree(x,y,(15+rnd(i)*11)*k,'#7C8A4C');else if(rnd(i)>.4)disc(x,y,7*k,'#93935A')}
    else if(X<RIVERS[0][0]){if(i%2)tree(x,y,(24+rnd(i)*12)*k,rnd(i)>.5?'#4F7A3C':'#6B8F47')} // neem trees near Delhi
    else if(X<RIVERS[1][0]){ // sugarcane
      for(let j=0;j<7;j++){const a=x+j*9*k,h=(34+rnd(i*7+j)*16)*k;c.strokeStyle=j%2?'#3F7A33':'#5C9440';c.lineWidth=4*k;c.beginPath();c.moveTo(a,y);c.lineTo(a+2*k,y-h);c.stroke();c.lineWidth=2.4*k;c.beginPath();c.moveTo(a-7*k,y-h+3*k);c.quadraticCurveTo(a,y-h-9*k,a+10*k,y-h+5*k);c.stroke()}}
    else if(X>15600)for(let j=0;j<9;j++){const a=x+j*7*k,h=(18+rnd(i*5+j)*12)*k;box(a,y-h,1.6*k,h,'#6E8F3A');disc(a,y-h,3.6*k,'#F2C400')} // mustard
    else if(i%2){tree(x,y,(28+rnd(i)*9)*k,rnd(i)>.5?'#2F6B3A':'#3B7A42');for(let j=0;j<4;j++)disc(x+(rnd(i+j)*36-18)*k,y-(26+rnd(i*3+j)*20)*k,2.8*k,'#F2B705')}}); // mangoes
  // track bed
  const onRiver=X=>RIVERS.some(r=>Math.abs(X-r[0])<HALF);
  box(0,rail,W,12*k,'#8D8678');
  if(r2>0&&r1<W){box(r1,rail,r2-r1,14*k,'#5B6468');for(let i=-2;i<=2;i++)box(sx(RIVER+i*224,1)-12*k,rail+14*k,24*k,H,'#9A8F80')}
  each(26,1,30,(i,X)=>box(sx(X,1)-7*k,rail+2*k,14*k,5*k,'#4B4640'));
  box(0,rail-109*k,W,1.4*k,'#33383A');
  for(const id in cities)at(cities[id].x,1,rail,()=>station(cities[id]));
  box(0,rail-1*k,W,3.2*k,'#3A3A3A');
  // signal where the train waits
  at(START+118,1,rail,()=>{box(-3,-172,6,172,'#3A4145');box(-13,-226,26,58,'#161616');disc(0,-211,8.5,go?'#4A1518':'#E02B2B');disc(0,-184,8.5,go?'#37C26B':'#123D24')});
  // masts and overhead wire
  each(340,1,40,(i,X)=>{if(onRiver(X)||stops.some(s=>Math.abs(X-s.x)<300)||Math.abs(X-START-118)<60)return;const x=sx(X,1);box(x-2.5*k,rail-128*k,5*k,128*k,'#6D777B');box(x-2*k,rail-122*k,34*k,3*k,'#6D777B')});
  c.save();c.translate(W/2+clamp(vel*.05,-60,60),rail);c.scale(k,k);train();c.restore();
  // in Varanasi the Ganga also flows in front of you, with boats
  const g0=sx(GHAT-900,1);
  if(g0<W){poly('#4E93A8',[g0+30*k,rail+13*k],[W,rail+13*k],[W,H],[g0-60*k,H]);
    for(let i=0;i<40;i++){const x=sx(GHAT-820+rnd(i+5)*2400,1);if(x>g0+30*k)box(x,rail+(17+rnd(i+31)*24)*k,(14+rnd(i)*30)*k,1.8*k,'#A8D3DC')}
    for(const[X,y,f]of[[-640,27,'#1F4E9E'],[-300,31,'#C4161C'],[-60,26,'#0B5D3B'],[170,32,'#1F4E9E'],[430,27,'#E8822B'],[720,31,'#C4161C']])boat(sx(GHAT+X,1)+(calm.matches?0:Math.sin(t/9000+X)*26*k),rail+y*k,f,t)}
  const girders=col=>{if(r2<=0||r1>=W)return;c.strokeStyle=col;c.lineWidth=6*k;const s=112,y=rail-122*k;c.beginPath();
    c.moveTo(r1+s*k,y);c.lineTo(r2-s*k,y);c.moveTo(r1,rail);c.lineTo(r1+s*k,y);c.moveTo(r2,rail);c.lineTo(r2-s*k,y);
    for(let i=1;i<9;i++){const x=r1+i*s*k;c.moveTo(x,y);c.lineTo(x,rail);if(i<8){c.moveTo(x,i%2?rail:y);c.lineTo(x+s*k,i%2?y:rail)}}c.stroke()};
  girders('#7A3328'); // the bridge passes in front of the train
  // grass rushing past closest to you
  each(170,1.5,60,(i,X)=>{if(rnd(i)<.35||Math.abs(sx(X,1.5)-W/2)<0)return;const x=sx(X,1.5),wx=cam+(x-W/2)/k;if(onRiver(wx)||wx>GHAT-960)return;for(let j=-2;j<3;j++){c.strokeStyle='#3F6B2E';c.lineWidth=3*k;c.beginPath();c.moveTo(x+j*5*k,rail+52*k);c.lineTo(x+j*9*k,rail+(30+rnd(i+j)*8)*k);c.stroke()}});
  if(night)afterDark(hz,t,girders)}
function afterDark(hz,t,girders){
  c.save();c.globalCompositeOperation='multiply';c.fillStyle=`rgb(${[84,100,158].map(v=>Math.round(lerp(255,v,night)))})`;c.fillRect(0,0,W,H);c.restore();
  if(night<.3)return;
  if(night>.7){for(let i=0;i<70;i++){const y=rnd(i+3)*(hz-262*k);const sx0=rnd(i)*W;if(y>0&&(y>sayEnd+6||sx0>Math.max(560,W*.55)))disc(sx0,y,(rnd(i+9)>.8?1.7:1),'#E8ECFF')} // stars
    const mx=W*.88,my=Math.min(sayEnd+34*k,hz-290*k);disc(mx,Math.max(my,96),20*k,'#F6EFCF')}
  for(const id in cities){at(cities[id].x,1,rail,()=>{board(cities[id]);for(const s of[-1,1])for(let i=0;i<3;i++)disc(s*(385+i*85),-99,4,'#FFE9A8')});
    if(id==='meerut')at(cities[id].x+118/.55,.55,hz+3*k,()=>clockFace('#FFE9A8'))}
  at(cities.varanasi.x+118/.55,.55,hz+3*k,()=>{for(let i=0;i<150;i++){const x=-340+rnd(i+300)*730,row=Math.floor(rnd(i+500)*5),y=-52+row*8;
    if(row<2&&x<-103)continue;disc(x,y,1.9,rnd(i)>.5?'#FFD76A':'#FFB347')}}); // lamps on the steps, except behind the board
  if(sx(GHAT-900,1)<W)for(let i=0;i<46;i++){const x=sx(GHAT-820+rnd(i+700)*1700,1)+(calm.matches?0:Math.sin(t/2600+i)*4*k),y=rail+(18+rnd(i+800)*22)*k;disc(x,y,1.8*k,'#FFD76A');box(x-.7*k,y+2*k,1.4*k,5*k,'#FFD76A55')} // and on the water
  at(START+118,1,rail,()=>disc(0,go?-184:-211,8.5,go?'#37C26B':'#FF3B3B'));
  c.save();c.translate(W/2+clamp(vel*.05,-60,60),rail);c.scale(k,k);lights(0);c.restore();girders('#2A1720')}
function size(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;
  cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);
  const low=H-$('line').offsetHeight;k=clamp(Math.min(W/455,(low-190)/330),.66,1.6);rail=low-40*k;sayEnd=document.querySelector('.say').offsetTop+document.querySelector('.say').offsetHeight;draw(performance.now())}
const watch=new ResizeObserver(size);watch.observe($('rail'));
document.fonts?.ready.then(()=>draw(0));

/* ---------- 3. THE RIDE ---------- */
let here=null, ride=null;
function dot(){let i=0;while(i<stops.length-2&&cam>stops[i+1].x)i++;const f=(i+(cam-stops[i].x)/(stops[i+1].x-stops[i].x));$('dot').style.left=10+f*20+'%'}
const VIEWS=[[700,2700,'Passing the Aravalli hills'],[7300,7700,'Passing sugarcane fields'],[9200,10500,'Passing sugarcane fields'],[12000,13700,'Passing the mango orchards of Malihabad'],[15800,18000,'Passing mustard fields']];
function passing(X){
  const river=RIVERS.find(r=>Math.abs(X-r[0])<HALF+60),stop=Object.keys(cities).find(id=>Math.abs(X-cities[id].x)<520);
  return river?river[1]:stop&&stop!==ride.to&&stop!==here?'Running through '+cities[stop].name:VIEWS.find(v=>X>v[0]&&X<v[1])?.[2]}
export function leave(id){
  if(ride)return;
  if(id===here){$('city').scrollIntoView({behavior:calm.matches?'auto':'smooth'});return}
  go=true;const a=cam,b=cities[id].x;
  $('say1').textContent='Next stop, '+cities[id].name;$('say2').textContent='The signal is green.';
  document.querySelectorAll('[data-city]').forEach(e=>{e.removeAttribute('aria-current');e.toggleAttribute('data-to',e.dataset.city===id)});
  $('line').dataset.moving='';$('rail').scrollIntoView({behavior:calm.matches?'auto':'smooth'});
  ride={to:id,a,b,t0:null,ms:Math.min(11000,4200+Math.abs(b-a)*.42)};
  if(calm.matches)return arrive();
  $('skip').hidden=false}
function arrive(){
  const id=ride.to;cam=ride.b;vel=0;ride=null;here=id;dot();draw(performance.now());
  $('skip').hidden=true;delete $('line').dataset.moving;
  document.querySelector(`[data-city=${id}]`).setAttribute('aria-current','true');
  $('say1').textContent='You’ve reached '+cities[id].name;$('say2').textContent='Fares, shops and places are just below.';
  whenArrived(id);try{history.replaceState(null,'','#'+id)}catch{}
  if(scrollY<60)scrollTo({top:$('rail').offsetHeight*.42,behavior:calm.matches?'auto':'smooth'})}
function frame(t){
  if(ride){ride.t0??=t;const u=clamp((t-ride.t0-500)/ride.ms,0,1),e=u<.5?4*u**3:1-((-2*u+2)**3)/2,was=cam;
    cam=lerp(ride.a,ride.b,e);vel=lerp(vel,(cam-was)*60,.2);dot();
    const p=passing(cam);if(p&&$('say2').textContent!==p)$('say2').textContent=p;
    if(u===1)arrive()}
  if(scrollY<H&&!(calm.matches&&!ride))draw(t);
  requestAnimationFrame(frame)}


export function start(arrived){
  const sky=()=>{night=darkness();$('rail').classList.toggle('night',night>.6)};sky();setInterval(sky,6e4);
  whenArrived=arrived;
  document.querySelectorAll('[data-city]').forEach(b=>b.addEventListener('click',()=>leave(b.dataset.city)));
  $('skip').onclick=()=>ride&&arrive();
  dot();requestAnimationFrame(frame);
  const first=location.hash.slice(1);
  if(Object.hasOwn(cities,first)){ride={to:first,a:cam,b:cities[first].x};go=true;arrive()}
}
