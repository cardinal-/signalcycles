import { enhanceSelect } from './select.js';
import { gearInches, speed as speedFor, totalRange, derailleurCapacity, WHEEL_SIZES, wheelCircumference } from './gearing.js';

const $=id=>document.getElementById(id);
const T={rings:{v:[40],min:20,max:60,most:3},cogs:{v:[11,13,15,17,19,21,24,28,32,36,40,46],min:9,max:52,most:14}};
T.ringsB={v:[...T.rings.v],min:20,max:60,most:3};T.cogsB={v:[...T.cogs.v],min:9,max:52,most:14};
const col=['var(--a)','var(--b)','var(--c)'],lab=['#9fb0ff','#f09aae','#d4cd6a'];
let circ=2234,cad=90,unit='mph',cmp=false,seeded=false;
const inches=(r,c)=>gearInches(circ,r,c);
const speed=(r,c)=>speedFor(circ,r,c,cad,unit);

function chart(){
 const rs=[...T.rings.v].sort((a,b)=>b-a),cs=[...T.cogs.v].sort((a,b)=>b-a);
 const rb=cmp?[...T.ringsB.v].sort((a,b)=>b-a):[],cb=cmp?[...T.cogsB.v].sort((a,b)=>b-a):[];
 $('note').textContent='Column height shows gear inches. +n is the gain over the previous gear.'+(cmp?' Setup B is drawn as outlines.':'');
 const both=f=>cmp?`A ${f(rs,cs)}, B ${f(rb,cb)}`:f(rs,cs);
 $('range').textContent='Total range: '+both((R,C)=>totalRange(circ,R,C)+'%');
 $('capacity').textContent='Derailleur capacity needed: '+both((R,C)=>derailleurCapacity(R,C)+'t');
 $('setup').textContent=`Setup A: rings ${rs.join(', ')}; cogs ${[...cs].reverse().join(', ')}. `+(cmp?`Setup B: rings ${rb.join(', ')}; cogs ${[...cb].reverse().join(', ')}. `:'')+`Tire ${circ} mm, cadence ${cad} rpm.`;
 columns(rs,cs,rb,cb);
 $('pop').hidden=true;
}

function columns(rs,cs,rb,cb){
 const W=Math.max(280,$('chart').parentNode.clientWidth),n=Math.max(cs.length,cb.length),rows=Math.max(rs.length,rb.length);
 const max=Math.max(...rs.flatMap(r=>cs.map(c=>inches(r,c))),...rb.flatMap(r=>cb.map(c=>inches(r,c))));
 // Every row shares one gear inch scale that starts at zero and ends on a labeled line.
 const step=max<=60?10:max<=140?20:40,top=Math.ceil(max/step)*step,tall=g=>160*g/top;
 const left=40,slot=(W-left-8)/n,w=slot-4;
 const txt=(x,y,s,extra='',anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" style="font-size:11px;${extra}">${s}</text>`;
 const shape=(r,c,body)=>`<g class="m" tabindex="0" data-r="${r}" data-c="${c}" aria-label="${r} by ${c}, ${inches(r,c).toFixed(1)} gear inches">${body}</g>`;
 let s='';
 for(let i=0;i<rows;i++){
  const base=i*240+212;
  s+=txt(10,i*240+18,'Gear inches','','start');
  for(let g=0;g<=top;g+=step)s+=`<path d="M${left} ${base-tall(g)}H${W-8}" stroke="var(--${g?'line':'mute'})"/>`+txt(left-8,base-tall(g)+4,g,'','end');
 }
 rs.forEach((r,i)=>{
  const base=i*240+212;s+=txt(110,i*240+18,r+'t ring',`fill:${lab[i]}`,'start');
  cs.forEach((c,j)=>{
   const h=tall(inches(r,c)),x=left+2+slot*j;
   s+=shape(r,c,`<rect x="${x}" y="${base-h}" width="${w}" height="${h}" fill="${col[i]}"/>`)+txt(x+w/2,base+16,c);
   if(j&&slot>=36)s+=txt(x+w/2,base-h-6,'+'+(inches(r,c)-inches(r,cs[j-1])).toFixed(1));
  });
 });
 rb.forEach((r,i)=>{
  const base=i*240+212;s+=txt(180,i*240+18,'B '+r+'t ring','fill:#3cc4ad','start');
  cb.forEach((c,j)=>{
   const h=tall(inches(r,c)),x=left+2+slot*j;
   s+=shape(r,c,`<rect x="${x+1}" y="${base-h}" width="${w-2}" height="${h}" stroke-dasharray="6 4" fill="transparent" stroke="var(--cmp)" stroke-width="2"/>`)+txt(x+w/2,base+28,c,'fill:var(--mute)');
  });
 });
 const el=$('chart');el.setAttribute('width',W);el.setAttribute('height',rows*240);el.innerHTML=s;
}

function show(m){
 const r=+m.dataset.r,c=+m.dataset.c,p=$('pop'),b=m.getBoundingClientRect();
 p.innerHTML=`<b>${inches(r,c).toFixed(1)} gear inches</b>${speed(r,c).toFixed(1)} ${unit} at ${cad} rpm`;
 p.hidden=false;
 p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,b.x+b.width/2-p.offsetWidth/2))+'px';
 p.style.top=(b.y-p.offsetHeight-8<8?b.bottom+8:b.y-p.offsetHeight-8)+'px';
}
for(const ev of ['pointerover','focusin','click'])$('chart').addEventListener(ev,e=>{const m=e.target.closest('.m');if(m)show(m)});
for(const ev of ['pointerout','focusout'])$('chart').addEventListener(ev,()=>$('pop').hidden=true);
addEventListener('scroll',()=>$('pop').hidden=true,true);

function track(key){
 const t=T[key],el=$(key),span=t.max-t.min,pct=n=>(n-t.min)/span*100+'%';
 el.style.setProperty('--n',span);
 el.innerHTML='';
 const make=(n,label)=>{const b=document.createElement('button');b.className='g';b.textContent=label;el.append(b);return b};
 t.v.forEach((n,i)=>{const b=make(n,n);b.style.left=pct(n);
  b.setAttribute('aria-label',n+' teeth');
  b.onpointerdown=e=>drag(e,key,i,b);
  b.onkeydown=e=>{
   const d={ArrowLeft:-1,ArrowRight:1}[e.key];
   if(d){e.preventDefault();let v=n+d;while(t.v.includes(v))v+=d;if(v<t.min||v>t.max)return;t.v[i]=v;draw();[...el.children].find(k=>k.textContent==v).focus()}
   if((e.key==='Delete'||e.key==='Backspace')&&t.v.length>1){e.preventDefault();t.v.splice(i,1);draw()}
  };
 });
 {const b=make(0,'+');b.className='g new';b.disabled=t.v.length>=t.most;b.setAttribute('aria-label','Add a gear');b.dataset.tip='Drag a cog over to the chart and position it to select a size. Drag it off the chart to remove it.';
  b.onpointerdown=e=>drag(e,key,-1,b);
  b.onclick=e=>{if(e.detail)return;let v=t.max;while(t.v.includes(v))v--;t.v.push(v);draw()};
 }
}

function drag(e,key,i,b){
 e.preventDefault();
 const t=T[key],el=$(key);let val=i<0?null:t.v[i],out=i<0;
 b.classList.remove('new');
 const move=ev=>{
  const r=el.getBoundingClientRect();
  const n=Math.round(t.min+(ev.clientX-r.left)/r.width*(t.max-t.min));
  const v=Math.max(t.min,Math.min(t.max,n));
  const onPlus=i>=0&&t.v.length>1&&ev.clientX<r.left-28;
  out=onPlus||ev.clientY<r.top-30||ev.clientY>r.bottom+30||(i<0&&ev.clientX<r.left-10);
  if(!t.v.some((o,j)=>o===v&&j!==i)){val=v;b.textContent=v;b.style.left=(v-t.min)/(t.max-t.min)*100+'%'}
  if(i>=0)b.style.left=onPlus?'-52px':(val-t.min)/(t.max-t.min)*100+'%';
  b.classList.toggle('out',out);
 };
 const end=ev=>{
  removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);
  if(ev.type==='pointerup'){
   if(i<0){if(!out&&val!==null)t.v.push(val)}
   else if(out&&t.v.length>1)t.v.splice(i,1);
   else t.v[i]=val;
  }
  draw();
 };
 addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end);
}

function draw(){for(const k in T){T[k].v.sort((a,b)=>a-b);track(k)}chart()}
for(const w of WHEEL_SIZES)$('wheel').add(new Option(`${w.label} · ${w.bsd} mm`,w.bsd,false,w.id==='700c'));
function tireChanged(){
 const w=+$('width').value;
 $('widthv').value=`${w} mm (${(w/25.4).toFixed(2)}")`;
 circ=wheelCircumference(+$('wheel').value,w);$('circ').value=circ;chart();
}
$('wheel').onchange=tireChanged;
$('width').oninput=tireChanged;
$('circ').oninput=e=>{const v=+e.target.value;if(v>=800&&v<=3200){circ=v;chart()}};
tireChanged();
enhanceSelect($('wheel'),'wheel-l');
enhanceSelect($('unit'),'unit-l');
$('cad').oninput=e=>{cad=+e.target.value;$('cadv').value=cad;chart()};
$('unit').onchange=e=>{unit=e.target.value;chart()};
addEventListener('resize',chart);
if(document.fonts)document.fonts.ready.then(chart);
new MutationObserver(()=>{const e=$('chart');e.setAttribute('viewBox',`0 0 ${e.getAttribute('width')} ${e.getAttribute('height')}`)}).observe($('chart'),{attributes:true,attributeFilter:['width','height']});
$('cmp').onclick=()=>{cmp=!cmp;if(cmp&&!seeded){seeded=true;T.ringsB.v=[...T.rings.v];T.cogsB.v=[...T.cogs.v]}$('b').hidden=!cmp;document.body.classList.toggle('cmp',cmp);$('cmp').setAttribute('aria-pressed',cmp);draw()};
const tip=$('tip');
for(const ev of ['pointerover','focusin']){addEventListener(ev,e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t)return;tip.textContent=t.dataset.tip;tip.hidden=false;const b=t.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,b.x))+'px';tip.style.top=(b.y-tip.offsetHeight-8<8?b.bottom+8:b.y-tip.offsetHeight-8)+'px'})}
for(const ev of ['pointerout','focusout','pointerdown'])addEventListener(ev,()=>tip.hidden=true);
draw();
for(const r of document.querySelectorAll('input[type=range]')){
 const fill=()=>r.style.setProperty('--p',(r.value-r.min)/(r.max-r.min)*100+'%');
 r.addEventListener('input',fill);fill();
}
