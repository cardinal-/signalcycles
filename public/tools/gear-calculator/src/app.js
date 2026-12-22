import { enhanceSelect } from './select.js';
import { gearInches, speed as speedFor, totalRange, derailleurCapacity, stepPercent, WHEEL_SIZES, wheelCircumference } from './gearing.js';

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
 const W=Math.max(760,$('chart').parentNode.clientWidth),rowY=i=>116+i*96,base=rowY(Math.max(rs.length,rb.length)-1)+(cmp?66:56),H=base+62;
 const view=['line','flat'].includes(location.hash.slice(1))?location.hash.slice(1):'columns';
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 const seg=document.querySelector('.seg'),cur=seg.querySelector('[aria-current]'),ind=seg.firstElementChild;
 ind.style.width=cur.offsetWidth+'px';ind.style.transform=`translateX(${cur.offsetLeft}px)`;
 requestAnimationFrame(()=>requestAnimationFrame(()=>seg.classList.add('anim')));
 $('note').textContent={flat:'Position shows gear inches.',columns:'Column height shows gear inches. +n is the gain over the previous gear.',line:'Gear inches for each cog, one line per chainring.'}[view];
 const pct=(R,C)=>totalRange(circ,R,C)+'%';
 $('range').textContent='Total range: '+(cmp?`A ${pct(rs,cs)}, B ${pct(rb,cb)}`:pct(rs,cs));
 $('setup').textContent=`Setup A: rings ${rs.join(', ')}; cogs ${[...cs].reverse().join(', ')}. `+(cmp?`Setup B: rings ${rb.join(', ')}; cogs ${[...cb].reverse().join(', ')}. `:'')+`Tire ${circ} mm, cadence ${cad} rpm.`;
 if(cmp)$('note').textContent+=view==='flat'?' Setup B is drawn in teal.':' Setup B is drawn as outlines or dashed lines.';
 if(view!=='flat')return graph(view,rs,cs,rb,cb);
 const all=[...rs.flatMap(r=>cs.map(c=>inches(r,c))),...rb.flatMap(r=>cb.map(c=>inches(r,c)))];
 const lo=Math.min(18,...all.map(g=>g*.9)),hi=Math.max(115,...all.map(g=>g*1.08));
 const x=g=>110+(W-140)*Math.log(g/lo)/Math.log(hi/lo);
 const text=(a,b,s,extra='')=>`<text x="${a}" y="${b}" text-anchor="middle" ${extra}>${s}</text>`;
 const tick=(a,y,h)=>`<path d="M${a} ${y}v${h}" stroke="var(--mute)"/>`;
 // Dashed line from the gear inch scale to the speed scale. B starts half a dash cycle later, so matching A and B gears both show.
 const guide=(a,stroke,offset=0)=>`<path d="M${a} 22V${base}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="4 4" stroke-dashoffset="${offset}"/>`;
 const cog=(a,y,c,stroke)=>`<rect x="${a-13}" y="${y-20}" width="26" height="40" fill="transparent"/><circle cx="${a}" cy="${y}" r="12" fill="var(--panel)" stroke="${stroke}" stroke-width="2"/>`+text(a,y+4,c);
 // Guides go first so every label sits on top of them.
 let s=rs.map((r,i)=>cs.map(c=>guide(x(inches(r,c)),col[i])).join('')).join('')+rb.map(r=>cb.map(c=>guide(x(inches(r,c)),'var(--cmp)',4)).join('')).join('');
 s+=text(52,16,'Gear inches');
 for(let g=Math.ceil(lo/2)*2;g<=hi;g+=2){const major=g%10===0;s+=tick(x(g),22,major?12:6);if(major)s+=text(x(g),48,g)}
 rs.forEach((r,i)=>{const y=rowY(i);
  s+=`<path d="M10 ${y}H${W-10}" stroke="${col[i]}"/>`+text(46,y-24,r+'t ring',`style="fill:${lab[i]}"`);
  cs.forEach((c,j)=>{const g=inches(r,c),a=x(g);
   s+=`<g class="m" tabindex="0" data-r="${r}" data-c="${c}" aria-label="${r} by ${c}, ${g.toFixed(1)} gear inches">${cog(a,y-26,c,col[i])}</g>`;
   if(j&&!cmp)s+=text((a+x(inches(r,cs[j-1])))/2,y+24,stepPercent(cs[j-1],c)+'%','style="fill:var(--mute)"')});
 });
 rb.forEach((r,i)=>{const y=rowY(i);s+=text(46,y+28,'B '+r+'t ring','style="fill:#3cc4ad"');cb.forEach(c=>{const a=x(inches(r,c));s+=`<g class="m" tabindex="0" data-r="${r}" data-c="${c}" aria-label="B ${r} by ${c}">${cog(a,y+24,c,'var(--cmp)')}</g>`})});
 const k=inches(1,1),sp=speed(1,1);
 const step=unit==='mph'?1:2;
 for(let v=step;v/sp*k<=hi;v+=step){const g=v/sp*k;if(g<lo)continue;const major=v%(step*5)===0;s+=tick(x(g),base-(major?12:6),major?12:6);if(major)s+=text(x(g),base+15,v)}
 s+=text(30,base+15,unit);
 const cap=derailleurCapacity(rs,cs);
 s+=text(W/2,H-20,`Derailleur capacity needed ${cap}t`);
 const el=$('chart');el.setAttribute('width',W);el.setAttribute('height',H);el.innerHTML=`<g class="flat">${s}</g>`;
 $('pop').hidden=true;
}

function graph(view,rs,cs,rb=[],cb=[]){
 const W=Math.max(280,$('chart').parentNode.clientWidth),n=Math.max(cs.length,cb.length),max=Math.max(...[...rs.flatMap(r=>cs.map(c=>inches(r,c))),...rb.flatMap(r=>cb.map(c=>inches(r,c)))]);
 const txt=(x,y,s,extra='')=>`<text x="${x}" y="${y}" text-anchor="middle" style="font-size:11px;${extra}">${s}</text>`;
 const shape=(r,c,body)=>`<g class="m" tabindex="0" data-r="${r}" data-c="${c}" aria-label="${r} by ${c}, ${inches(r,c).toFixed(1)} gear inches">${body}</g>`;
 let s='',H;
 if(view==='columns'){
  const slot=(W-12)/n,w=slot-4;H=Math.max(rs.length,rb.length)*240;
  rs.forEach((r,i)=>{
   const base=i*240+212;s+=txt(44,i*240+18,r+'t ring',`fill:${lab[i]}`);
   cs.forEach((c,j)=>{
    const h=160*inches(r,c)/max,x=8+slot*j;
    s+=shape(r,c,`<rect x="${x}" y="${base-h}" width="${w}" height="${h}" fill="${col[i]}"/>`)+txt(x+w/2,base+16,c);
    if(j&&slot>=36)s+=txt(x+w/2,base-h-6,'+'+(inches(r,c)-inches(r,cs[j-1])).toFixed(1));
   });
  });
  rb.forEach((r,i)=>{const base=i*240+212;s+=txt(44,i*240+34,'B '+r+'t ring','fill:#3cc4ad');cb.forEach((c,j)=>{const h=160*inches(r,c)/max,x=8+slot*j,hA=i<rs.length&&j<cs.length?160*inches(rs[i],cs[j])/max:0,o=Math.min(h,hA),rc=`x="${x+1}" y="${base-h}" width="${w-2}" height="${h}" stroke-dasharray="6 4"`;s+=shape(r,c,`<rect ${rc} fill="transparent" stroke="var(--cmp)" stroke-width="2"/>`)+txt(x+w/2,base+28,c,'fill:var(--mute)')})});
 }else{
  H=380;const base=350,lo=Math.min(...cs,...cb)-1,hi=Math.max(...cs,...cb)+1,xt=t=>48+(hi-t)/(hi-lo)*(W-64),y=g=>base-g/max*290;
  for(let g=0;g<=max;g+=20)s+=`<path d="M36 ${y(g)}H${W-8}" stroke="var(--line)"/>`+txt(18,y(g)+4,g);
  {const st=[2,4,6,10].find(k=>(W-64)/(hi-lo)*k>=26)||10;for(let t=lo;t<=hi;t++){s+=`<path d="M${xt(t)} ${base}v5" stroke="var(--mute)"/>`;if(t%st===0)s+=txt(xt(t),base+20,t)}}
  rs.forEach((r,i)=>{
   const d=cs.map((c,j)=>`${xt(c)} ${y(inches(r,c))}`).join('L');
   s+=`<linearGradient id="f${i}" x1="0" y1="0" x2="0" y2="1"><stop style="stop-color:${col[i]}" stop-opacity=".55"/><stop offset="1" style="stop-color:${col[i]}" stop-opacity="0"/></linearGradient><path d="M${xt(cs[0])} ${base}L${d}L${xt(cs[cs.length-1])} ${base}Z" fill="url(#f${i})"/><path d="M${d}" fill="none" stroke="${col[i]}" stroke-width="2"/>`+txt(80+i*90,18,r+'t ring',`fill:${lab[i]}`);
  });
  rb.forEach((r,i)=>{s+=txt(80+i*90,34,'B '+r+'t ring','fill:#3cc4ad')+`<path d="M${cb.map((c,j)=>`${xt(c)} ${y(inches(r,c))}`).join('L')}" fill="none" stroke="var(--cmp)" stroke-width="2" stroke-dasharray="5 4"/>`;cb.forEach((c,j)=>{const at=`cx="${xt(c)}" cy="${y(inches(r,c))}"`;s+=shape(r,c,`<circle ${at} r="11" fill="transparent"/><circle ${at} r="4" fill="var(--bg)" stroke="var(--cmp)" stroke-width="2"/>`)})});
  rs.forEach((r,i)=>cs.forEach((c,j)=>{const at=`cx="${xt(c)}" cy="${y(inches(r,c))}"`;s+=shape(r,c,`<circle ${at} r="11" fill="transparent"/><circle ${at} r="4" fill="${col[i]}"/>`)}));
 }
 const el=$('chart');el.setAttribute('width',W);el.setAttribute('height',H);el.innerHTML=s;
 $('pop').hidden=true;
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
addEventListener('hashchange',()=>{chart();$('chart').animate({opacity:[0,1]},200)});
if(document.fonts)document.fonts.ready.then(chart);
new MutationObserver(()=>{const e=$('chart');e.setAttribute('viewBox',`0 0 ${e.getAttribute('width')} ${e.getAttribute('height')}`)}).observe($('chart'),{attributes:true,attributeFilter:['width','height']});
$('cmp').onclick=()=>{cmp=!cmp;if(cmp&&!seeded){seeded=true;T.ringsB.v=[...T.rings.v];T.cogsB.v=[...T.cogs.v]}$('b').hidden=!cmp;document.body.classList.toggle('cmp',cmp);$('cmp').setAttribute('aria-pressed',cmp);draw()};
const tip=$('tip');
for(const ev of ['pointerover','focusin']){addEventListener(ev,e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t)return;tip.textContent=t.dataset.tip;tip.hidden=false;const b=t.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,b.x))+'px';tip.style.top=(b.y-tip.offsetHeight-8<8?b.bottom+8:b.y-tip.offsetHeight-8)+'px'})}
for(const ev of ['pointerout','focusout','pointerdown'])addEventListener(ev,()=>tip.hidden=true);
draw();
