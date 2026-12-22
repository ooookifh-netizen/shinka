function drawHP(hp){
  const c=S.run.cur,res=c.res;
  [0,1].forEach(i=>{const um=res.max[i]/res.units[i];$('#hp'+i).innerHTML=hp[i].map(u=>`<div class="hpu"><i style="width:${Math.max(0,u/um*100)}%"></i><span>${Math.ceil(u)}</span></div>`).join('');});
}
function toggleSpeed(){S.speed=S.speed>=4?1:S.speed+1;try{localStorage.setItem('ea_speed',S.speed);}catch(e){}const b=$('#spd');if(b)b.textContent=S.speed+'倍速';}
let PB=null;
function skipBattle(){if(PB)PB.skip=true;}
function floatTxt(side,txt,cls){const f=$('#f'+side);if(!f)return;const d=document.createElement('div');d.className='ft '+cls;d.textContent=txt;d.style.left=(30+Math.random()*40)+'%';f.appendChild(d);setTimeout(()=>d.remove(),900);}
function anim(el,cls){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}
const FT={};function faceFx(side,cls,ms){const f=$('#f'+side);if(!f)return;f.classList.remove('hurt','happy');f.classList.add(cls);clearTimeout(FT[side]);FT[side]=setTimeout(()=>f.classList.remove(cls),ms);}
function play(res,o){o=o||{};
  const ev=res.events;let i=0,clock=o.from||0,last=performance.now();PB={skip:false};
  const mx=[res.max[0],res.max[1]],lowest=[1,1],pinch=[false,false];
  const c=S.run.cur;
  function step(now){
    const dt=Math.min(.1,(now-last)/1000);last=now;if(PB.hold&&now<PB.hold){requestAnimationFrame(step);return;}clock+=dt*S.speed;
    if(PB.skip)clock=999;
    let budget=PB.skip?1e9:12;
    while(i<ev.length&&ev[i].t<=clock&&budget-->0){fx(ev[i]);i++;}
    const ce=$('.clock');if(ce)ce.textContent=Math.min(clock,res.dur).toFixed(1)+'秒';
    if(i<ev.length)requestAnimationFrame(step);else if(o.done)setTimeout(o.done,PB.skip?0:o.wait!=null?o.wait:250);else setTimeout(()=>{const f=S.onEnd||showResult;S.onEnd=null;f();},PB.skip?50:900);
  }
  function fx(e){
    if(!$('#hp0'))return;
    drawHP(e.hp);$('#sp0').style.width=e.sp[0]+'%';$('#sp1').style.width=e.sp[1]+'%';
    [0,1].forEach(k=>{const rt=e.hp[k].reduce((a,b)=>a+b,0)/mx[k];if(rt<lowest[k])lowest[k]=rt;if(!PB.skip&&rt>0&&rt<0.2&&!pinch[k]){pinch[k]=true;const ms=$('#msg');if(ms){ms.innerHTML=`<span class="pinch">${k?'相手':'味方'}がピンチ！</span>`;anim(ms,'pop');}chime([392,330],140,.03);}});
    if(PB.skip)return;
    const a=e.side,d=1-a,msg=$('#msg');
    if(e.type==='hit'||e.type==='sphit'){anim($('#f'+a),'lunge'+a);anim($('#f'+d),'shake');faceFx(d,'hurt',e.crit?900:450);if(e.adv)floatTxt(d,'相性◎','crit');if(e.crit){floatTxt(d,'会心！'+e.amt,'crit');anim($('.arena'),'bigshake');chime([784,1047],70,.035);}else{floatTxt(d,(e.pierce?'貫通 ':'')+e.amt,e.pierce?'pierce':(e.type==='sphit'?'spd':'dmg'));if(e.type==='sphit')beep(523,.12,'sine',.03);}}
    else if(e.type==='miss'){floatTxt(d,e.label,'miss');}
    else if(e.type==='sp'){chime([523,659,784],80,.03);const col=(a?c.B:c.A).special?TAGS[(a?c.B:c.A).special.req[0]].c:'#a5b4fc';const fl=$('#flash');fl.style.setProperty('--c',col);anim(fl,'go');msg.innerHTML=`<span style="color:${col}">${a?'相手':'味方'}の特殊能力「${e.label}」！</span>`;anim(msg,'pop');}
    else if(e.type==='heal'||e.type==='regen'){if(e.amt>0)floatTxt(a,'+'+e.amt,'heal');if(e.label){msg.textContent=e.label+'！';anim(msg,'pop');}}
    else if(e.type==='poison'){floatTxt(a,e.amt,'psn');}
    else if(e.type==='env'){floatTxt(a,(e.label||'熱')+' '+e.amt,'env');}
    else if(e.type==='status'){floatTxt(a,e.label,'psn');}
    else if(e.type==='awaken'){PB.hold=performance.now()+2900;awakenFX(a,e.god);}
    else if(e.type==='end'){faceFx(e.winner,'happy',99999);faceFx(1-e.winner,'hurt',99999);const comeback=lowest[e.winner]<=0.15;msg.innerHTML=(comeback?'<span class="comeback">大逆転！</span><br>':'')+(S.run&&S.run.raid?'<span class="win">時間切れ</span>':e.winner===0?'<span class="win">勝利</span>':'<span class="lose">敗北</span>');anim(msg,'pop');if(e.winner===0||S.run.raid){chime([523,659,784,1047],120,.04);}else chime([392,330,262],160,.03);}
  }
  requestAnimationFrame(step);
}


function awakenFX(side,god){
  const ar=$('.arena');if(!ar)return;const f=$('#f'+side);
  const ov=document.createElement('div');ov.className='awk-ov '+(side?'foe':'ally')+(god?' godawk':'');
  ov.innerHTML=`<div class="vign"></div>${boltsSVG()}<div class="burst"></div><div class="kanji">${god?'神・覚醒':'覚醒'}</div><div class="awsub">${side?'相手が':''}限界を超えた！</div>`;
  ar.appendChild(ov);heartbeat(2);setTimeout(()=>{anim(ar,'bigshake');chime([392,523,659,784,1047],70,.05);if(f)f.classList.add('awoken');},900);
  try{navigator.vibrate&&navigator.vibrate([60,120,60,200,200]);}catch(_){}
  setTimeout(()=>ov.remove(),2900);
}
function heartbeat(n){for(let i=0;i<n;i++){setTimeout(()=>beep(70,.22,'sine',.09,true),i*420);setTimeout(()=>beep(60,.2,'sine',.07,true),i*420+150);}}
// grand reveal: god / awakened form / ultra god
function bigReveal(kind,cr,name,sub){
  const C={ultra:{t:'超・神化',col:'#fde047',cls:'ultra'},awaken:{t:'覚醒体',col:'#fb7185',cls:'awk'},god:{t:'神格化',col:'#fde047',cls:'god'}}[kind];
  const ov=document.createElement('div');ov.className='reveal '+C.cls;ov.style.setProperty('--c',C.col);
  const sid={ultra:'takama',awaken:'storm',god:'kinki'}[kind],h=Math.max(700,Math.round(innerHeight*390/Math.min(innerWidth,520)));
  ov.innerHTML=`<div class="rbg">${scene(sid,{h,notrav:1,nocol:1})}</div><div class="rshade"></div>${kind==='awaken'?boltsSVG():''}<div class="pillar"></div><div class="rhalo">${haloSVG(kind==='awaken'?'#ffb3bf':'#ffe2a0')}</div>${kind==='ultra'?`<div class="rhalo two">${haloSVG('#ffffff')}</div>`:''}
  <div class="rv">${creatureSVG(cr.base,cr.evos,{mut:cr.mut,god:cr.god,awk:cr.awk,bond:cr.bond,lim:cr.lim})}</div><div class="parts">${shardsHTML(kind==='ultra'?46:32,130,320,2.1,.4)}</div><div class="rflash"></div>
  <div class="pre">${{ultra:'天の階に、光が集まっていく',awaken:'空が裂け、眠っていた力が目を覚ます',god:'神殿の灯が、いっせいに揺れた'}[kind]}</div>
  <div class="rcap">${travHTML()}<div class="rtitle">${[...C.t].map((ch,i)=>`<span style="animation-delay:${2.6+i*.18}s">${ch}</span>`).join('')}</div><div class="rname">${esc(name)}</div><div class="rsub">${esc(sub)}</div><div class="tap">タップで続ける</div></div>`;
  document.body.appendChild(ov);heartbeat(3);
  setTimeout(()=>{beep(220,1.2,'sine',.05,true);},1300);
  setTimeout(()=>{chime([523,659,784,1047,1319,1568],90,.05);try{navigator.vibrate&&navigator.vibrate([80,60,80,60,300]);}catch(_){}},2200);
  setTimeout(()=>{[523,659,784].forEach(f=>beep(f,1.6,'sine',.035,true));},3000);
  setTimeout(()=>ov.onclick=()=>ov.remove(),3600);
}
