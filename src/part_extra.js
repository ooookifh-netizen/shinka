
// ---------- breeding ----------
function breedUsed(){const o=lsGet('ea_breedn',{});if(o.d===todayStr())return o.n||0;return lsGet('ea_breed','')===todayStr()?1:0;}
function breedLimit(){return 1+labLv('breed');}
function breedOdds(A,B){const pw=(specPow(A)+specPow(B))/2,q=Math.min(1,Math.max(0,(pw-360)/160)),gl=labLv('gene');
  return {q,dom:Math.min(0.9,0.1+0.7*q+0.1*gl),mut:Math.min(0.5,0.1+0.15*q+0.05*gl),hyb:hybridOf(A.base,B.base)?0.35:0};}
function showBreed(sel){
  const a=loadSpecs();sel=sel||[];
  const left=breedLimit()-breedUsed(),done=left<=0;
  const od=sel.length===2?breedOdds(a[sel[0]],a[sel[1]]):null;
  render(`<div class="panel"><h2>交配</h2><p class="note">親を2体選ぶと子が生まれる。親の進化を2つずつ受け継ぎ、もう1つは新しい性質。<b>強い親どうしほど、強い子が生まれやすい</b>。別の種族どうしなら、まれに<b>ハーフ</b>が生まれる。今日の残り：<b>${Math.max(0,left)}/${breedLimit()}回</b></p>
  ${done?'<p class="env-note" style="--c:#f472b6">今日の交配はおしまい。また明日。</p>':''}
  ${od?`<div class="odds"><b>この2体の交配</b><span>親の強さ ${'★'.repeat(1+Math.round(od.q*4))}${'☆'.repeat(4-Math.round(od.q*4))}</span><span>優性遺伝（何通りかの中から一番強い子が生まれる）${Math.round(od.dom*100)}%</span><span>突然変異 ${Math.round(od.mut*100)}%</span><span>血統（生まれつきのなつき度）Lv${Math.round(od.q*4)}</span>${a[sel[0]].god&&a[sel[1]].god?`<span>神の血 ${Math.round((0.1+0.2*od.q)*100)}%</span>`:''}${od.hyb?`<span>ハーフ誕生（${esc(BASES[hybridOf(a[sel[0]].base,a[sel[1]].base)].name)}）${Math.round(od.hyb*100)}%</span>`:''}</div>`:''}
  <p class="note">戦闘力が高い順に並んでいる。</p><div class="specs">${a.map((sp,i)=>[sp,i,specPow(sp)]).sort((p,q)=>q[2]-p[2]).map(([sp,i])=>`<div class="spec pick ${sel.includes(i)?'picked':''}" onclick="${done?'':`breedPick(${i},[${sel}])`}"><div class="dsv">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,lim:sp.lim,awk:sp.awk,skin:sp.skin,pers:sp.pers})}</div><div><b>${esc(specName(sp))}</b><span class="note">${BASES[sp.base].hy?'ハーフ・':''}戦闘力${specPow(sp)}</span><div class="chips">${chips(sp.evos)}</div></div></div>`).join('')}</div>
  <button class="btn main" ${sel.length===2&&!done&&a.length<SPEC_MAX?'':'disabled'} onclick="doBreed(${sel[0]},${sel[1]})">${a.length>=SPEC_MAX?'図鑑がいっぱい':'この2体で交配する'}</button>
  <button class="btn" onclick="showSpecs()">図鑑へ戻る</button></div>`);
}
function breedPick(i,sel){const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else{sel.push(i);if(sel.length>2)sel.shift();}showBreed(sel);}
function doBreed(i,j){
  const a=loadSpecs(),A=a[i],B=a[j];if(!A||!B||breedUsed()>=breedLimit())return;
  const od=breedOdds(A,B),R=Math.random;
  const pick=(arr,n)=>{const c=arr.slice();const o=[];while(o.length<n&&c.length)o.push(c.splice(Math.floor(Math.random()*c.length),1)[0]);return o;};
  const mk1=()=>{let ev2=[...pick(A.evos,2).map(e=>[e,'a']),...pick(B.evos,2).map(e=>[e,'b'])];
    const seen=new Set();ev2=ev2.filter(([e])=>e!=='split'||(!seen.has(e)&&seen.add(e)));
    const pool=TAG_IDS.filter(t=>!(t==='split'&&ev2.some(([e])=>e==='split')));
    while(ev2.length<5)ev2.push([TRAITS.filter(t=>!(t==='split'&&ev2.some(([e])=>e==='split')))[Math.floor(Math.random()*(TRAITS.length-1))]||'speed','n']);
    // 属性は基本1つ。2属性の親どうしなら10%で3つ、別属性の親なら10%で2つまで残る
    const ea=elemsOf(A.evos),eb=elemsOf(B.evos),cap=(ea.length>=2&&eb.length>=2&&R()<0.1)?3:(ea.join()!==eb.join()&&R()<0.1)?2:1;
    const keep=[];ev2=ev2.map(([e,w])=>{if(!ELEMS.includes(e))return [e,w];if(keep.includes(e)||keep.length<cap){if(!keep.includes(e))keep.push(e);return [e,w];}return [TRAITS[Math.floor(R()*TRAITS.length)],'n'];});
    return ev2;};
  // 優性遺伝: strong parents roll several children and keep the strongest
  const tries=R()<od.dom?2+Math.round(od.q*4+labLv('gene')):1;let ev2=null,bp=-1;
  for(let t=0;t<tries;t++){const c=mk1(),p=powerOf(buildStats(A.base,c.map(v=>v[0]),-1,0,0,null,0));if(p>bp){bp=p;ev2=c;}}
  const gA=tries>1,gB=false;
  const evos=ev2.map(v=>v[0]),src=ev2.map(v=>v[1]).join('');
  const snap=P=>({k:P.k,n:specName(P),base:P.base,evos:P.evos,mut:P.mut,god:P.god,awk:P.awk,skin:P.skin,pers:P.pers,ps:(P.ps||[]).map(q=>({k:q.k,n:q.n,base:q.base,evos:q.evos,mut:q.mut,god:q.god,awk:q.awk,skin:q.skin,pers:q.pers}))});
  const mut=Math.random()<od.mut?4:-1;
  const hy=hybridOf(A.base,B.base),isH=hy&&R()<od.hyb;
  const base=isH?hy:(Math.random()<.5?A.base:B.base);
  const gd=((A.god&&B.god&&R()<0.1+0.2*od.q)||(R()<0.03*od.q))?1:false;
  const blv=Math.round(od.q*4),aff0=blv?BOND_T[blv-1]:5;
  const child={k:Date.now().toString(36),base,evos,mut,env:A.env,dir:A.dir,custom:'',fav:false,win:false,god:gd,pers:Math.floor(Math.random()*PERS.length),aff:aff0,gen:Math.max(A.gen||1,B.gen||1)+1,parents:specName(A)+'×'+specName(B),pk:[A.k,B.k],ps:[snap(A),snap(B)],src,date:todayStr(),diary:[{d:todayStr(),t:`${specName(A)}と${specName(B)}の子として誕生`}]};
  const raw=lsGet('ea_spec',[]);raw.unshift(child);lsSet('ea_spec',raw);
  const bu=breedUsed()+1;lsSet('ea_breedn',{d:todayStr(),n:bu});if(bu>=breedLimit())lsSet('ea_breed',todayStr());cntAdd('breed');
  if(isH){const hl=lsGet('ea_hyb',[]);if(!hl.includes(base)){hl.push(base);lsSet('ea_hyb',hl);}}
  addDiary(A.k,specName(child)+'が生まれた');addDiary(B.k,specName(child)+'が生まれた');
  const dex=loadDex();const found=[];dexIds(base,evos,mut,null,false,false).forEach(id=>{if(!dex[id]){found.push(id);dex[id]={c:0,w:0,base,evos,mut};}dex[id].c++;});saveDex(dex);setTimeout(checkAch,4200);
  const ov=document.createElement('div');ov.className='ovl special';ov.style.setProperty('--c','#f9a8d4');
  ov.innerHTML=`<div class="ring"></div><div class="osv old egg"><svg viewBox="0 0 200 200"><ellipse cx="100" cy="110" rx="52" ry="66" fill="#fdf2f8" stroke="#f9a8d4" stroke-width="4"/><path d="M60 100 q20 12 40 0 t40 0" stroke="#f9a8d4" stroke-width="4" fill="none"/></svg></div><div class="osv new">${creatureSVG(base,evos,{mut,god:gd,mood:'happy'})}</div>
  <div class="otxt"><small>${isH?'ハーフ誕生！':'誕生'}</small><b>${esc(creatureName(base,evos,mut,gd))}</b><span>${gA||gB?'優性遺伝！ ':''}${blv?'血統なつき度Lv'+blv+' ':''}${gd?'神の血を継いだ！ ':''}${mut>=0?'突然変異！ ':''}性格：${PERS[child.pers].n}${found.length?`／図鑑に新登録 ${found.length}種`:''}</span></div><div class="tap">タップで続ける</div>`;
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

// ---------- 研究所：研究ポイント（累計=ランク用、使った分は ea_spent に記録。ランクは下がらない） ----------
function pts(){return Math.max(0,xp()-lsGet('ea_spent',0));}
function spend(n){if(pts()<n)return false;lsSet('ea_spent',lsGet('ea_spent',0)+n);return true;}
function cntAdd(k){const c=lsGet('ea_cnt',{});c[k]=(c[k]||0)+1;lsSet('ea_cnt',c);}
const LAB=[
  {id:'breed',n:'交配ラボ',d:'交配できる回数が1日+1回',cost:[150,400]},
  {id:'gene',n:'遺伝子研究室',d:'交配で強い子が生まれやすい（優性遺伝+10%・突然変異+5%）',cost:[120,300,600]},
  {id:'obs',n:'進化観測装置',d:'育成中の「選び直し」が+1回',cost:[150,400]},
  {id:'care',n:'飼育室',d:'お世話でなつく量が+50%',cost:[100,300]},
  {id:'arena',n:'訓練場',d:'同じ相手への手動挑戦が1日+1回',cost:[120,350]}];
function labLv(id){return (lsGet('ea_lab',{})[id])||0;}
function buyLab(id){const L=LAB.find(x=>x.id===id),lv=labLv(id);if(!L||lv>=L.cost.length)return;if(!spend(L.cost[lv]))return toast('研究ポイントが足りない',`あと${L.cost[lv]-pts()}ポイント`);
  const o=lsGet('ea_lab',{});o[id]=lv+1;lsSet('ea_lab',o);toast(L.n+' Lv'+(lv+1),L.d);showLab('lab');}
const SHOP_SKINS=[{id:'ocean',n:'海色',body:'#38bdf8',p:120},{id:'sakura',n:'桜色',body:'#fda4af',p:120},{id:'mint',n:'ミント',body:'#86efac',p:120},{id:'flame',n:'炎色',body:'#fb923c',p:150},{id:'shadow',n:'影色',body:'#475569',p:180},{id:'amethyst',n:'紫水晶',body:'#c4b5fd',p:200,glow:true}];
SHOP_SKINS.forEach(z=>SKINS.push({id:z.id,n:z.n,cat:'shop',body:z.body,glow:z.glow}));
const BGS=[{id:'',n:'いつもの研究所',p:0},{id:'deep',n:'深海',p:100},{id:'stars',n:'星空',p:100},{id:'sunset',n:'夕焼け',p:120},{id:'forest',n:'森の研究所',p:120},{id:'aurora',n:'オーロラ',p:200}];
function owned(){return lsGet('ea_shop',[]);}
function buyItem(id,p,tab){if(owned().includes(id))return;if(!spend(p))return toast('研究ポイントが足りない',`あと${p-pts()}ポイント`);lsSet('ea_shop',[...owned(),id]);toast('手に入れた！',tab==='bg'?'背景はこの画面で切り替えられる':'お世話の画面で着せ替えできる');if(tab==='bg')setBg(id.slice(3));else showLab(tab);}
function setBg(id){lsSet('ea_bg',id);applyBg();showLab('bg');}
function applyBg(){try{document.body.dataset.bg=lsGet('ea_bg','')||'';}catch(e){}}
const COLL=[
  {id:'h1',n:'はじめてのハーフ',d:'ハーフを1種類誕生させる',f:()=>lsGet('ea_hyb',[]).length,need:1,pt:50},
  {id:'h5',n:'ハーフ研究家',d:'ハーフを5種類誕生させる',f:()=>lsGet('ea_hyb',[]).length,need:5,pt:150,title:'ハーフ研究家'},
  {id:'h10',n:'ハーフ博士',d:'ハーフ全10種類を誕生させる',f:()=>lsGet('ea_hyb',[]).length,need:10,pt:500,title:'ハーフ博士'},
  {id:'g5',n:'五神の研究',d:'5種族すべてで神格化させる',f:()=>new Set(loadSpecs().filter(s=>s.god&&!BASES[s.base].hy).map(s=>s.base)).size,need:5,pt:300,title:'五神の研究者'},
  {id:'u1',n:'超越の瞬間',d:'超・神化した生物を持つ',f:()=>loadSpecs().filter(s=>s.god===2).length,need:1,pt:200,title:'超越者'},
  {id:'b10',n:'交配の達人',d:'交配を10回する',f:()=>lsGet('ea_cnt',{}).breed||0,need:10,pt:120,title:'交配の達人'},
  {id:'g3',n:'三代目',d:'第3世代の生物を誕生させる',f:()=>Math.max(0,...loadSpecs().map(s=>s.gen||1)),need:3,pt:100},
  {id:'m10',n:'不屈の挑戦者',d:'ランキング戦の手動挑戦で10勝する',f:()=>lsGet('ea_cnt',{}).mwin||0,need:10,pt:150,title:'不屈の挑戦者'}];
function collReady(){const got=lsGet('ea_coll',[]);return COLL.filter(c=>!got.includes(c.id)&&c.f()>=c.need);}
function claimColl(id){const c=COLL.find(x=>x.id===id),got=lsGet('ea_coll',[]);if(!c||got.includes(id)||c.f()<c.need)return;
  lsSet('ea_coll',[...got,id]);lsSet('ea_xp',xp()+c.pt);if(c.title){const tl=lsGet('ea_titles',[]);if(!tl.includes(c.title)){tl.push(c.title);lsSet('ea_titles',tl);}}
  toast('コレクション達成！',`研究ポイント+${c.pt}${c.title?'・称号「'+c.title+'」':''}`);showLab('coll');}
function showLab(tab){
  tab=tab||'lab';const P=pts(),got=lsGet('ea_coll',[]),own=owned(),bg=lsGet('ea_bg','');
  const tabs=[['lab','設備'],['coll','コレクション'+(collReady().length?`（${collReady().length}）`:'')],['skin','着せ替え'],['bg','背景']];
  let body='';
  if(tab==='lab')body=LAB.map(L=>{const lv=labLv(L.id),mx=L.cost.length,c=L.cost[lv];return `<div class="labc"><div><b>${L.n}</b> <span class="lv">Lv${lv}/${mx}</span><small>${L.d}</small></div>${lv<mx?`<button class="mini ${P>=c?'buy':''}" onclick="buyLab('${L.id}')">${c}pt</button>`:'<span class="lv">最大</span>'}</div>`;}).join('');
  if(tab==='coll')body=COLL.map(c=>{const v=Math.min(c.f(),c.need),ok=got.includes(c.id);return `<div class="labc ${ok?'done':''}"><div><b>${ok?'✔ ':''}${c.n}</b><small>${c.d}／報酬：${c.pt}pt${c.title?'・称号「'+c.title+'」':''}</small><div class="bar"><i style="width:${v/c.need*100}%"></i></div><small>${v}／${c.need}</small></div>${!ok&&v>=c.need?`<button class="mini buy" onclick="claimColl('${c.id}')">受け取る</button>`:''}</div>`;}).join('');
  if(tab==='skin')body=`<p class="note">買った色は、図鑑の生物の「お世話」画面で着せ替えできる。</p><div class="shopg">${SHOP_SKINS.map(z=>`<div class="shopi"><div class="dsv">${creatureSVG('slime',[],{skin:z.id})}</div><b>${z.n}</b>${own.includes(z.id)?'<small>持っている</small>':`<button class="mini ${P>=z.p?'buy':''}" onclick="buyItem('${z.id}',${z.p},'skin')">${z.p}pt</button>`}</div>`).join('')}</div>`;
  if(tab==='bg')body=`<p class="note">買った背景は、ゲーム全体の背景になる。</p><div class="shopg">${BGS.map(b=>{const has=!b.p||own.includes('bg_'+b.id);return `<div class="shopi"><div class="bgprev" data-bg="${b.id}"></div><b>${b.n}</b>${has?(bg===b.id?'<small>使用中</small>':`<button class="mini" onclick="setBg('${b.id}')">使う</button>`):`<button class="mini ${P>=b.p?'buy':''}" onclick="buyItem('bg_${b.id}',${b.p},'bg')">${b.p}pt</button>`}</div>`;}).join('')}</div>`;
  render(`<div class="panel"><h2>研究所</h2><div class="ptbox">使える研究ポイント<b>${P}</b><small>使っても研究ランクは下がらない</small></div>
  <div class="tabs">${tabs.map(([k,n])=>`<button class="${k===tab?'on':''}" onclick="showLab('${k}')">${n}</button>`).join('')}</div>${body}
  <button class="btn" onclick="showTitle()">タイトルへ</button></div>`);
}
applyBg();
