
// ===================== 対戦ページ（戦える場所をすべて集めた入口） =====================
function trialList(){return loadSpecs().map((s,i)=>[s,i]).filter(([s])=>s.god&&s.god!==2&&s.bond>=TRIAL.bond);}
function showArena(){
  const C=chapters(),st=storyState(),nx=C.findIndex((c,i)=>chapterOpen(i)&&!st.c.includes(c.id)),gs=Object.values(groups()),me=myKey(),w=weekNow(),sv=savedRun(),td=todayState(),T=trialList();
  const gst=g=>{const e=g.e[me];if(!e||e.s!==seasonNow())return '未出場';return '出場中'+(raidDone(e)?'　レイド挑戦済み':'　レイド未挑戦');};
  render(`<div class="panel arenap"><h2>対戦</h2>
  <section class="gsec"><h2>ストーリー</h2>${nx>=0?`<p class="note">神殿や天空都市に眠る「主」を鎮める旅。</p><button class="btn main" onclick="showChapter(${nx})">${chLabel(C[nx],nx)===C[nx].n?'':chLabel(C[nx],nx)+'　'}${esc(C[nx].n)}に挑む<small>相手：${esc(C[nx].boss)}</small></button>`:'<p class="note">すべての章を鎮めた。何度でも挑み直せる。</p>'}<button class="btn" onclick="showStory()">章の一覧</button></section>
  <section class="gsec"><h2>仲間との対戦</h2>${gs.length?`<button class="btn main" onclick="showBulk()">まとめて参加・結果を見る<small>全グループの出場、チーム戦、ドラフト、レイドを1か所で</small></button><div class="glist">${gs.map(g=>`<button class="grow" onclick="showTeam('${g.i}')"><b>${esc(g.n)}</b><small>${gst(g)}</small></button>`).join('')}</div>`:'<p class="note">グループ番号があれば、友達とランキングやチーム戦、レイドで遊べる。</p>'}<button class="btn" onclick="showTeamMenu()">グループに参加する・作る</button></section>
  <section class="gsec"><h2>今日の研究</h2><p class="note">全員が同じ土地、同じ相手に1日1回だけ挑む。今日の土地：<b>${ENVS[todayEnv(todayStr())].name}</b></p><button class="btn todayb" onclick="showToday()">${td&&td.done?'結果と順位を見る':todayRun()?'つづきから挑む':'今日の研究へ'}<small>${td&&td.done?td.s+'点':'点数で競う'}</small></button></section>
  ${T.length?`<section class="gsec"><h2>超・神化の試練</h2><p class="note">3体の番人に勝つと、必ず超・神化する。</p><div class="glist">${T.map(([s,i])=>{const l=trialLeft(s.k);return `<button class="grow pic" ${l>0?'':'disabled'} onclick="showTrial(${i})"><div class="dsv">${creatureSVG(s.base,s.evos,{mut:s.mut,god:s.god,awk:s.awk,skin:s.skin,pers:s.pers})}</div><div><b>${esc(specName(s))}</b><small>${l>0?`今日あと${l}回`:'今日はもう挑めない'}</small></div></button>`;}).join('')}</div></section>`:''}
  <section class="gsec"><h2>研究</h2><p class="note">生物を進化させながら、実戦テストと最終試験に挑む。</p>${sv?`<button class="btn" onclick="resumeRun()">つづきから<small>${esc(savedLabel(sv))}</small></button>`:'<button class="btn" onclick="newRun()">研究を始める</button>'}</section></div>`);tabBar('team');}

// ===================== まとめて参加（全グループに一度に反映し、結果も並べて見る） =====================
// 選んだ項目だけを反映する。選んでいない項目（null）は、グループごとの今の内容のまま
function raidDone(e){return e.rw===weekNow()&&e.rl===todayStr();}
function raidInfo(g){const w=weekNow(),es=Object.values(g.e).filter(x=>x.rw===w),tot=Math.round(es.reduce((s,x)=>s+(x.rd||0),0)),T=raidTarget(members(g).length),e=g.e[myKey()];return {tot,T,beat:tot>=T,mine:e&&e.rw===w?Math.round(e.rd||0):0};}
function enteredIn(g){const e=g.e[myKey()];return e&&e.s===seasonNow()?e:null;}
function bulkState(){const gs=Object.values(groups());if(!S.bk)S.bk={on:{},sp:null,t:null,d:null,raid:true,log:null,tab:gs.some(enteredIn)?'res':'join'};gs.forEach(g=>{if(S.bk.on[g.i]==null)S.bk.on[g.i]=true;});return S.bk;}
let BKC={};
function bulkRank(g){ // 順位の計算は重いので、記録が変わらないかぎり使い回す
  const ms=members(g),me=myKey(),sig=hashStr(ms.map(m=>m.key+m.code+m.x).join('|')+weekNow()+todayStr());if(BKC[g.i]&&BKC[g.i].sig===sig)return BKC[g.i];
  const pos=L=>{const i=L.findIndex(e=>e.x.key===me);return i<0?null:{r:i+1,n:L.length,w:L[i].w,l:L[i].l};},day=ms.map(x=>({x,t:dayOf(x.x)})).filter(e=>e.t).sort((a,b)=>b.t.s-a.t.s),mi=day.find(e=>e.x.key===me);
  return BKC[g.i]={sig,n:ms.length,p:pos(teamRanking(ms)),t:g.o?pos(teamTable(ms)):null,d:g.o?pos(draftTable(ms)):null,y:mi?{r:day.filter(e=>e.t.s>mi.t.s).length+1,n:day.length,s:mi.t.s}:null};}
function bulkRes(g){const R=bulkRank(g),q=raidInfo(g),e=enteredIn(g),c=(h,v,s)=>`<div><span>${h}</span>${v}<small>${s||'　'}</small></div>`,rk=(o,no)=>o?`<b class="${o.r===1?'top':''}">${o.r}位</b>`:`<b class="no">${no}</b>`,sb=o=>o?`${o.w}勝${o.l}敗`:'';
  const lg=S.bk&&S.bk.log&&S.bk.log[g.i];
  return `<section class="gsec bres"><div class="mhead"><h2>${esc(g.n)}</h2><button class="mini" onclick="showTeam('${g.i}')">開く</button></div>${lg?`<p class="newfind">${lg.map(esc).join('<br>')}</p>`:''}
  ${e?`<div class="bgrid">${c('個人',rk(R.p,'―'),sb(R.p))}${g.o?c('チーム',rk(R.t,'未参加'),sb(R.t))+c('ドラフト',rk(R.d,'未参加'),sb(R.d))+c('今日',rk(R.y,'まだ'),R.y?R.y.s+'点':''):''}${c('レイド',q.beat?'<b>討伐</b>':`<b class="${raidDone(e)?'':'no'}">${Math.min(99,Math.floor(q.tot/q.T*100))}%</b>`,raidDone(e)||q.mine?'自分'+q.mine:'未挑戦')}</div><p class="note">出場中：${esc(monName(e))}　参加${R.n}人</p>`:'<p class="note">まだ出場していない。「まとめて参加」で出場する生物を選ぶと参加できる。</p>'}</section>`;}
function bulkPic(c){return `<div class="dsv">${creatureSVG(c.base,c.evos,{mut:c.mut,god:c.god,awk:c.awk,skin:c.skin,pers:c.pers})}</div>`;}
function showBulk(synced){
  if(!playerName())return askPlayer(showBulk);const gs=Object.values(groups());if(!gs.length)return showArena();
  const b=bulkState(),a=loadSpecs(),find=k=>a.find(s=>s.k===k),y=$('#bulkp')?window.scrollY:0;
  gs.forEach(g=>{const n=rollSeason(g);dayPut(n);saveGroup(n);});const G=Object.values(groups()),sp=b.sp&&find(b.sp);if(b.sp&&!sp)b.sp=null;if(b.t&&b.t.k.some(k=>!find(k)))b.t=null;
  const w=weekNow(),tl=teamLands(w),dl=draftLands(w),D6=b.d?draftSet(w):null,on=G.filter(g=>b.on[g.i]),need=on.filter(g=>!enteredIn(g)).length,rd=on.filter(g=>(enteredIn(g)||sp)&&!raidInfo(g).beat&&!(enteredIn(g)&&raidDone(enteredIn(g)))).length;
  const any=on.length&&(sp||b.t||b.d||(b.raid&&rd));
  const item=(h,val,pick,clear,note)=>`<div class="bitem"><div class="mhead"><b>${h}</b><span>${clear?`<button class="mini" onclick="${clear}">今のままにする</button> `:''}<button class="mini" onclick="${pick}">${clear?'変える':'選ぶ'}</button></span></div>${val||`<p class="note">${note||'今のまま（グループごとの内容を変えない）'}</p>`}</div>`;
  render(`<div class="panel hpad" id="bulkp"><h2>まとめて参加・結果</h2><p class="note" id="bksync">${synced===true?'最新の結果を表示中':synced==='err'?'一部のグループは通信できなかった。電波のよい所で開き直してください。':G.some(g=>g.o)?'最新の結果を読み込み中…':''}</p>
  <div class="ttabs">${[['res','結果'],['join','まとめて参加']].map(([k,n])=>`<button class="${b.tab===k?'on':''}" onclick="S.bk.tab='${k}';showBulk(true);window.scrollTo(0,0)">${n}</button>`).join('')}</div>
  ${b.tab==='res'?`<p class="note">レイドは、グループ全体で与えたダメージの割合。</p>${G.map(bulkRes).join('')}<button class="btn main" onclick="S.bk.tab='join';showBulk(true);window.scrollTo(0,0)">まとめて参加する</button>`:`
  <h3>参加する内容</h3><p class="note">選んだものだけを、下のグループすべてに反映する。</p>
  <button class="btn" onclick="bulkAuto()">すべておまかせで選ぶ<small>戦闘力と土地の相性で決める</small></button>
  <section class="gsec">
  ${item('出場する生物',sp?`<div class="bpics one"><div>${bulkPic(sp)}<small>${esc(specName(sp))}</small></div></div>`:'','bulkPickSp()',sp?'S.bk.sp=null;showBulk(true)':'')}
  ${item('3体チーム戦',b.t?`<div class="bpics">${b.t.k.map((k,i)=>`<div>${bulkPic(find(k))}<small>${ENVS[tl[i]].name}<br>${DIRECTIVES[b.t.d[i]].name}</small></div>`).join('')}</div>`:'','bulkPickTeam()',b.t?'S.bk.t=null;showBulk(true)':'',a.length<3?'図鑑に3体以上いると参加できる':'')}
  ${item('ドラフト戦',b.d?`<div class="bpics">${b.d.p.map((n,i)=>`<div>${bulkPic(D6[n])}<small>${ENVS[dl[i]].name}<br>${DIRECTIVES[b.d.d[i]].name}</small></div>`).join('')}</div>`:'','bulkPickDraft()',b.d?'S.bk.d=null;showBulk(true)':'')}
  <label class="bitem bchk"><input type="checkbox" ${b.raid?'checked':''} onchange="S.bk.raid=this.checked;showBulk(true)"><span><b>レイドボスに挑む</b><small>${rd?`${rd}グループで挑戦できる。戦闘の画面は出さず、結果だけを出す`:'今日挑めるグループはない'}</small></span></label></section>
  <h3>反映するグループ</h3><section class="gsec">${G.map(g=>{const e=enteredIn(g);return `<label class="bitem bchk"><input type="checkbox" ${b.on[g.i]?'checked':''} onchange="S.bk.on['${g.i}']=this.checked;showBulk(true)"><span><b>${esc(g.n)}</b><small>${e?'出場中：'+esc(monName(e)):'未出場'}${g.o?`　今日の変更　チームあと${Math.max(0,teamEdits(g.i))}回　ドラフトあと${Math.max(0,draftLeft(g.i))}回`:'　リンク方式（チーム戦とドラフト戦はない）'}</small></span></label>`;}).join('')}</section>
  ${need&&!sp?`<p class="note warn">未出場のグループが${need}つある。参加するには「出場する生物」を選ぶ。</p>`:''}`}
  <button class="btn" onclick="showArena()">対戦ページへもどる</button></div>`);
  if(b.tab==='join')fixBar(`<button class="btn main" ${any?'':'disabled'} onclick="bulkGo(this)">${!on.length?'グループを選んでください':any?`${on.length}グループにまとめて参加`:'参加する内容を選んでください'}</button>`);
  if(synced){$('#app').classList.remove('in');window.scrollTo(0,y);}
  if(!synced&&G.some(g=>g.o))bulkSync(G).then(r=>{if($('#bulkp'))showBulk(r?true:'err');});}
async function bulkSync(G){let ok=true;const on=G.filter(g=>g.o);try{await fbToken();}catch(e){return false;}
  await Promise.all(on.map(g=>syncOnline(g.i).catch(()=>{ok=false;})));Object.values(groups()).forEach(g=>{const p=bulkRank(g).p;if(p)wkRank(g,p.r-1,p.n);});return ok;}
function bulkPickSp(){S.pick={sort:true,title:'全グループに出場させる生物を選ぶ（強い順）',label:'この子で出場',back:()=>showBulk(true),fn:i=>{S.pick=null;const s=loadSpecs()[i];if(s)bulkState().sp=s.k;showBulk(true);}};showZukan('mine');}
function bulkPickTeam(){if(loadSpecs().length<3)return toast('生物が足りない','チーム戦には3体必要');const t=bulkState().t;S.lu={bulk:1,id:'',k:t?t.k.slice():[null,null,null],d:t?t.d.slice():['first','first','first']};showLineup();}
function bulkPickDraft(){const t=bulkState().d;S.df={bulk:1,id:'',p:t?t.p.slice():[null,null,null],d:t?t.d.slice():['first','hold','guard'],k:0};showDraft();}
function autoTeam(){const a=loadSpecs().map(s=>({s,st:teamStats(s)})),k=[];teamLands(weekNow()).forEach(env=>{const v=x=>powerOf(x.st)*(1+envBonus(x.st,env)+(x.st.home===env?.1:0)),b=a.filter(x=>!k.includes(x.s.k)).sort((p,q)=>v(q)-v(p))[0];k.push(b.s.k);});return k;}
function bulkAuto(){const b=bulkState(),a=loadSpecs(),w=weekNow();if(!a.length)return toast('生物がいない','先に研究で1体育てよう');b.sp=a.slice().sort((p,q)=>specPow(q)-specPow(p))[0].k;
  if(a.length>=3){const k=autoTeam();b.t={k,d:k.map(x=>a.find(s=>s.k===x).dir||'first')};}
  const L=draftSet(w),used=[];draftLands(w).forEach(env=>{const v=i=>{const s=teamStats(L[i]);return powerOf(s)*(1+envBonus(s,env));};used.push(L.map((_,i)=>i).filter(i=>!used.includes(i)).sort((p,q)=>v(q)-v(p))[0]);});b.d={p:used,d:['first','hold','guard']};showBulk(true);}
function countEdit(key,id){let o=lsGet(key,{});if(o.d!==todayStr())o={d:todayStr(),g:{}};o.g[id]=(o.g[id]||0)+1;lsSet(key,o);}
function raidSim(e){const c=decodeCreature(e.c),bo=raidBoss(weekNow());return simulate(withHome(buildStats(c.base,c.evos,c.mut,c.god,c.bond,c.pers,c.awk),c),oppStats({opp:bo,raidBoss:true}),bo.env,hashStr(myKey()+todayStr()+weekNow()),c.dir,bo.dir);}
async function bulkGo(btn){const b=bulkState(),a=loadSpecs(),me=myKey(),w=weekNow(),sp=b.sp&&a.find(s=>s.k===b.sp),log={},dm={};let up=null;btn.disabled=true;btn.textContent='参加しています…';
  Object.values(groups()).filter(g=>b.on[g.i]).forEach(g0=>{const g=rollSeason(g0),L=log[g.i]=[];let e=enteredIn(g);
    if(sp){const c=entryCode(sp);if(!e||e.c!==c){e=putEntry(g,sp);addDiary(sp.k,g.n+'で仲間との対戦に出場した');L.push('出場：'+specName(sp));}else L.push('出場：変更なし');}
    if(!e){L.push('未出場のため参加していない');return;}
    if(g.o&&b.t){const seg=teamCode(b.t.k.map(k=>a.find(s=>s.k===k)),b.t.d);if(teamSeg(e.x)===seg)L.push('チーム戦：変更なし');else if(teamEdits(g.i)<=0)L.push('チーム戦：今日はもう変えられない');else{e.x=setSeg(e.x,seg);countEdit('ea_teamd',g.i);L.push('チーム戦：配置を決めた');}}
    if(g.o&&b.d){const seg=draftCode(b.d.p,b.d.d);if(draftSeg(e.x)===seg)L.push('ドラフト戦：変更なし');else if(draftLeft(g.i)<=0)L.push('ドラフト戦：今日はもう変えられない');else{e.x=setSeg(e.x,seg);countEdit('ea_draftd',g.i);L.push('ドラフト戦：3体を決めた');}}
    if(b.raid){if(raidInfo(g).beat)L.push('レイド：討伐済み');else if(raidDone(e))L.push('レイド：今日は挑戦済み');else{const r=raidSim(e),d=Math.round(r.st[0].dealt);e.rd=(e.rw===w?e.rd||0:0)+d;e.rw=w;e.rl=todayStr();L.push('レイド：'+d+'ダメージ');
      const s=a.find(z=>entryCode(z)===e.c)||a.find(z=>specName(z)===e.m);if(s){dm[s.k]=(dm[s.k]||0)+d;addAff(s.k,'battle');if(r.awaken[0]&&r.final[0]>0)up=s.k;}}}
    e.u=Math.max(Date.now(),(e.u||0)+1000);saveGroup(g);if(!g.o)L.push('リンク方式なので、グループを開いて最新のリンクを送る');});
  Object.entries(dm).forEach(([k,d])=>addDiary(k,`レイドボス${raidBoss(w).name}に合計${d}ダメージ`));
  const ok=await bulkSync(Object.values(groups()).filter(g=>b.on[g.i]));if(!ok)Object.keys(log).forEach(i=>{if(groups()[i]&&groups()[i].o)log[i].push('通信できなかった。開き直すと自動で送る');});
  S.bk={on:b.on,sp:null,t:null,d:null,raid:true,log,tab:'res'};if($('#bulkp')){showBulk(ok?true:'err');window.scrollTo(0,0);toast('まとめて参加した','グループごとの結果を表示した');}
  if(up)specUpgrade(up);}
