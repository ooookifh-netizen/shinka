// ===== EVOLVE ARENA : UI =====
const $=s=>document.querySelector(s);
const STEPS=['evo','evo','battle','evo','battle','evo','evo','boss'];
const STAT_LABEL=[['hp','HP',260],['atk','攻撃',30],['def','防御',40],['spd','速度',20],['reg','回復',24]];
let S={screen:'title',run:null,sel:-1,speed:3};
try{S.speed=+localStorage.getItem('ea_speed')||3;}catch(e){}

// ---------- storage ----------
function loadDex(){try{return JSON.parse(localStorage.getItem('ea_dex')||'{}');}catch(e){return {};}}
function saveDex(d){try{localStorage.setItem('ea_dex',JSON.stringify(d));}catch(e){}}

// ---------- svg creature ----------
let svgN=0;
function hex2rgb(h){h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16));}
function mix(a,b,t){const A=hex2rgb(a),B=hex2rgb(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
const GEO={slime:{top:62,cy:122,eyes:[[83,110],[117,110]]},beast:{top:42,cy:128,eyes:[[88,74],[112,74]]},shell:{top:58,cy:104,eyes:[[87,124],[113,124]]},puff:{top:50,cy:118,eyes:[[84,112],[116,112]]},draco:{top:46,cy:124,eyes:[[86,98],[114,98]]}};
function bodyPath(b,fill,stroke){
  if(b==='slime')return `<path d="M30 150 Q22 108 52 84 Q74 58 100 60 Q126 58 148 84 Q178 108 170 150 Q100 166 30 150Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  if(b==='beast')return `<g fill="${fill}" stroke="${stroke}" stroke-width="2"><rect x="58" y="140" width="14" height="30" rx="6"/><rect x="128" y="140" width="14" height="30" rx="6"/><ellipse cx="100" cy="130" rx="56" ry="36"/><path d="M74 58 L70 28 L92 48Z M126 58 L130 28 L108 48Z"/><circle cx="100" cy="74" r="32"/></g>`;
  if(b==='puff'){let d='';for(let i=0;i<14;i++){const a=i/14*Math.PI*2;d+=`<circle cx="${100+Math.cos(a)*56}" cy="${116+Math.sin(a)*52}" r="18"/>`;}return `<g fill="${fill}" stroke="${stroke}" stroke-width="2">${d}</g><circle cx="100" cy="116" r="58" fill="${fill}"/><path d="M92 62 q8 -18 16 0" fill="none" stroke="${stroke}" stroke-width="2"/>`;}
  if(b==='draco')return `<g fill="${fill}" stroke="${stroke}" stroke-width="2"><path d="M140 150 q40 0 42 -30 q-12 14 -34 12z"/><path d="M60 92 L46 70 L70 82Z M140 92 L154 70 L130 82Z" fill="${mix(fill,'#ffffff',.3)}"/><ellipse cx="100" cy="138" rx="50" ry="36"/><rect x="66" y="152" width="16" height="22" rx="8"/><rect x="118" y="152" width="16" height="22" rx="8"/><ellipse cx="100" cy="100" rx="44" ry="38"/><ellipse cx="100" cy="146" rx="28" ry="20" fill="${mix(fill,'#fff7d6',.6)}"/><path d="M86 64 l-4 -16 l10 10z M114 64 l4 -16 l-10 10z" fill="#fde68a"/></g>`;
  return `<g fill="${fill}" stroke="${stroke}" stroke-width="2"><ellipse cx="100" cy="140" rx="70" ry="16"/><path d="M32 138 Q36 56 100 54 Q164 56 168 138Z"/><path d="M100 54 L100 138 M60 70 Q80 100 70 138 M140 70 Q120 100 130 138" fill="none" stroke="${stroke}" opacity=".5"/><ellipse cx="100" cy="128" rx="30" ry="18" fill="${mix(fill,'#ffffff',.25)}"/></g>`;
}
const PATTERN={thunder:(c,cy)=>`<path d="M70 ${cy-10} l10 8 -6 4 12 10 M118 ${cy-12} l10 8 -6 4 12 10" stroke="${c}" stroke-width="2.5" fill="none" opacity=".55"/>`,
 poison:(c,cy)=>[[72,cy+8,5],[126,cy+2,4],[104,cy+22,3.5],[86,cy-14,3]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${c}" opacity=".5"/>`).join(''),
 regen:(c,cy)=>`<path d="M100 ${cy+26} q-2 -20 -18 -30 M100 ${cy+26} q2 -18 18 -28" stroke="${c}" stroke-width="2" fill="none" opacity=".5"/>`,
 ice:(c,cy)=>`<path d="M70 ${cy} l8 0 M74 ${cy-4} l0 8 M126 ${cy+10} l8 0 M130 ${cy+6} l0 8" stroke="#fff" stroke-width="2" opacity=".6"/>`,
 camo:(c,cy)=>`<path d="M60 ${cy} q20 -10 40 0 t40 0" stroke="${c}" stroke-width="5" fill="none" opacity=".3"/>`,
 light:(c,cy)=>'',armor:(c,cy)=>'',speed:(c,cy)=>`<path d="M58 ${cy+14} l30 -6 M60 ${cy+24} l26 -4" stroke="${c}" stroke-width="3" opacity=".45"/>`,wing:(c,cy)=>'',split:(c,cy)=>''};
function creatureSVG(baseId,evos,opts){
  opts=opts||{};
  const id='c'+(svgN++), c=tagCounts(evos), sp=findSpecial(evos), dom=dominantTag(evos);
  const SK=opts.skin&&typeof SKINS!=='undefined'?SKINS.find(z=>z.id===opts.skin):null;
  const HY=BASES[baseId].hy,shp=HY?HY[0]:baseId;
  const G=GEO[shp], base=BASES[baseId].c, body=SK&&SK.body!=='rainbow'?SK.body:dom?mix(base,TAGS[dom].c,.3):base, stroke=mix(body,'#3b1d4a',.55);
  const T=G.top, cy=G.cy, glow=`filter="url(#${id}g)"`;
  const lv=t=>c[t]||0;
  let back='',front='';
  if(HY){const hc=BASES[HY[1]].c,hs=mix(hc,'#3b1d4a',.5),k=HY[1];
    if(k==='beast')front+=`<path d="M${100-30} ${T+8} L${100-38} ${T-18} L${100-14} ${T+2}Z M${100+30} ${T+8} L${100+38} ${T-18} L${100+14} ${T+2}Z" fill="${hc}" stroke="${hs}" stroke-width="2"/>`;
    if(k==='shell')back+=`<path d="M34 ${cy+22} Q38 ${cy-56} 100 ${cy-58} Q162 ${cy-56} 166 ${cy+22}Z" fill="${hc}" stroke="${hs}" stroke-width="2"/><path d="M100 ${cy-58} V${cy+20} M64 ${cy-44} Q80 ${cy-10} 70 ${cy+20} M136 ${cy-44} Q120 ${cy-10} 130 ${cy+20}" stroke="${hs}" fill="none" opacity=".5"/>`;
    if(k==='puff')back+=`<g fill="${hc}" stroke="${hs}" stroke-width="1.5">${[0,1,2,3,4,5,6,7].map(i=>{const a=Math.PI*(1.05+i/7*0.9);return `<circle cx="${100+Math.cos(a)*64}" cy="${cy+Math.sin(a)*58}" r="14"/>`;}).join('')}</g>`;
    if(k==='slime')front+=`<g fill="${hc}" stroke="${hs}" stroke-width="1.5" opacity=".9"><path d="M54 ${cy+20} q-6 18 2 24 q8 -4 6 -24z"/><path d="M142 ${cy+16} q-4 20 4 24 q8 -6 2 -24z"/></g>`;
    if(k==='draco')back+=`<path d="M146 ${cy+22} q40 0 42 -30 q-12 14 -34 12z" fill="${hc}" stroke="${hs}" stroke-width="2"/>`+`<path d="M58 ${cy-30} L44 ${cy-54} L70 ${cy-38}Z M142 ${cy-30} L156 ${cy-54} L130 ${cy-38}Z" fill="${mix(hc,'#ffffff',.3)}" stroke="${hs}" stroke-width="2"/>`;}
  if(lv('wing')){const w=TAGS.wing.c;const big=lv('wing')>1?1.25:1;const wp=`d="M72 ${cy-10} Q14 ${cy-84} 4 ${cy+2} Q22 ${cy-6} 30 ${cy+8} Q46 ${cy-2} 50 ${cy+14} Q62 ${cy+4} 72 ${cy+14}Z"`;
    back+=`<g opacity=".92" ${glow}><g class="flap">${[big,-big].map(sx=>`<path transform="translate(100 ${cy-20}) scale(${sx} ${big}) translate(-100 ${-(cy-20)})" ${wp} fill="url(#${id}w)" stroke="${mix(w,'#ffffff',.5)}" stroke-width="1.5"/>`).join('')}</g></g>`;}
  if(lv('speed')){back+=`<g stroke="${TAGS.speed.c}" stroke-width="4" stroke-linecap="round" opacity=".85" ${glow}><path d="M8 ${cy-8}h30M2 ${cy+8}h38M12 ${cy+24}h26"/>${lv('speed')>1?`<path d="M4 ${cy-24}h26"/>`:''}</g>`;}
  if(lv('armor')){const ac=lv('armor')>1?'#fca5a5':'#38bdf8';
    front+=`<g><path d="M${100-30} ${T+20} Q${100-30} ${T-8} 100 ${T-10} Q${100+30} ${T-8} ${100+30} ${T+20} Q100 ${T+8} ${100-30} ${T+20}Z" fill="url(#${id}m)" stroke="#1e293b" stroke-width="1.5"/>
    <path d="M${100-26} ${T+16} Q100 ${T+5} ${100+26} ${T+16}" stroke="#f8fafc" stroke-width="1.5" fill="none" opacity=".7"/>
    <path d="M100 ${T-10} C${96} ${T-26} ${104} ${T-34} ${112} ${T-30} C${106} ${T-24} ${104} ${T-16} ${102} ${T-10}Z" fill="${ac}" stroke="#1e293b" stroke-width="1" ${glow}/>
    ${[-1,1].map(sx=>`<g transform="translate(${100+sx*54} ${cy-2})"><ellipse rx="15" ry="11" fill="url(#${id}m)" stroke="#1e293b" stroke-width="1.5"/><path d="M-11 -2 Q0 -9 11 -2" stroke="${ac}" stroke-width="2.5" fill="none" ${glow}/><circle cx="0" cy="4" r="1.8" fill="#f8fafc"/></g>`).join('')}
    ${lv('armor')>1?`<g transform="translate(100 ${cy+22})"><path d="M-10 -8 L10 -8 L8 6 L0 12 L-8 6Z" fill="url(#${id}m)" stroke="#1e293b" stroke-width="1.2"/><circle r="3.5" cy="0" fill="${ac}" ${glow}/></g>`:''}</g>`;}
  if(lv('regen')){front+=`<g stroke="${TAGS.regen.c}" stroke-width="3" fill="none" stroke-linecap="round" ${glow}><path d="M62 ${cy+6} q12 -16 26 -4 t26 -6 t22 6"/>${lv('regen')>1?`<path d="M70 ${cy+20} q14 -12 30 -2 t30 -4"/>`:''}</g><path d="M100 ${T+2} q-14 -18 -2 -26 q10 10 2 26z" fill="${TAGS.regen.c}" ${glow}/>`;}
  if(lv('poison')){const n=lv('poison');back+=`<g class="fog"><circle cx="100" cy="${cy-6}" r="96" fill="url(#${id}fog)" opacity=".9"/>${[[-60,14,46],[60,8,42],[-36,-40,38],[38,-44,36],[0,40,56],[-74,-20,30],[76,-16,28]].slice(0,4+n).map(([dx,dy,r],k)=>`<ellipse class="fogd" style="animation-delay:${k*-.7}s" cx="${100+dx}" cy="${cy+dy}" rx="${r}" ry="${r*.75}" fill="url(#${id}fog)"/>`).join('')}</g>`;
    front+=`<g opacity=".85">${[-34,-10,14,38].map((dx,k)=>`<path class="flick" style="animation-delay:${k*.2}s" d="M${100+dx} ${cy+34} q-8 -14 2 -26 q-2 12 8 16 q4 -8 0 -18 q14 16 -2 28z" fill="#1e1033" stroke="#7c3aed" stroke-width="1"/>`).join('')}</g>`+G.eyes.map(e=>`<circle cx="${e[0]}" cy="${e[1]}" r="${(shp==='beast'?8.5:10.5)+5}" fill="none" stroke="#a855f7" stroke-width="1.5" opacity=".6" ${glow}/>`).join('');}
  if(lv('thunder')){const h=lv('thunder')>1?1.3:1;const horn=`d="M0 0 l-10 -30 l9 7 l-4 -24 l16 32 l-8 -5z"`;front+=`<g fill="${TAGS.thunder.c}" stroke="#e0faff" stroke-width="1" ${glow}><path transform="translate(84 ${T+6}) scale(${h})" ${horn}/><path transform="translate(116 ${T+6}) scale(${-h} ${h})" ${horn}/></g>`;}
  if(lv('light')){const pts=[[70,cy+4],[130,cy+4],[100,cy+18],[82,cy-14],[118,cy-14]].slice(0,2+lv('light')*2);front+=pts.map((p,i)=>`<circle class="pulse" style="animation-delay:${i*.3}s" cx="${p[0]}" cy="${p[1]}" r="5" fill="${TAGS.light.c}" ${glow}/>`).join('')+`<path d="M100 ${T-2} v-18" stroke="${TAGS.light.c}" stroke-width="2"/><circle cx="100" cy="${T-22}" r="6" fill="${TAGS.light.c}" class="pulse" ${glow}/>`;}
  if(lv('ice')){let d='M40 '+(cy+30);for(let x=40;x<=160;x+=10)d+=` L${x+5} ${cy+40} L${x+10} ${cy+30}`;front+=`<path d="${d}" fill="none" stroke="${TAGS.ice.c}" stroke-width="3" opacity=".9"/><path d="M48 ${cy-34} l8 8 m0 -8 l-8 8 M150 ${cy-30} l8 8 m0 -8 l-8 8" stroke="#fff" stroke-width="2" opacity=".7"/>`;}
  if(lv('fire')){front+=`<g ${glow}>${[-18,-6,6,18].map((dx,i)=>`<path class="flick" style="animation-delay:${i*.12}s" d="M${100+dx-7} ${T+8} Q${100+dx-6} ${T-14} ${100+dx} ${T-22-(i%2)*6} Q${100+dx+7} ${T-10} ${100+dx+7} ${T+8}Z" fill="${i%2?'#fbbf24':'#f97316'}"/>`).join('')}</g>`;}
  if(lv('claw')){front+=`<g fill="#f1f5f9" stroke="#64748b" stroke-width="1">${[-1,1].map(sx=>[0,7,14].map(o=>`<path d="M${100+sx*(44+o*0.6)} ${cy+34} q${sx*4} 10 ${sx*1} 16 q${sx*-3} -8 ${sx*-5} -14z"/>`).join('')).join('')}</g>`;}
  if(lv('horn')){const hs=lv('horn')>1?1.25:1;front+=`<path transform="translate(100 ${T+6}) scale(${hs}) translate(-100 ${-(T+6)})" d="M93 ${T+6} C90 ${T-18} 104 ${T-34} 116 ${T-40} C108 ${T-26} 106 ${T-12} 107 ${T+6}Z" fill="url(#${id}hn)" stroke="#92400e" stroke-width="1.5"/>`;}
  if(lv('crystal')){back+=`<g ${glow}>${[[52,-30,-30],[70,-46,-12],[130,-46,12],[148,-30,30]].map(([x,y,r])=>`<path transform="rotate(${r} ${x} ${cy+y+16})" d="M${x} ${cy+y} l7 14 l-7 16 l-7 -16z" fill="#a5f3fc" stroke="#0e7490" stroke-width="1.2" opacity=".9"/>`).join('')}</g>`;}
  if(lv('sonic')){back+=`<g fill="none" stroke="${TAGS.sonic.c}" stroke-width="3" stroke-linecap="round" opacity=".8" ${glow}>${[1,2,3].map(k=>`<path class="pulse" style="animation-delay:${k*.2}s" d="M${26-k*6} ${cy-14-k*4} q${-k*4} ${14+k*4} 0 ${28+k*8}"/><path class="pulse" style="animation-delay:${k*.2}s" d="M${174+k*6} ${cy-14-k*4} q${k*4} ${14+k*4} 0 ${28+k*8}"/>`).join('')}</g>`;}
  if(lv('eye')){const ey=G.eyes[0][1]-17;front+=`<g ${glow}><ellipse cx="100" cy="${ey}" rx="7" ry="5" fill="#fff" stroke="#4338ca" stroke-width="1.2"/><ellipse cx="100" cy="${ey}" rx="2.2" ry="4.2" fill="#6366f1"/></g>`;
    const ic=[['炎','#f97316'],['水','#38bdf8'],['植','#4ade80'],['土','#d6a35c'],['光','#fde047'],['闇','#7c3aed']];
    back=`<g class="cosmos"><circle cx="100" cy="104" r="80" fill="url(#${id}cos)"/><circle cx="100" cy="104" r="80" fill="none" stroke="#a5b4fc" stroke-width="1.5" stroke-dasharray="3 5" opacity=".8"/><circle cx="100" cy="104" r="68" fill="none" stroke="#818cf8" stroke-width=".8" opacity=".5"/>
      <g class="spin">${ic.map(([t,c],q)=>{const a=-Math.PI/2+q*Math.PI/3,x=100+Math.cos(a)*80,y=104+Math.sin(a)*80;return `<g ${glow}><circle cx="${x}" cy="${y}" r="11" fill="#0b1026" stroke="${c}" stroke-width="2"/><text x="${x}" y="${y+4.5}" text-anchor="middle" font-size="12" font-weight="900" fill="${c}">${t}</text></g>`;}).join('')}</g>
      ${[[40,40],[160,52],[30,150],[170,160],[100,18]].map(([x,y],q)=>`<path class="pulse" style="animation-delay:${q*.4}s" d="M${x} ${y-5}l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#e0e7ff"/>`).join('')}</g>`+back;}
  const pat=dom&&PATTERN[dom]?PATTERN[dom](mix(TAGS[dom].c,'#ffffff',.2),cy):'';
  const ec=opts.god===2?'#a78bfa':opts.god?'#d97706':opts.awk?'#e11d48':sp?TAGS[sp.req[0]].c:'#1e1b4b';
  const er=shp==='beast'?8.5:10.5;
  const P=opts.pers!=null&&PERS[opts.pers]?PERS[opts.pers].id:null;
  const mood=opts.god===2?'cool':opts.awk?'angry':opts.god?'serene':P;
  const eyeN=e=>`<ellipse cx="${e[0]}" cy="${e[1]}" rx="${er}" ry="${er+1.5}" fill="#f8fafc" stroke="${stroke}" stroke-width="1"/><circle cx="${e[0]+1}" cy="${e[1]+1.5}" r="${er-3}" fill="${ec}" ${sp?glow:''}/><circle cx="${e[0]-2}" cy="${e[1]-2.5}" r="${mood==='lonely'?3.6:2.8}" fill="#fff"/><circle cx="${e[0]+3}" cy="${e[1]+4}" r="${mood==='lonely'?2:1.3}" fill="#fff"/>`;
  const eyeHappy=e=>`<path d="M${e[0]-er+1} ${e[1]+2} q${er-1} ${-er*1.3} ${2*er-2} 0" stroke="${stroke}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const lid=e=>`<path d="M${e[0]-er-1.5} ${e[1]+1} A${er+1.5} ${er+3} 0 0 1 ${e[0]+er+1.5} ${e[1]+1}Z" fill="${body}" stroke="${stroke}" stroke-width="1.2"/>`;
  const my=G.eyes[0][1]+(shp==='beast'?16:15),bk=shp==='beast'?5:4;
  const MD={brave:`<path d="M92 ${my-1} q8 10 16 0z" fill="#7f1d1d" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/><path d="M96 ${my+3} q4 3 8 0" fill="#fb7185"/>`,
   calm:`<path d="M94 ${my} q3 3 6 0 q3 3 6 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
   hasty:`<ellipse cx="100" cy="${my+2}" rx="4" ry="5" fill="#7f1d1d" stroke="${stroke}" stroke-width="1.4"/><path d="M${G.eyes[1][0]+er+4} ${G.eyes[1][1]-10} q4 6 0 9 q-4 -3 0 -9z" fill="#7dd3fc" opacity=".9"/>`,
   lonely:`<path d="M95 ${my+2} q2.5 -2.5 5 0 q2.5 2.5 5 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M${G.eyes[0][0]-4} ${G.eyes[0][1]+er+1} q3 5 0 7 q-3 -2 0 -7z" fill="#7dd3fc" opacity=".85"/>`,
   whim:`<path d="M94 ${my} q6 ${bk} 12 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="103" cy="${my+3}" rx="2.6" ry="3" fill="#fb7185"/>`,
   angry:`<path d="M93 ${my+3} q7 -6 14 0" stroke="${stroke}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
   serene:`<path d="M93 ${my} q7 ${bk+2} 14 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>`};
  const MDEF=`<path d="M94 ${my} q6 ${bk} 12 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const tear=`<path d="M${G.eyes[0][0]-4} ${G.eyes[0][1]+er+1} q3 5 0 7 q-3 -2 0 -7z" fill="#7dd3fc" opacity=".85"/>`;
  const sweat=`<path d="M${G.eyes[1][0]+er+4} ${G.eyes[1][1]-10} q4 6 0 9 q-4 -3 0 -9z" fill="#7dd3fc" opacity=".9"/>`;
  const brow=BR=>G.eyes.map(e=>{const s=e[0]<100?1:-1,y=e[1]-er-6;return `<path d="M${e[0]-s*7} ${y+BR[0]} L${e[0]+s*6} ${y+BR[1]}" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/>`;}).join('');
  const cheek=a=>G.eyes.map(e=>`<ellipse cx="${e[0]+(e[0]<100?-8:8)}" cy="${e[1]+11}" rx="6" ry="3" fill="#fb7185" opacity="${a}"/>`).join('');
  const faceOf=md=>{
    if(md==='cool')return G.eyes.map(e=>{const x=e[0],y=e[1],s=x<100?1:-1;return `<path d="M${x-er-2} ${y+1} Q${x} ${y-er-2} ${x+er+2} ${y+1} Q${x} ${y+er} ${x-er-2} ${y+1}Z" fill="#f8fafc" stroke="${stroke}" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${er-2.5}" fill="url(#${id}r)" ${glow}/><ellipse cx="${x}" cy="${y}" rx="1.4" ry="${er-4}" fill="#1e1b4b"/><circle cx="${x-2}" cy="${y-2.5}" r="1.6" fill="#fff"/><path d="M${x-s*(er+3)} ${y-er-2} L${x+s*(er+3)} ${y-er+4}" stroke="${stroke}" stroke-width="3.4" stroke-linecap="round"/><path d="M${x-s*3} ${y+er+2} l${-s*5} 7 M${x+s*2} ${y+er+2} l${-s*4} 6" stroke="#fde047" stroke-width="2" stroke-linecap="round" ${glow}/>`;}).join('')+brow([-4,4])+`<path d="M94 ${my+1} q7 2 13 -3" stroke="${stroke}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    if(md==='happy')return G.eyes.map(eyeHappy).join('')+`<path d="M91 ${my-1} q9 12 18 0z" fill="#7f1d1d" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/><path d="M95 ${my+3} q5 4 10 0" fill="#fb7185"/>`+cheek(.75)+`<path d="M${G.eyes[1][0]+16} ${G.eyes[1][1]-16} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fde047"/>`;
    if(md==='hurt')return G.eyes.map(e=>{const s=e[0]<100?1:-1;return `<path d="M${e[0]-s*6} ${e[1]-6} L${e[0]+s*5} ${e[1]} L${e[0]-s*6} ${e[1]+6}" stroke="${stroke}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;}).join('')+brow([3,-4])+`<path d="M91 ${my+3} l4.5 -3 4.5 3 4.5 -3 4.5 3" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>`+sweat+cheek(.3);
    if(md==='sad')return `<g class="blink">`+G.eyes.map(eyeN).join('')+`</g>`+brow([3,-4])+`<path d="M94 ${my+4} q6 -5 12 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>`+tear+cheek(.25);
    if(md==='sleepy')return G.eyes.map(e=>`<path d="M${e[0]-7} ${e[1]+1} q7 4 14 0" stroke="${stroke}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('')+`<ellipse cx="100" cy="${my+2}" rx="3" ry="2.4" fill="#7f1d1d"/><text x="${G.eyes[1][0]+14}" y="${G.eyes[1][1]-14}" font-size="14" font-weight="900" fill="#a5b4fc">z</text><text x="${G.eyes[1][0]+24}" y="${G.eyes[1][1]-24}" font-size="10" font-weight="900" fill="#a5b4fc">z</text>`+cheek(.4);
    const eyes=`<g class="blink">`+G.eyes.map((e,k)=>md==='whim'&&k===1?eyeHappy(e):eyeN(e)+(md==='calm'?lid(e):'')).join('')+`</g>`;
    const BR={angry:[-2,4],lonely:[3,-4],hasty:[-3,-3],steady:[0,0],brave:[-1,3]}[md];
    return eyes+(BR?brow(BR):'')+(MD[md]||MDEF)+cheek(.45);};
  const md0=opts.mood||mood;
  const face=opts.faces?`<g class="fc fc-n">${faceOf(md0)}</g><g class="fc fc-hurt">${faceOf('hurt')}</g><g class="fc fc-happy">${faceOf('happy')}</g>`:faceOf(md0);
  const hl=`<ellipse cx="${shp==='shell'?72:76}" cy="${cy-24}" rx="14" ry="8" fill="#fff" opacity=".28" transform="rotate(-25 76 ${cy-24})"/>`;
  const camo=lv('camo')&&!lv('light');
  const skinGlow=SK&&SK.glow?`filter="drop-shadow(0 0 6px #818cf8)"`:'';
  const godF=opts.god&&opts.god!==2?`<g><path d="M56 ${my+15} Q100 ${my+34} 144 ${my+15}" stroke="#d6b36a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M56 ${my+15} Q100 ${my+34} 144 ${my+15}" stroke="#92400e" stroke-width="7" fill="none" stroke-dasharray="3 5" opacity=".55"/>${[78,100,122].map(x=>{const y=my+(x===100?25:21);return `<path d="M${x-4} ${y} l8 0 l-4 6 l6 0 l-4 6 l6 0 l-8 6 l2 -6 l-6 0 l3 -6 l-5 0z" fill="#fff" stroke="#cbd5e1" stroke-width=".8"/>`;}).join('')}</g>`:'';
  let one=`<g class="idle" ${skinGlow}><g ${camo?'opacity=".55"':''}>${back}${bodyPath(shp,SK&&SK.body==='rainbow'?`url(#${id}rb)`:`url(#${id}b)`,stroke)}${pat}${hl}${front}${face}${godF}${camo?`<path d="M30 150 Q100 30 170 150Z" fill="none" stroke="${TAGS.camo.c}" stroke-dasharray="4 6" opacity=".8"/>`:''}</g></g>`;
  if(c.split){one=`<g transform="translate(-30 18) scale(.72)">${one}</g><g transform="translate(86 4) scale(.72)">${one}</g>`;}
  const auraC=sp?TAGS[sp.req[0]].c:'#000';
  const aura=sp?`<circle cx="100" cy="110" r="92" fill="url(#${id}a)"/>${[0,1,2,3,4].map(i=>`<circle class="mote" style="animation-delay:${i*.7}s" cx="${30+i*35}" cy="${150-(i%2)*30}" r="2.5" fill="${auraC}"/>`).join('')}`:'';
  const mutM=opts.mut>=0?`<circle cx="100" cy="108" r="88" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="2 9" opacity=".85"/><path d="M160 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z M36 60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fde047"/>`:'';
  const awkM=opts.awk?`<g class="flame">${[[-60,0],[-30,-18],[0,-26],[30,-18],[60,0]].map(([dx,dy],i)=>`<path d="M${100+dx} ${cy+40} q-16 -40 ${4} ${-70+dy} q6 34 18 40 q8 -20 2 -36 q22 30 -6 66z" fill="${i%2?'#fb7185':'#f97316'}" opacity=".55" style="animation-delay:${i*.15}s"/>`).join('')}</g>`:'';
  const ultM=opts.god===2?`<defs><linearGradient id="${id}r" x1="0" x2="1"><stop offset="0" stop-color="#f472b6"/><stop offset=".25" stop-color="#fde047"/><stop offset=".5" stop-color="#4ade80"/><stop offset=".75" stop-color="#38bdf8"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
    <radialGradient id="${id}sky"><stop offset="0" stop-color="#4c1d95"/><stop offset=".7" stop-color="#1e1b4b"/><stop offset="1" stop-color="#1e1b4b" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}lw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#a78bfa"/><stop offset="1" stop-color="#312e81"/></linearGradient></defs>
    <circle cx="100" cy="104" r="94" fill="url(#${id}sky)"/>${Array.from({length:22},(_,i)=>`<circle cx="${20+((i*37)%160)}" cy="${18+((i*53)%150)}" r="${i%4?1:1.8}" fill="#fff" class="pulse" style="animation-delay:${(i%5)*.3}s"/>`).join('')}
    <polygon points="${Array.from({length:28},(_,k)=>{const a=-Math.PI/2+k*Math.PI/14,r=k%2?74:98;return (100+Math.cos(a)*r).toFixed(1)+','+(104+Math.sin(a)*r).toFixed(1);}).join(' ')}" fill="#0f0a2e" stroke="url(#${id}r)" stroke-width="2" opacity=".9" class="pulse"/>
    ${[[-28,1],[-8,.86],[14,.72]].map(([rot,sc])=>[1,-1].map(sx=>`<path transform="translate(${100+sx*14} ${cy-6}) scale(${sx*sc} ${sc}) rotate(${rot})" d="M0 0 L78 -46 L64 -30 L92 -24 L66 -12 L86 2 L60 4 L72 16 L0 10Z" fill="url(#${id}lw)" stroke="#e9d5ff" stroke-width="1.2" stroke-linejoin="miter" filter="url(#${id}g)"/>`).join('')).join('')}
    ${[[34,40],[160,52]].map(([x,y])=>`<path class="pulse" d="M${x} ${y} l8 -14 l-3 11 l9 -2 l-10 16 l3 -11z" fill="#fde047" stroke="#fff" stroke-width=".8"/>`).join('')}
    <g class="spin" style="transform-origin:100px 104px">${[0,60,120,180,240,300].map(a=>{const r=86,x=100+Math.cos(a*Math.PI/180)*r,y=104+Math.sin(a*Math.PI/180)*r;return `<path d="M${x} ${y-7} l5 7 l-5 7 l-5 -7z" fill="url(#${id}r)" stroke="#fff" stroke-width=".8"/>`;}).join('')}</g>`:'';
  const godM=opts.god&&opts.god!==2?`<g class="spin" style="transform-origin:100px 104px;animation-duration:40s"><circle cx="100" cy="104" r="88" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="1 6" opacity=".9"/><circle cx="100" cy="104" r="80" fill="none" stroke="#fde68a" stroke-width="1" opacity=".6"/>${Array.from({length:24},(_,i)=>{const a=i*15*Math.PI/180;return `<path d="M${100+Math.cos(a)*80} ${104+Math.sin(a)*80} L${100+Math.cos(a+.05)*96} ${104+Math.sin(a+.05)*96} L${100+Math.cos(a+.1)*80} ${104+Math.sin(a+.1)*80}Z" fill="#fbbf24" opacity="${i%2?.5:.85}"/>`;}).join('')}</g><circle cx="100" cy="104" r="76" fill="url(#${id}gd)"/>`:'';
  const crown=opts.god?`<g transform="translate(100 ${T-4})" ${glow}>${opts.god===2?`<path d="M-27 5 L-25 -13 L-16 -3 L-10 -22 L-4 -6 L0 -36 L4 -6 L10 -22 L16 -3 L25 -13 L27 5Z" fill="url(#${id}r)" stroke="#fff" stroke-width="1.4" stroke-linejoin="miter"/><path d="M0 -1 l5 -6 l-5 -8 l-5 8z" fill="#fff"/><circle cx="-16" cy="-1" r="2.4" fill="#38bdf8"/><circle cx="16" cy="-1" r="2.4" fill="#f472b6"/>}`:`<path d="M-22 4 L-22 -8 L-12 -2 L0 -16 L12 -2 L22 -8 L22 4Z" fill="url(#${id}gc)" stroke="#92400e" stroke-width="1.2"/><circle cy="-4" r="3" fill="#e11d48" stroke="#fff" stroke-width=".8"/>`}</g>`:'';
  const godDefs=opts.god?`<defs><radialGradient id="${id}gd"><stop offset="0" stop-color="#fde68a" stop-opacity=".35"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient><linearGradient id="${id}gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef9c3"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs>`:'';
  const halo=opts.god?`<ellipse cx="100" cy="${T-26}" rx="${opts.god===2?30:24}" ry="${opts.god===2?8:6}" fill="none" stroke="${opts.god===2?`url(#${id}r)`:'#fde047'}" stroke-width="4" filter="url(#${id}g)" class="pulse"/>`:'';
  const bl=opts.bond||0;let acc='';
  const limM=opts.lim==='moon'?`<path d="M150 26 a22 22 0 1 0 22 30 a17 17 0 1 1 -22 -30z" fill="#f5f3ff" opacity=".9" filter="url(#${id}g)"/>`:'';
  if(bl>=3)acc+=`<g transform="translate(${shp==='beast'?74:70} ${T+(shp==='beast'?14:10)}) rotate(-20)"><path d="M0 0 l-14 -9 l0 18z M0 0 l14 -9 l0 18z" fill="#fb7185" stroke="#be123c" stroke-width="1.2"/><circle r="4" fill="#fda4af" stroke="#be123c" stroke-width="1"/></g>`;
  if(bl>=6)acc+=`<path transform="translate(${shp==='draco'?122:126} ${cy+12}) scale(.9)" d="M0 4 C-8 -6 -16 4 0 14 C16 4 8 -6 0 4z" fill="#f472b6" stroke="#fff" stroke-width="1.5" class="pulse"/>`;
  if(bl>=10)acc+=`<g transform="translate(100 ${T-2})">${[-28,-14,0,14,28].map((x,i)=>`<circle cx="${x}" cy="${Math.abs(x)/5}" r="6" fill="${['#fde047','#f9a8d4','#a7f3d0','#f9a8d4','#fde047'][i]}" stroke="#fff" stroke-width="1"/>`).join('')}</g>`;
  if(acc)one=one.replace(/<\/g><\/g>$/,acc+'</g></g>');
  return `<svg viewBox="0 0 200 200" class="${opts.cls||''}" xmlns="http://www.w3.org/2000/svg"><defs>${lv('poison')?`<radialGradient id="${id}fog"><stop offset="0" stop-color="#0a0014" stop-opacity=".95"/><stop offset=".45" stop-color="#3b0764" stop-opacity=".85"/><stop offset=".75" stop-color="#7e22ce" stop-opacity=".45"/><stop offset="1" stop-color="#a855f7" stop-opacity="0"/></radialGradient>`:''}${lv('eye')?`<radialGradient id="${id}cos"><stop offset="0" stop-color="#1e1b4b" stop-opacity=".0"/><stop offset=".7" stop-color="#312e81" stop-opacity=".35"/><stop offset="1" stop-color="#6366f1" stop-opacity=".45"/></radialGradient>`:''}
  <filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <radialGradient id="${id}b" cx="38%" cy="28%" r="85%"><stop offset="0" stop-color="${mix(body,'#ffffff',.45)}"/><stop offset=".55" stop-color="${body}"/><stop offset="1" stop-color="${mix(body,'#0b1020',.45)}"/></radialGradient>
  <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#cbd5e1"/><stop offset=".6" stop-color="#64748b"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>
  <linearGradient id="${id}hn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#d97706"/></linearGradient>
  <linearGradient id="${id}w" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".9"/><stop offset="1" stop-color="${TAGS.wing.c}" stop-opacity=".35"/></linearGradient>
  <linearGradient id="${id}rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbcfe8"/><stop offset=".3" stop-color="#fef08a"/><stop offset=".6" stop-color="#bbf7d0"/><stop offset="1" stop-color="#bfdbfe"/></linearGradient>
  <radialGradient id="${id}a"><stop offset="0" stop-color="${auraC}" stop-opacity=".38"/><stop offset="1" stop-color="${auraC}" stop-opacity="0"/></radialGradient>
  </defs>${godDefs}${ultM}${godM}${limM}${(()=>{const rc=recipeOf(baseId,evos||[]);if(!rc)return '';const st=Array.from({length:16},(_,i)=>{const a=-Math.PI/2+i*Math.PI/8,r=i%2?62:94;return (100+Math.cos(a)*r).toFixed(1)+','+(104+Math.sin(a)*r).toFixed(1);}).join(' ');return `<g class="spin" opacity=".6"><polygon points="${st}" fill="${rc.c}" fill-opacity=".14" stroke="${rc.c}" stroke-width="2.5"/><circle cx="100" cy="104" r="97" fill="none" stroke="${rc.c}" stroke-width="1.5" stroke-dasharray="2 6"/></g>`;})()}${aura}${awkM}${mutM}<ellipse cx="100" cy="182" rx="60" ry="8" fill="#000" opacity=".35"/>${one}${crown}${halo}${(()=>{const rc=recipeOf(baseId,evos||[]);return rc?`<g class="pulse"><path d="M100 6 L109 20 L100 34 L91 20Z" fill="${rc.c}" stroke="#fff" stroke-width="1.5"/><circle cx="100" cy="20" r="3" fill="#fff"/></g>`:'';})()}</svg>`;
}
// ---------- helpers ----------
function chips(evos){return evos.map(id=>{const t=TAGS[EVO[id].tag];return `<span class="chip" style="--c:${t.c}">${t.n}</span>`;}).join('');}
function statRows(s,prev){
  const pw=powerOf(s),pp=prev?powerOf(prev):pw,pd=pw-pp;
  const ev=Math.round((s.eva+s.camoEva)*100),evp=prev?Math.round((prev.eva+prev.camoEva)*100):ev;
  const bar=(l,v,p,mx,u)=>{const d=v-p;return `<div class="srow"><span>${l}</span><div class="bar"><i style="width:${Math.min(100,v/mx*100)}%"></i></div><b>${v}${u||''}${d?`<em class="${d>0?'up':'dn'}">${d>0?'+':''}${d}</em>`:''}</b></div>`;};
  return `<div class="power">戦闘力 <b>${pw}</b>${pd?`<em class="${pd>0?'up':'dn'}">${pd>0?'+':''}${pd}</em>`:''}</div>`+
    STAT_LABEL.map(([k,l,mx])=>bar(l,Math.round(s[k]),prev?Math.round(prev[k]):Math.round(s[k]),mx)).join('')+bar('回避',ev,evp,50,'%')+
    `<div class="extra">${s.pierce>0?`貫通${Math.round(s.pierce*100)}% `:''}${s.poison>0?'毒 ':''}${s.blind>0?`目くらまし${Math.round(s.blind*100)}% `:''}${s.split?'分身×2 ':''}${s.iceRes?'氷耐性 ':''}${s.god?'神格 ':''}必殺「${s.ab.n}」</div>`;
}

function setBar(html){document.querySelectorAll('body>.fixbar').forEach(e=>e.remove());fixBar(html);}
function fixBar(html){const d=document.createElement('div');d.className='fixbar';d.innerHTML=`<div>${html}</div>`;document.body.appendChild(d);}
function render(html){clearTimeout(S.gt);document.querySelectorAll('body>.coach').forEach(e=>e.remove());document.querySelectorAll('body>.tabbar').forEach(e=>e.remove());document.body.classList.remove('hastab');document.querySelectorAll('body>.fixbar').forEach(e=>e.remove());try{setBGM(/class="arena/.test(html)?'battle':/panel care/.test(html)?'care':'menu');}catch(e){}const app=$('#app');app.classList.remove('in');void app.offsetWidth;app.innerHTML=html;app.classList.add('in');window.scrollTo(0,0);const o=$('.ttabs .on');if(o&&o.offsetLeft>200)o.parentNode.scrollLeft=o.offsetLeft-120;}
function progress(){const r=S.run;return `<div class="prog">${STEPS.map((s,i)=>`<i class="${s}${i<r.step?' done':''}${i===r.step?' now':''}"></i>`).join('')}</div>`;}

