
// ---------- breeding ----------
function showBreed(sel){
  const a=loadSpecs();sel=sel||[];
  const done=lsGet('ea_breed','')===todayStr();
  render(`<div class="panel"><h2>交配</h2><p class="note">親を2体選ぶと子が生まれる。親の進化を2つずつ受け継ぎ、もう1つは新しい性質。まれに突然変異する。1日1回。</p>
  ${done?'<p class="env-note" style="--c:#f472b6">今日の交配はおしまい。また明日。</p>':''}
  <p class="note">戦闘力が高い順に並んでいる。</p><div class="specs">${a.map((sp,i)=>[sp,i,specPow(sp)]).sort((p,q)=>q[2]-p[2]).map(([sp,i])=>`<div class="spec pick ${sel.includes(i)?'picked':''}" onclick="${done?'':`breedPick(${i},[${sel}])`}"><div class="dsv">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,lim:sp.lim,awk:sp.awk,skin:sp.skin,pers:sp.pers})}</div><div class="spi"><b>${sel.includes(i)?'♥ ':''}${esc(specName(sp))}</b><div class="chips">${chips(sp.evos)}</div></div></div>`).join('')}</div>
  <button class="btn main" ${sel.length===2&&!done&&a.length<SPEC_MAX?'':'disabled'} onclick="doBreed(${sel[0]},${sel[1]})">${a.length>=SPEC_MAX?'図鑑がいっぱい':'この2体で交配する'}</button>
  <button class="btn" onclick="showSpecs()">図鑑へ戻る</button></div>`);
}
function breedPick(i,sel){const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else{sel.push(i);if(sel.length>2)sel.shift();}showBreed(sel);}
function doBreed(i,j){
  const a=loadSpecs(),A=a[i],B=a[j];if(!A||!B||lsGet('ea_breed','')===todayStr())return;
  const pick=(arr,n)=>{const c=arr.slice();const o=[];while(o.length<n&&c.length)o.push(c.splice(Math.floor(Math.random()*c.length),1)[0]);return o;};
  let ev2=[...pick(A.evos,2).map(e=>[e,'a']),...pick(B.evos,2).map(e=>[e,'b'])];
  const seen=new Set();ev2=ev2.filter(([e])=>e!=='split'||(!seen.has(e)&&seen.add(e)));
  const pool=TAG_IDS.filter(t=>!(t==='split'&&ev2.some(([e])=>e==='split')));
  while(ev2.length<5)ev2.push([pool[Math.floor(Math.random()*pool.length)],'n']);
  const evos=ev2.map(v=>v[0]),src=ev2.map(v=>v[1]).join('');
  const snap=P=>({k:P.k,n:specName(P),base:P.base,evos:P.evos,mut:P.mut,god:P.god,awk:P.awk,skin:P.skin,pers:P.pers,ps:(P.ps||[]).map(q=>({k:q.k,n:q.n,base:q.base,evos:q.evos,mut:q.mut,god:q.god,awk:q.awk,skin:q.skin,pers:q.pers}))});
  const mut=Math.random()<0.1?4:-1;
  const base=Math.random()<.5?A.base:B.base;
  const child={k:Date.now().toString(36),base,evos,mut,env:A.env,dir:A.dir,custom:'',fav:false,win:false,god:false,pers:Math.floor(Math.random()*PERS.length),aff:5,gen:Math.max(A.gen||1,B.gen||1)+1,parents:specName(A)+'×'+specName(B),pk:[A.k,B.k],ps:[snap(A),snap(B)],src,date:todayStr(),diary:[{d:todayStr(),t:`${specName(A)}と${specName(B)}の子として誕生`}]};
  const raw=lsGet('ea_spec',[]);raw.unshift(child);lsSet('ea_spec',raw);lsSet('ea_breed',todayStr());
  addDiary(A.k,specName(child)+'が生まれた');addDiary(B.k,specName(child)+'が生まれた');
  const dex=loadDex();const found=[];dexIds(base,evos,mut,null,false,false).forEach(id=>{if(!dex[id]){found.push(id);dex[id]={c:0,w:0,base,evos,mut};}dex[id].c++;});saveDex(dex);setTimeout(checkAch,4200);
  const ov=document.createElement('div');ov.className='ovl special';ov.style.setProperty('--c','#f9a8d4');
  ov.innerHTML=`<div class="ring"></div><div class="osv old egg"><svg viewBox="0 0 200 200"><ellipse cx="100" cy="110" rx="52" ry="66" fill="#fdf2f8" stroke="#f9a8d4" stroke-width="4"/><path d="M60 100 q20 12 40 0 t40 0" stroke="#f9a8d4" stroke-width="4" fill="none"/></svg></div><div class="osv new">${creatureSVG(base,evos,{mut})}</div>
  <div class="otxt"><small>誕生</small><b>${esc(creatureName(base,evos,mut))}</b><span>性格：${PERS[child.pers].n}${found.length?`／図鑑に新登録 ${found.length}種`:''}</span></div><div class="tap">タップで続ける</div>`;
  document.body.appendChild(ov);try{navigator.vibrate&&navigator.vibrate([20,40,20,40,80]);}catch(_){}
  setTimeout(()=>ov.onclick=()=>{ov.remove();showCare(0,'はじめまして！');},1000);
}

// ---------- raid boss (weekly, per team) ----------
var RAID_EPOCH=Date.UTC(2026,11,20,15,0,0);
var RAID_NAMES=['巨獣ギガントス','深淵のリヴァイア','雷帝ヴォルグ','氷姫ニヴル','炎王イグナ','月喰いルナリス'];
function weekNow(){return Math.max(1,Math.floor((Date.now()-RAID_EPOCH)/(7*864e5))+1);}
function raidBoss(w){const rg=mulberry32(w*977+13);const env=ENV5[w%5];const o=genOpponent(rg,5,[],false,env);o.mut=-1;o.god=true;o.env=env;o.dir='endure';o.name=RAID_NAMES[w%RAID_NAMES.length];return o;}
// ---------- sound (WebAudio, off-able) ----------
var SND={ctx:null,on:lsGet('ea_sound',true)};
function sndInit(){if(!SND.on)return;try{SND.ctx=SND.ctx||new (window.AudioContext||window.webkitAudioContext)();SND.ctx.resume&&SND.ctx.resume();}catch(e){SND.ctx=null;}}
function beep(f,d,type,v,force){if(!SND.on||!SND.ctx)return;try{const c=SND.ctx,now=c.currentTime;if(!force&&now-(SND.lastBeep||0)<0.18)return;SND.lastBeep=now;const o=c.createOscillator(),g=c.createGain();o.type=(type==='sine'||type==='triangle')?type:'sine';o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(Math.max(60,f*.8),now+d);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(v||.04,now+.015);g.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(g).connect(outNode());o.start(now);o.stop(now+d+.02);}catch(e){}}
function chime(notes,gap,v){notes.forEach((f,k)=>setTimeout(()=>beep(f,.4,'sine',v||.035,true),k*(gap||110)));}
function toggleSound(){SND.on=!SND.on;lsSet('ea_sound',SND.on);if(SND.on)sndInit();const b=$('#snd');if(b)b.textContent=SND.on?'音あり':'音なし';}
