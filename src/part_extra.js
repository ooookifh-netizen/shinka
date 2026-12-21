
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
  ${od?`<div class="odds"><b>この2体の交配</b><span>親の強さ ${'★'.repeat(1+Math.round(od.q*4))}${'☆'.repeat(4-Math.round(od.q*4))}</span><span>優性遺伝（何通りかの中から一番強い子が生まれる）${Math.round(od.dom*100)}%</span><span>突然変異 ${Math.round(od.mut*100)}%</span><span>血統（生まれつきのなつき度）Lv${Math.round(od.q*4)}</span>${a[sel[0]].god&&a[sel[1]].god?`<span>神の血 ${Math.round((0.1+0.2*od.q)*100)}%</span>`:''}${BASES[a[sel[0]].base].hy&&BASES[a[sel[1]].base].hy&&!BASES[a[sel[0]].base].ph&&!BASES[a[sel[1]].base].ph?`<span>幻の種族 ${3+2*labLv('gene')}%</span>`:''}${od.hyb?`<span>ハーフ誕生（${esc(BASES[hybridOf(a[sel[0]].base,a[sel[1]].base)].name)}）${Math.round(od.hyb*100)}%</span>`:''}</div>`:''}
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
  const snap=P=>({k:P.k,n:specName(P),env:P.env,base:P.base,evos:P.evos,mut:P.mut,god:P.god,awk:P.awk,skin:P.skin,pers:P.pers,ps:(P.ps||[]).map(q=>({k:q.k,n:q.n,base:q.base,evos:q.evos,mut:q.mut,god:q.god,awk:q.awk,skin:q.skin,pers:q.pers}))});
  const mut=Math.random()<od.mut?4:-1;
  const hy=hybridOf(A.base,B.base),isH=hy&&R()<od.hyb;
  const bothH=BASES[A.base].hy&&BASES[B.base].hy&&!BASES[A.base].ph&&!BASES[B.base].ph,isP=bothH&&R()<0.03+0.02*labLv('gene');
  const base=isP?PHANTOMS[Math.floor(R()*PHANTOMS.length)].id:isH?hy:(Math.random()<.5?A.base:B.base);
  const gd=((A.god&&B.god&&R()<0.1+0.2*od.q)||(R()<0.03*od.q))?1:false;
  const blv=Math.round(od.q*4),aff0=blv?BOND_T[blv-1]:5;
  const child={k:Date.now().toString(36),base,evos,mut,env:A.env,dir:A.dir,custom:'',fav:false,win:false,god:gd,pers:Math.floor(Math.random()*PERS.length),aff:aff0,gen:Math.max(A.gen||1,B.gen||1)+1,parents:specName(A)+'×'+specName(B),pk:[A.k,B.k],ps:[snap(A),snap(B)],src,date:todayStr(),diary:[{d:todayStr(),t:`${specName(A)}と${specName(B)}の子として誕生`}]};
  const raw=lsGet('ea_spec',[]);raw.unshift(child);lsSet('ea_spec',raw);
  const bu=breedUsed()+1;lsSet('ea_breedn',{d:todayStr(),n:bu});if(bu>=breedLimit())lsSet('ea_breed',todayStr());cntAdd('breed');reqAdd('breed');
  if(isP){const pl=lsGet('ea_phm',[]);if(!pl.includes(base)){pl.push(base);lsSet('ea_phm',pl);}}
  if(isH){const hl=lsGet('ea_hyb',[]);if(!hl.includes(base)){hl.push(base);lsSet('ea_hyb',hl);}}
  addDiary(A.k,specName(child)+'が生まれた');addDiary(B.k,specName(child)+'が生まれた');
  const dex=loadDex();const found=[];dexIds(base,evos,mut,null,false,false).forEach(id=>{if(!dex[id]){found.push(id);dex[id]={c:0,w:0,base,evos,mut};}dex[id].c++;});saveDex(dex);setTimeout(checkAch,4200);
  const ov=document.createElement('div');ov.className='ovl special';ov.style.setProperty('--c','#f9a8d4');
  ov.innerHTML=`<div class="ring"></div><div class="osv old egg"><svg viewBox="0 0 200 200"><ellipse cx="100" cy="110" rx="52" ry="66" fill="#fdf2f8" stroke="#f9a8d4" stroke-width="4"/><path d="M60 100 q20 12 40 0 t40 0" stroke="#f9a8d4" stroke-width="4" fill="none"/></svg></div><div class="osv new">${creatureSVG(base,evos,{mut,god:gd,mood:'happy'})}</div>
  <div class="otxt"><small>${isP?'幻の種族、誕生――！':isH?'ハーフ誕生！':'誕生'}</small><b>${esc(specName(child))}</b><span>${gA||gB?'優性遺伝！ ':''}${blv?'血統なつき度Lv'+blv+' ':''}${gd?'神の血を継いだ！ ':''}${mut>=0?'突然変異！ ':''}性格：${PERS[child.pers].n}${found.length?`／図鑑に新登録 ${found.length}種`:''}</span></div><div class="tap">タップで続ける</div>`;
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
  tab=tab||'req';const P=pts(),got=lsGet('ea_coll',[]),own=owned(),bg=lsGet('ea_bg','');
  const tabs=[['req','依頼'+(reqReady().length?`（${reqReady().length}）`:'')],['lab','設備'],['coll','コレクション'+(collReady().length?`（${collReady().length}）`:'')],['skin','着せ替え'],['bg','背景']];
  let body='';
  if(tab==='req')body=reqBody();
  if(tab==='lab')body=LAB.map(L=>{const lv=labLv(L.id),mx=L.cost.length,c=L.cost[lv];return `<div class="labc"><div><b>${L.n}</b> <span class="lv">Lv${lv}/${mx}</span><small>${L.d}</small></div>${lv<mx?`<button class="mini ${P>=c?'buy':''}" onclick="buyLab('${L.id}')">${c}pt</button>`:'<span class="lv">最大</span>'}</div>`;}).join('');
  if(tab==='coll')body=COLL.map(c=>{const v=Math.min(c.f(),c.need),ok=got.includes(c.id);return `<div class="labc ${ok?'done':''}"><div><b>${ok?'✔ ':''}${c.n}</b><small>${c.d}／報酬：${c.pt}pt${c.title?'・称号「'+c.title+'」':''}</small><div class="bar"><i style="width:${v/c.need*100}%"></i></div><small>${v}／${c.need}</small></div>${!ok&&v>=c.need?`<button class="mini buy" onclick="claimColl('${c.id}')">受け取る</button>`:''}</div>`;}).join('');
  if(tab==='skin')body=`<p class="note">買った色は、図鑑の生物の「お世話」画面で着せ替えできる。</p><div class="shopg">${SHOP_SKINS.map(z=>`<div class="shopi"><div class="dsv">${creatureSVG('slime',[],{skin:z.id})}</div><b>${z.n}</b>${own.includes(z.id)?'<small>持っている</small>':`<button class="mini ${P>=z.p?'buy':''}" onclick="buyItem('${z.id}',${z.p},'skin')">${z.p}pt</button>`}</div>`).join('')}</div>`;
  if(tab==='bg')body=`<p class="note">買った背景は、ゲーム全体の背景になる。</p><div class="shopg">${BGS.map(b=>{const has=!b.p||own.includes('bg_'+b.id);return `<div class="shopi"><div class="bgprev" data-bg="${b.id}"></div><b>${b.n}</b>${has?(bg===b.id?'<small>使用中</small>':`<button class="mini" onclick="setBg('${b.id}')">使う</button>`):`<button class="mini ${P>=b.p?'buy':''}" onclick="buyItem('bg_${b.id}',${b.p},'bg')">${b.p}pt</button>`}</div>`;}).join('')}</div>`;
  render(`<div class="panel"><h2>研究所</h2><div class="ptbox">使える研究ポイント<b>${P}</b><small>使っても研究ランクは下がらない</small></div>
  <div class="tabs">${tabs.map(([k,n])=>`<button class="${k===tab?'on':''}" onclick="showLab('${k}')">${n}</button>`).join('')}</div>${body}
  <button class="btn" onclick="showTitle()">タイトルへ</button></div>`);
}
applyBg();

// ===================== ストーリー「日ノ本しんか録」 =====================
const REGIONS=[
 {id:'hokkaido',n:'北海道',env:'glacier',el:'ice',base:'shell',boss:'氷海ノ大鯨',places:['石狩','十勝','知床','釧路','大雪','函館'],
  intro:'最北の地。凍てつく海の底で、眠れる主「氷海ノ大鯨」が悪夢にうなされ、流氷を荒れ狂わせている。鎮めなければ、北の海は春を忘れてしまう。',
  clear:'大鯨は静かに目を閉じ、流氷はゆっくりとほどけていった。去り際、主の声が響く。「人の子よ……まだ我らを覚えていたか」'},
 {id:'tohoku',n:'東北',env:'forest',el:'regen',base:'puff',boss:'奥羽ノ森翁',places:['奥羽','陸奥','出羽','蔵王','磐梯','八甲田'],
  intro:'奥羽の山々では、木々が人里へ向かって伸び続けている。森の主「奥羽ノ森翁」は、忘れられた怒りで山を閉ざそうとしていた。',
  clear:'森翁は枝をおろし、山道に光が差した。「実りを分け合った日々を、お前たちはもう一度思い出せるか」'},
 {id:'kanto',n:'関東',env:'storm',el:'eye',base:'draco',boss:'武蔵ノ雷皇',places:['武蔵','相模','秩父','房総','日光','筑波'],
  intro:'人の灯りが最も多い地。だがその空には、星を呑むほどの雷雲が渦巻く。主「武蔵ノ雷皇」は、灯りの数ほど増えた人の“無関心”に怒っている。',
  clear:'雷雲が割れ、夜空に星が戻った。雷皇は言う。「灯りの下にいても、空を見上げる者がいるなら……まだ間に合う」'},
 {id:'chubu',n:'中部',env:'volcano',el:'crystal',base:'draco',boss:'富士ノ岩竜',places:['富士','信濃','飛騨','越後','木曽','立山'],
  intro:'日ノ本の背骨たる山々が震えている。霊峰の主「富士ノ岩竜」は、眠りの中で大地を揺らし、自分の居場所を探していた。',
  clear:'揺れが収まり、雲の上に白い頂が見えた。「我を見上げ、手を合わせる者がいる限り、この背骨は折れぬ」'},
 {id:'kinki',n:'近畿',env:'forest',el:'light',base:'puff',boss:'熊野ノ八咫光',places:['吉野','熊野','比叡','大和','浪速','伊勢'],
  intro:'古い祈りの地。熊野の森で、道を照らす主「熊野ノ八咫光」が光を失い、旅人を迷わせている。',
  clear:'三本足の光が、再び森の道を示した。「迷うのは悪いことではない。道を探すのをやめることが、闇なのだ」'},
 {id:'chugoku',n:'中国',env:'forest',el:'poison',base:'draco',boss:'出雲ノ夜大蛇',places:['出雲','吉備','大山','石見','隠岐','周防'],
  intro:'神々が集うはずの出雲に、誰も来なくなって久しい。孤独に呑まれた主「出雲ノ夜大蛇」は、八つの首で夜を広げ続けている。',
  clear:'大蛇の首が一つ、また一つと垂れ、夜明けが来た。「……待っていたのだ。誰かが会いに来るのを」'},
 {id:'shikoku',n:'四国',env:'abyss',el:'regen',base:'slime',boss:'四万十ノ翠亀',places:['土佐','阿波','讃岐','伊予','石鎚','四万十'],
  intro:'清流の地。主「四万十ノ翠亀」は濁っていく川を嘆き、甲羅に閉じこもって流れそのものを止めてしまった。',
  clear:'翠亀が首を伸ばすと、川は再び海へ向かって歌いはじめた。「流れは人と同じ。止まれば濁り、動けば澄む」'},
 {id:'kyushu',n:'九州・沖縄',env:'volcano',el:'fire',base:'beast',boss:'阿蘇ノ炎獅子',places:['阿蘇','霧島','桜島','高千穂','琉球','屋久島'],
  intro:'火の国。阿蘇の大釜で、主「阿蘇ノ炎獅子」が吠え続けている。それは怒りではなく、誰にも届かなかった警告の叫びだった。',
  clear:'炎獅子の咆哮が静まり、火山は穏やかな煙だけを吐いた。「よく来た。南の果てまで、お前の歩みは届いた」'}];
const TAKAMA={id:'takama',n:'高天原',env:'moon',base:'draco',boss:'禍ツ大神',
  intro:'八つの地に主が戻ったとき、空に階（きざはし）が現れた。その先、高天原に待っていたのは「禍ツ大神（まがつおおかみ）」。人が積み重ねてきた「どうせ誰かがやる」という諦めの塊だった。主たちを眠らせた本当の原因は、これだ。',
  clear:'禍ツ大神が崩れたあと、そこに一柱の小さな神が残った。それは君が育てた生物の姿をしていた。\n「主たちが眠ったのは、人が神に頼りきり、自分で土地を守ることをやめたからだ。だから新しい神は、人と並んで歩く神でなければならない」\nこうして日ノ本に、人と共に歩む最初の神、大御神が生まれた。君はその相棒として、これからも研究を続けていく。'};
const PROLOGUE='かつて日ノ本の各地には、土地を守る神「主（ぬし）」がいた。主の力の源は、人が土地に向ける想い。祈りや感謝、そこで生きる暮らしそのものだった。\nけれど人は便利さの中で土地を顧みなくなり、主たちは力を失って長い眠りについた。主のいない土地では地脈が乱れ、火山が鳴り、森は霧に沈み、季節外れの嵐が吹き荒れている。\n眠りの中で、主の力は小さな欠片となり、各地で生き物の姿をとって生まれ落ちた。それが「しんか生物」。欠片は自分の力だけでは神へ還れない。人と心を通わせ（なつき度）、土地の力を取り込んで（進化・属性）、初めて神に至る。\n君は、しんか研究所の研究者。主を眠らせたのが人ならば、起こせるのもまた人だけだ。';
const REG_BY_ENV={glacier:['hokkaido','tohoku'],forest:['kinki','chugoku'],storm:['kanto'],volcano:['kyushu','chubu'],abyss:['shikoku']};
const GOD_T={fire:'炎皇',ice:'水命',regen:'森主',crystal:'岩王',eye:'星皇',light:'天照',poison:'月詠'};
function regionOf(sp){const c=REG_BY_ENV[sp.env]||REGIONS.map(r=>r.id);const id=c[hashStr(String(sp.k||''))%c.length];return REGIONS.find(r=>r.id===id);}
function placeOf(sp){const R=regionOf(sp);return R.places[hashStr(String(sp.k||'')+'p')%R.places.length];}
function godTitle(sp){return GOD_T[elemsOf(sp.evos)[0]]||'守神';}
function storyState(){return lsGet('ea_story',{c:[],g:{}});}
function chapters(){return [...REGIONS,TAKAMA];}
function chapterOpen(i){const st=storyState();return i===0||st.c.includes(chapters()[i-1].id)&&(i<8||REGIONS.every(r=>st.c.includes(r.id)));}
function storyBoss(ch,i){const tr=['armor','claw','horn','speed','wing','thunder','sonic'];const rg=mulberry32(hashStr(ch.id));
  const evos=ch.id==='takama'?['light','poison','eye','thunder','wing']:[ch.el,...Array.from({length:4},()=>tr[Math.floor(rg()*tr.length)])];
  return {base:ch.base,evos,mut:-1,god:ch.id==='takama'?2:i>=4?1:0,bond:ch.id==='takama'?8:i,pers:0,dir:'endure',env:ch.env==='moon'?'storm':ch.env,name:(ch.id==='takama'?'':'荒ぶる')+ch.boss};}
function showStory(){
  const st=storyState(),C=chapters();
  render(`<div class="panel"><h2>日ノ本しんか録</h2>
  <details class="fold" ${st.c.length?'':'open'}><summary>序章：眠れる主たち</summary><p class="story-t">${esc(PROLOGUE).replace(/\n/g,'<br>')}</p></details>
  <div class="chaps">${C.map((ch,i)=>{const open=chapterOpen(i),done=st.c.includes(ch.id),god=st.g[ch.id];
    return `<button class="chap ${done?'done':''}" ${open?`onclick="showChapter(${i})"`:'disabled'}><span>${i<8?'第'+(i+1)+'章':'終章'}</span><b>${open?ch.n:'？？？'}</b><small>${!open?'前の章を鎮めると開く':done?(god?'主：'+esc(god):'鎮めた／主の座は空席'):'荒ぶる主：'+ch.boss}</small></button>`;}).join('')}</div>
  <button class="btn" onclick="showTitle()">タイトルへ</button></div>`);
}
function showChapter(i){
  const ch=chapters()[i],st=storyState(),done=st.c.includes(ch.id),b=storyBoss(ch,i);
  render(`<div class="panel"><h2>${i<8?'第'+(i+1)+'章':'終章'}　${ch.n}</h2>
  <div class="csv sm">${creatureSVG(b.base,b.evos,{god:b.god,cls:'flip',mood:'angry'})}</div><p class="note" style="text-align:center"><b>${esc(b.name)}</b>（属性：${elemsOf(b.evos).map(e=>EL_NAME[e]).join('・')}）</p>
  <p class="story-t">${esc(ch.intro)}</p>${done?`<details class="fold"><summary>鎮めたあとの物語</summary><p class="story-t">${esc(ch.clear).replace(/\n/g,'<br>')}</p></details>`:''}
  <p class="note">${i<8?'神格化した生物で勝つと、その子がこの地方の新しい「主」として祀られる。':'八つの主を束ねる最後の戦い。'}</p>
  <button class="btn main" onclick="storyPick(${i})">${done?'もう一度挑む':'荒ぶる主に挑む'}</button><button class="btn" onclick="showStory()">章の一覧へ</button></div>`);
}
function storyPick(i){S.pick={sort:true,title:'荒ぶる主に挑む生物を選ぶ（強い順）',label:'この子で挑む',back:()=>showChapter(i),fn:k=>{S.pick=null;storyMode(i,k);}};showZukan('mine');}
function storyMode(i,k){const ch=chapters()[i],sp=loadSpecs()[k];if(!sp)return showChapter(i);
  render(`<div class="panel"><h2>${esc(specName(sp))}で挑む</h2><p class="note">相手：${esc(storyBoss(ch,i).name)}</p>
  <button class="btn main" onclick="storyFight(${i},${k},true)">手動（コマンド）で戦う<small style="display:block;font-size:12px;font-weight:400">攻撃・防御・必殺技と作戦を自分で選ぶ。途中でオートやスキップもできる</small></button>
  <button class="btn" onclick="storyFight(${i},${k},false)">オートで戦う</button><button class="btn" onclick="showChapter(${i})">やめる</button></div>`);}
function storyFight(i,k,manual){
  sndInit();const ch=chapters()[i],sp=loadSpecs()[k];if(!sp)return showChapter(i);const b=storyBoss(ch,i),seed=(Math.random()*4294967296)>>>0;
  if(manual){const mult=[0.55,0.78,1.31,0.68,0.81,1.28,0.96,1.13,0.57][i],A=buildStats(sp.base,sp.evos,sp.mut,sp.god,sp.bond,sp.pers,sp.awk),B=buildStats(b.base,b.evos,b.mut,b.god,b.bond,b.pers,b.awk);B.hp=Math.round(B.hp*mult);B.atk*=1+(mult-1)/2;
    mbBegin(Object.assign({},sp,{dir:sp.dir||'first'}),b,A,B,b.env,true,specName(sp),b.name,{onEnd:()=>{const M=S.mb;if(M.ended)return;M.ended=true;storyEnd(i,k,M.res.winner===0);}});return;}
  S.run={seed,rng:mulberry32(seed),base:sp.base,evos:sp.evos.slice(),mut:sp.mut,god:sp.god,awk:sp.awk,bond:sp.bond,pers:sp.pers,skin:sp.skin,lim:sp.lim,step:STEPS.length-1,rerolls:0,log:[],replay:true,myName:specName(sp)};
  S.run.cur={env:b.env,opp:b,boss:true,chal:true,storyBoss:[0.55,0.78,1.31,0.68,0.81,1.28,0.96,1.13,0.57][i],oName:b.name};
  S.onEnd=()=>storyEnd(i,k,S.run.cur.res.winner===0);startBattle(sp.dir||'first',seed);
}
function storyEnd(i,k,win){
  const ch=chapters()[i],st=storyState(),sp=loadSpecs()[k],first=win&&!st.c.includes(ch.id);let extra='';
  if(win)reqAdd('story');
  if(win){if(first){st.c.push(ch.id);lsSet('ea_xp',xp()+(i<8?100:300));extra+=`研究ポイント+${i<8?100:300}。`;const tl=lsGet('ea_titles',[]);const t=i<8?ch.n+'を鎮めし者':'大御神の相棒';if(!tl.includes(t)){tl.push(t);lsSet('ea_titles',tl);}extra+=`称号「${t}」。`;}
    if(i<8&&sp&&sp.god){st.g[ch.id]=specName(sp);extra+=`${specName(sp)}が${ch.n}の主として祀られた。`;addDiary(sp.k,ch.n+'の主として祀られた');}
    lsSet('ea_story',st);}
  render(`<div class="panel res"><div class="big ${win?'win':'lose'}">${win?'鎮めた！':'押し返された…'}</div>
  ${win?`<p class="story-t">${esc(ch.clear).replace(/\n/g,'<br>')}</p><p class="note">${esc(extra)}</p>`:'<p class="note">育てた生物を強くして、もう一度挑もう。相性の良い属性で挑むと有利。</p>'}
  <button class="btn main" onclick="showStory()">章の一覧へ</button><button class="btn" onclick="showTitle()">タイトルへ</button></div>`);
}

// ===================== 幻の種族（ハーフどうしの交配で、ごくまれに） =====================
const PHANTOMS=[{id:'p_kirin',name:'麒麟',hy:['beast','draco'],c:'#fde68a'},{id:'p_houou',name:'鳳凰',hy:['puff','draco'],c:'#fb7185'},{id:'p_mizuchi',name:'蛟',hy:['slime','draco'],c:'#67e8f9'}];
(()=>{const K=Object.keys(BASES),avg=k=>K.reduce((a,b)=>a+BASES[b][k],0)/K.length;PHANTOMS.forEach(p=>{Object.defineProperty(BASES,p.id,{enumerable:false,value:{name:p.name,hp:Math.round(avg('hp')*1.12),atk:Math.round(avg('atk')*1.12*10)/10,def:Math.round(avg('def')*1.12*10)/10,spd:Math.round(avg('spd')*1.12*10)/10,reg:Math.round(avg('reg')*1.12*10)/10,c:p.c,hy:p.hy,ph:true,innate:'幻の種族：二つの種族の固有能力を7割ずつ持つ',role:'あらゆる戦い方'}});HKEYS.push(p.id);});})();
COLL.push({id:'p1',n:'幻を見た者',d:'幻の種族を誕生させる（ハーフどうしの交配で、ごくまれに）',f:()=>lsGet('ea_phm',[]).length,need:1,pt:300,title:'幻を見た者'},
  {id:'p3',n:'幻獣博士',d:'幻の種族を3種すべて誕生させる',f:()=>lsGet('ea_phm',[]).length,need:3,pt:800,title:'幻獣博士'},
  {id:'s8',n:'八つの主',d:'ストーリーで8地方すべてを鎮める',f:()=>storyState().c.filter(c=>c!=='takama').length,need:8,pt:300});

// ===================== ログインボーナス =====================
function dayStr(off){const t=new Date(Date.now()+off*864e5);return t.getFullYear()+String(t.getMonth()+1).padStart(2,'0')+String(t.getDate()).padStart(2,'0');}
function checkLogin(){const o=lsGet('ea_login',{}),d=todayStr();if(o.d===d)return;
  const n=o.d===dayStr(-1)?(o.n||0)+1:1,gain=10+5*Math.min(6,n-1);lsSet('ea_login',{d,n});lsSet('ea_xp',xp()+gain);
  let extra='';if(n%7===0&&!owned().includes('nanairo')){lsSet('ea_shop',[...owned(),'nanairo']);extra='・7日連続！限定の色「七彩」';}
  setTimeout(()=>toast(`ログインボーナス ${n}日目`,`研究ポイント+${gain}${extra}`),600);}
SKINS.push({id:'nanairo',n:'七彩',cat:'login',body:'#f0abfc',glow:true});

// ===================== 研究所の依頼（毎日3件） =====================
const REQ_POOL=[
  ...EL_COMMON.map(e=>({id:'el_'+e,t:`${EL_NAME[e]}属性の生物で最終試験に合格`,k:'win_'+e,need:1,pt:40})),
  {id:'win2',t:'最終試験に2回合格する',k:'win',need:2,pt:30},{id:'pow',t:'戦闘力450以上の生物を育てる',k:'pow450',need:1,pt:40},
  {id:'breed',t:'交配を1回する',k:'breed',need:1,pt:25},{id:'care',t:'お世話を3回する',k:'care',need:3,pt:20},
  {id:'mwin',t:'仲間への手動挑戦で1勝する',k:'mwin',need:1,pt:30},{id:'story',t:'ストーリーで荒ぶる主に勝つ',k:'story',need:1,pt:40},{id:'daily',t:'デイリー挑戦で合格する',k:'dailywin',need:1,pt:30}];
function reqToday(){const rg=mulberry32(+todayStr()*13+7),p=REQ_POOL.slice(),o=[];while(o.length<3){o.push(p.splice(Math.floor(rg()*p.length),1)[0]);}return o;}
function reqState(){const o=lsGet('ea_req',{});return o.d===todayStr()?o:{d:todayStr(),p:{},got:[]};}
function reqAdd(k,n){const o=reqState();o.p[k]=(o.p[k]||0)+(n||1);lsSet('ea_req',o);const r=reqToday().find(q=>q.k===k&&!o.got.includes(q.id)&&o.p[k]===q.need);if(r)setTimeout(()=>toast('依頼達成！',r.t+'（研究所で受け取れる）'),1200);}
function reqReady(){const o=reqState();return reqToday().filter(q=>!o.got.includes(q.id)&&(o.p[q.k]||0)>=q.need);}
function claimReq(id){const o=reqState(),q=reqToday().find(x=>x.id===id);if(!q||o.got.includes(id)||(o.p[q.k]||0)<q.need)return;o.got.push(id);lsSet('ea_req',o);lsSet('ea_xp',xp()+q.pt);toast('依頼の報酬',`研究ポイント+${q.pt}`);showLab('req');}
function reqBody(){const o=reqState();return `<p class="note">毎日3件の依頼が届く（日付が変わると入れ替わる）。</p>`+reqToday().map(q=>{const v=Math.min(o.p[q.k]||0,q.need),ok=o.got.includes(q.id);return `<div class="labc ${ok?'done':''}"><div><b>${ok?'✔ ':''}${q.t}</b><small>報酬：${q.pt}pt</small><div class="bar"><i style="width:${v/q.need*100}%"></i></div><small>${v}／${q.need}</small></div>${!ok&&v>=q.need?`<button class="mini buy" onclick="claimReq('${q.id}')">受け取る</button>`:''}</div>`;}).join('');}
