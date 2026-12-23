
// ===================== 3体チーム戦（オンラインのグループ） =====================
// 編成は出場の記録の x 欄に「T~コード~コード~コード~週」で入れる（Firebaseのルールは変えずに済む。古い版は読み飛ばす）
const TEAM_EDITS=2;
function teamLands(w){const r=mulberry32((w||1)*7919+13),a=ENV5.slice();for(let i=4;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,3);}
function teamSeg(x){return String(x||'').split(';').find(s=>/^T~/.test(s)&&s.split('~').length===5)||'';}
function withTeam(chal,seg){const rs=String(chal||'').split(';').filter(s=>s&&!/^[TDR]~/.test(s));let o;do{o=[seg,...rs].filter(Boolean).join(';');}while(o.length>8000&&rs.shift());return o;}
function teamOf(x){const p=teamSeg(x).split('~');if(p.length!==5)return null;const c=p.slice(1,4),d=c.map(decodeCreature);return d.every(Boolean)?{c,d}:null;}
function teamStats(d){return withHome(buildStats(d.base,d.evos,d.mut,d.god,d.bond,d.pers,d.awk),d);}
function teamDuel(a,b,lands){return lands.map((env,i)=>simulate(teamStats(a.d[i]),teamStats(b.d[i]),env,hashStr(a.c[i]+'|'+b.c[i]+'|'+env),a.d[i].dir,b.d[i].dir).winner===0);}
function teamTable(ms){const L=ms.map(x=>({x,t:teamOf(x.x),w:0,l:0,p:0,vs:{}})).filter(e=>e.t),lands=teamLands(weekNow());
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const r=teamDuel(L[i].t,L[j].t,lands),n=r.filter(Boolean).length,win=n>=2;L[i].p+=n;L[j].p+=3-n;L[win?i:j].w++;L[win?j:i].l++;L[i].vs[L[j].x.key]=r;L[j].vs[L[i].x.key]=r.map(v=>!v);}
  return L.sort((p,q)=>q.w-p.w||q.p-p.p);}
function teamEdits(id){const o=lsGet('ea_teamd',{});return TEAM_EDITS-(o.d===todayStr()&&o.g?o.g[id]||0:0);}
function landRow(env,inner){return `<div class="land" style="--c:${ENVS[env].c}">${inner}</div>`;}
function teamBlock(g,ms,mine){
  if(!g.o)return '';const me=myKey(),lands=teamLands(weekNow()),L=teamTable(ms),my=L.find(e=>e.x.key===me);
  return `<section class="gsec"><h2>3体チーム戦</h2><p class="note">3つの土地に1体ずつ置いて全員と戦い、<b>2つの土地で勝てば勝ち</b>。相手の配置は見えない。土地は毎週変わる。</p>
  <p class="sline">今週の土地：${lands.map(e=>`<b style="color:${ENVS[e].c}">${ENVS[e].name}</b>`).join('・')}</p>
  ${L.map((e,i)=>{const r=my&&my.vs[e.x.key];return `<div class="trk ${e===my?'me':''}"><span class="no n${i+1}">${i+1}</span><div><b>${esc(e.x.player)}</b><small>${e===my?'あなたのチーム':'配置はひみつ'}</small></div><span class="vsr">${r?r.map(v=>v?'<span class="o">○</span>':'<span class="x">×</span>').join(''):''}</span><span class="wl">${e.w}勝${e.l}敗<small>土地${e.p}勝</small></span></div>`;}).join('')||'<p class="note">まだ誰もチームを組んでいない。</p>'}
  ${my&&L.length>1?'<p class="note">○×は、上の土地の順に見たあなたの勝敗。</p>':''}
  ${mine?(loadSpecs().length>=3?`<button class="btn ${my?'':'main'}" onclick="openLineup('${g.i}')">${my?'チームの配置を変える（今日あと'+Math.max(0,teamEdits(g.i))+'回）':'3体のチームを組む'}</button>`:'<p class="note">チームを組むには、図鑑に3体以上の生物が必要。</p>'):'<p class="note">下で出場する生物を選ぶと、チームも組めるようになる。</p>'}</section>`;}
function openLineup(id){const g=groups()[id],t=g&&g.e[myKey()]&&teamOf(g.e[myKey()].x),a=loadSpecs(),k=[null,null,null],d=['first','first','first'];
  if(t)t.d.forEach((c,i)=>{const s=a.find(z=>!k.includes(z.k)&&z.base===c.base&&z.evos.join()===c.evos.join()&&(z.god===2?2:z.god?1:0)===c.god);if(s)k[i]=s.k;d[i]=c.dir;});
  S.lu={id,k,d};showLineup();}
function showLineup(){const u=S.lu,a=loadSpecs(),lands=teamLands(weekNow()),left=u.bulk?TEAM_EDITS:teamEdits(u.id),full=u.k.every(k=>a.some(s=>s.k===k));
  render(`<div class="panel hpad"><h2>3体チームの配置</h2><p class="note">土地ごとに生物と作戦を決める。相手から見えるのは勝敗だけ。作戦は<b>攻め→技→守り→攻め</b>の順に強い。</p>
  <div class="lands">${lands.map((env,i)=>{const s=a.find(z=>z.k===u.k[i]),st=s&&teamStats(s),b=st?Math.round((envBonus(st,env)+(st.home===env?.1:0))*100):0;
    return landRow(env,`<div onclick="lineupPick(${i})">${s?`<div class="dsv">${creatureSVG(s.base,s.evos,{mut:s.mut,god:s.god,awk:s.awk,skin:s.skin,pers:s.pers})}</div>`:'<div class="emp">＋</div>'}</div><div><b class="ln">${ENVS[env].name}</b><small>${ENVS[env].desc}</small>${s?`<b>${esc(specName(s))}</b><small>戦闘力${powerOf(st)}${b?`・この土地で+${b}%`:''}</small>`:''}<div class="row"><button class="mini" onclick="lineupPick(${i})">${s?'生物を変える':'生物を選ぶ'}</button><select onchange="S.lu.d[${i}]=this.value">${DIR_ORDER.map(k=>`<option value="${k}" ${k===u.d[i]?'selected':''}>${DIRECTIVES[k].name}（${DIR_GN[DIR_G[k]]}）</option>`).join('')}</select></div></div>`);}).join('')}</div>
  <button class="btn" onclick="lineupAuto()">おまかせで選ぶ</button><button class="btn" onclick="${u.bulk?'showBulk(true)':`showTeam('${u.id}')`}">やめる</button><p class="note">決定できるのは、グループごとに1日${TEAM_EDITS}回まで${u.bulk?'':`（今日あと${Math.max(0,left)}回）`}。</p></div>`);
  fixBar(`<button class="btn main" ${full&&left>0?'':'disabled'} onclick="lineupSave()">${left<=0?'今日はもう変えられない（また明日）':full?'この配置で決定':'3体とも選ぼう'}</button>`);}
function lineupPick(i){S.pick={sort:true,title:ENVS[teamLands(weekNow())[i]].name+'に置く生物を選ぶ',label:'この子を置く',back:()=>showLineup(),fn:n=>{S.pick=null;const s=loadSpecs()[n],u=S.lu;if(s){const j=u.k.indexOf(s.k);if(j>=0)u.k[j]=u.k[i];u.k[i]=s.k;}showLineup();}};showZukan('mine');}
function lineupAuto(){const u=S.lu,a=loadSpecs().map(s=>({s,st:teamStats(s)})),used=[];teamLands(weekNow()).forEach((env,i)=>{const b=a.filter(x=>!used.includes(x.s.k)).sort((p,q)=>{const v=x=>powerOf(x.st)*(1+envBonus(x.st,env)+(x.st.home===env?.1:0));return v(q)-v(p);})[0];used.push(b.s.k);u.k[i]=b.s.k;});showLineup();}
function teamCode(sp,d){return 'T~'+sp.map((s,i)=>encodeCreature({win:s.win,base:s.base,evos:s.evos,dir:d[i],env:s.env,mut:s.mut,god:s.god,awk:s.awk,bond:s.bond,pers:s.pers})).join('~')+'~'+weekNow();}
function lineupSave(){if(S.lu.bulk){const q=S.lu,l=loadSpecs();if(q.k.every(k=>l.some(s=>s.k===k)))bulkState().t={k:q.k,d:q.d};return showBulk(true);}const u=S.lu,g=groups()[u.id],e=g&&g.e[myKey()],a=loadSpecs(),sp=u.k.map(k=>a.find(s=>s.k===k));if(!e||sp.some(s=>!s)||teamEdits(u.id)<=0)return showTeam(u.id);
  const seg=teamCode(sp,u.d);
  e.x=setSeg(e.x,seg);e.u=Date.now();saveGroup(g);let o=lsGet('ea_teamd',{});if(o.d!==todayStr())o={d:todayStr(),g:{}};o.g[u.id]=(o.g[u.id]||0)+1;lsSet('ea_teamd',o);showTeam(u.id,'チームの配置を決めた！');}

// ===================== 超・神化の試練 =====================
// 条件：神格種・愛着度Lv5以上。攻め・技・守りの番人と3連戦（HPは持ち越し、勝つたびに35%回復）。1日3回まで
// 番人の強さは、挑む子とその回の番人・土地・戦い方（手動／オート）に合わせて trialTune が決める。
// 基準：予告を見て有利な組の作戦を選ぶ人が、3連戦を通して約5回に1回（rate）勝てる強さ
const TRIAL={bond:5,max:3,heal:0.35,rate:0.2,top:0.12,n:240,steps:9};
function trialSim(A,B,env,seed,dir,od,man){if(!man)return simulate(A,B,env,seed,dir,od);
  // 手動の基準：満タンなら必殺技、相手の必殺技が来そうなら防御、ほかは攻撃
  const g=simGen(A,B,env,seed,dir,od,{manual:true});let r=g.next(null);while(!r.done){const f=r.value;r=g.next({k:f.sp>=100?'sp':f.fc.includes('sp')?'def':'atk',dir});}return r.value;}
function trialBoss(b,m){return oppStats({opp:b,storyBoss:m});}
function trialTune(sp,t,done){const N=TRIAL.n,p=Math.pow(TRIAL.rate,1/3),A=teamStats(sp);let hp=[1],j=0,k=0,lo=Math.log(.1),hi=Math.log(20),best=null;t.m=[];
  const adv=g=>DIR_ORDER.filter(d=>DIR_WIN[DIR_G[d]]===g);
  const step=()=>{if(S.trial!==t)return;const T0=performance.now();
    while(performance.now()-T0<30){const b=guardOpp(t,j),m=(lo+hi)/2,B=trialBoss(b,Math.exp(m)),ds=adv(t.g[j]);
      // 手動は「コマンドの基準」と「オート任せ」の、よく勝てるほうに合わせる。1つの作戦だけ飛び抜けて勝てるとき（平均より top 以上）は、その作戦に合わせて強くする
      const W=(t.man?[true,false]:[false]).map(man=>{const w=[],c=ds.map(()=>0);for(let i=0;i<N;i++){const r=trialSim(Object.assign({},A,{hpr:hp[i%hp.length]}),B,b.env,(j*7919+i*104729+13)>>>0,ds[i%ds.length],b.dir,man);if(r.winner===0){c[i%ds.length]++;w.push(Math.min(1,r.final[0]+TRIAL.heal));}}w.v=Math.max(w.length/N,Math.max(...c)*ds.length/N-TRIAL.top);return w;}).sort((x,y)=>y.v-x.v)[0];
      if(W.length)best=W;if(W.v>p)lo=m;else hi=m;
      if(++k>=TRIAL.steps){t.m.push(Math.exp((lo+hi)/2));hp=best||[1];j++;k=0;lo=Math.log(.1);hi=Math.log(20);best=null;if(j>2)return done();}}
    const e=$('#tune');if(e)e.style.width=Math.round((j*TRIAL.steps+k)/(TRIAL.steps*3)*100)+'%';setTimeout(step,0);};setTimeout(step,30);}
const GUARDS={atk:{n:'攻めの番人',base:'beast',evos:['fire','claw','horn','thunder','sonic'],dir:['first','berserk','last']},tec:{n:'技の番人',base:'puff',evos:['ice','wing','camo','sonic','claw'],dir:['hold','evade']},def:{n:'守りの番人',base:'shell',evos:['crystal','armor','horn','claw','camo'],dir:['endure','guard','counter']}};
function trialLeft(k){const o=lsGet('ea_trial',{});return TRIAL.max-(o.d===todayStr()&&o.c?o.c[k]||0:0);}
function trialBtn(sp,i){if(!sp.god||sp.god===2)return '';const ok=sp.bond>=TRIAL.bond,left=trialLeft(sp.k);
  return `<button class="btn ${ok&&left>0?'main':''}" ${ok&&left>0?'':'disabled'} onclick="showTrial(${i})">超・神化の試練に挑む<small style="display:block;font-size:12px;font-weight:400">${!ok?`愛着度Lv${TRIAL.bond}で挑める（いまLv${sp.bond||0}）`:left>0?`3体の番人に勝てば必ず超・神化（今日あと${left}回）`:'今日はもう挑めない（また明日）'}</small></button>`;}
function guardOpp(t,n){n=n==null?t.n:n;const g=GUARDS[t.g[n]];return {base:g.base,evos:g.evos,mut:-1,god:1,bond:5,pers:0,awk:false,dir:t.d[n],env:t.e[n],name:g.n};}
function showTrial(i){const sp=loadSpecs()[i];if(!sp)return showSpecs();
  render(`<div class="panel"><h2>超・神化の試練</h2><div class="csv" style="max-width:180px;margin:0 auto">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,awk:sp.awk,skin:sp.skin,pers:sp.pers})}</div><p style="text-align:center"><b>${esc(specName(sp))}</b></p>
  <p>攻め・技・守りの番人と<b>3連戦</b>。3体すべてに勝つと、必ず<b>超・神化</b>する。</p><ul><li>番人の強さは<b>挑む子の強さに合わせて変わる</b>。有利な作戦を選んで、5回に1回勝てるかどうか</li><li>減ったHPは次の戦いに持ち越す（勝つたびに最大HPの${TRIAL.heal*100}%回復）</li><li>戦うたびに、番人の予告を見て作戦を選び直せる</li><li>1回負けると終わり。1体につき1日${TRIAL.max}回まで挑める</li></ul>
  <button class="btn main" onclick="trialStart(${i},true)">手動（コマンド）で挑む<small style="display:block;font-size:12px;font-weight:400">攻撃・防御・必殺技と作戦を自分で選ぶ</small></button><button class="btn" onclick="trialStart(${i},false)">オートで挑む<small style="display:block;font-size:12px;font-weight:400">番人ごとに作戦だけ選ぶ</small></button><button class="btn" onclick="showCare(${i})">戻る</button></div>`);}
function trialStart(i,man){const sp=loadSpecs()[i];if(!sp||trialLeft(sp.k)<=0||sp.god===2||!sp.god||sp.bond<TRIAL.bond)return showCare(i);
  let o=lsGet('ea_trial',{});if(o.d!==todayStr())o={d:todayStr(),c:{}};o.c[sp.k]=(o.c[sp.k]||0)+1;lsSet('ea_trial',o);
  const sf=a=>{a=a.slice();for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]];}return a;},g=sf(['atk','tec','def']);
  const t=S.trial={k:sp.k,man:!!man,n:0,hp:1,g,d:g.map(x=>sf(GUARDS[x].dir)[0]),e:sf(ENV5).slice(0,3)};
  render(`<div class="panel res"><h2>番人が力を見定めている</h2><p class="note">${esc(specName(sp))}の強さに合わせて、番人の力が決まる。</p><div class="tunebar"><i id="tune"></i></div></div>`);trialTune(sp,t,trialPre);}
function trialPre(){const t=S.trial,i=loadSpecs().findIndex(s=>s.k===t.k),sp=loadSpecs()[i];if(!sp)return showTitle();const b=guardOpp(t),seed=(Math.random()*4294967296)>>>0;
  S.run={seed,rng:mulberry32(seed),base:sp.base,evos:sp.evos.slice(),mut:sp.mut,god:sp.god,awk:sp.awk,bond:sp.bond,pers:sp.pers,skin:sp.skin,lim:sp.lim,home:withHome({},sp).home,step:STEPS.length-1,rerolls:0,log:[],replay:true,myName:specName(sp),hpr:t.hp};
  S.run.cur={env:b.env,opp:b,boss:true,chal:true,storyBoss:t.m[t.n],oName:b.name};const A=teamStats(sp),B=oppStats(S.run.cur);
  render(`<div class="panel hpad"><h2>第${t.n+1}の番人</h2><div class="gate">${t.g.map((x,j)=>`<span class="${j<t.n?'ok':j===t.n?'now':''}">${j<t.n?'✔ ':''}${j<=t.n?GUARDS[x].n:'？？？'}</span>`).join('')}</div>
  <p class="env-note" style="--c:${ENVS[b.env].c}">環境：<b>${ENVS[b.env].name}</b>　${ENVS[b.env].desc}</p><div class="vs"><div><div class="csv sm">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,awk:sp.awk,skin:sp.skin,pers:sp.pers})}</div><b>${esc(specName(sp))}</b><small>残りHP ${Math.round(t.hp*100)}%</small></div><div class="vst">VS</div><div><div class="csv sm">${creatureSVG(b.base,b.evos,{god:1,cls:'flip'})}</div><b>${b.name}</b></div></div>
  ${foreBox(A,null,B,b.env,b.dir)}<h2>作戦を選ぶ</h2><div class="dirs">${DIR_ORDER.map(k=>`<button class="btn dir g-${DIR_G[k]}" onclick="trialDir('${k}',this)"><b>${DIRECTIVES[k].name}<i class="dg">${DIR_GN[DIR_G[k]]}</i></b><small>${DIRECTIVES[k].desc}</small></button>`).join('')}</div></div>`);
  fixBar('<button class="btn main" disabled>作戦を選ぶ</button>');}
function trialDir(k,el){document.querySelectorAll('.dirs .dir').forEach(b=>b.classList.remove('picked'));el.classList.add('picked');S.dirPick=k;setBar(`<button class="btn main" onclick="trialGo()">作戦「${DIRECTIVES[k].name}」で戦う</button>`);}
function trialGo(){const t=S.trial;if(!t.man){S.onEnd=trialEnd;return startBattle(S.dirPick);}
  sndInit();const sp=loadSpecs().find(s=>s.k===t.k),b=guardOpp(t),A=teamStats(sp),B=oppStats(S.run.cur);A.hpr=t.hp;
  mbBegin(Object.assign({},sp,{dir:S.dirPick}),b,A,B,b.env,true,specName(sp),b.name,{onEnd:()=>{const M=S.mb;if(M.ended)return;M.ended=true;trialEnd();}});}
function trialEnd(){const t=S.trial,res=S.run.cur.res,i=loadSpecs().findIndex(s=>s.k===t.k),win=res.winner===0;
  if(!win){const left=trialLeft(t.k);return render(`<div class="panel res"><div class="big lose">試練に敗れた</div><p class="note">${GUARDS[t.g[t.n]].n}に敗れた。番人の作戦に強い組を選ぶと、HPを残して次へ進みやすい。</p>${left>0?`<button class="btn main" onclick="showTrial(${i})">もう一度挑む（今日あと${left}回）</button>`:''}<button class="btn" onclick="showCare(${i})">この子の画面へ戻る</button></div>`);}
  t.hp=Math.min(1,res.final[0]+TRIAL.heal);t.n++;if(t.n<3)return render(`<div class="panel res"><div class="big win">番人に勝利！</div><p>残りHP <b>${Math.round(t.hp*100)}%</b> で次の番人へ。</p><button class="btn main" onclick="trialPre()">次の番人へ進む</button></div>`);
  const a=lsGet('ea_spec',[]),sp=a.find(x=>x.k===t.k);if(sp&&sp.god!==2){sp.god=2;sp.diary=sp.diary||[];sp.diary.push({d:todayStr(),t:'試練を乗り越え、超・神化した'});lsSet('ea_spec',a);const s2=findSpecial(sp.evos),dex=loadDex();if(s2&&!dex['u:'+s2.id]){dex['u:'+s2.id]={c:1,w:1,base:sp.base,evos:sp.evos,mut:sp.mut,god:2};saveDex(dex);setTimeout(checkAch,4500);}}
  showCare(i);const L=loadSpecs()[i];setTimeout(()=>bigReveal('ultra',L,specName(L),'三つの試練を乗り越えた ― 全能力+15%'),60);}
