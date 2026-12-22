// ---------- constants / storage ----------
const PAGE_URL=(()=>{try{if(window.top===window.self&&/^https?:$/.test(location.protocol))return location.origin+location.pathname;}catch(e){}return 'https://ooookifh-netizen.github.io/shinka/';})();
const CAT={base:'基本種',special:'特殊進化種',rare:'希少種',env:'環境変異種',god:'神格種',ultra:'超神種',limited:'限定種'};
SPECIALS.forEach(sp=>DEX.push({id:'u:'+sp.id,cat:'ultra',name:'超神・'+sp.name,base:'draco',evos:sp.req.slice(),god:2,h1:'神をも超えた存在',h2:'神格化した'+sp.name+'が、「超・神化の試練」で3体の番人に勝つ',tags:sp.req}));
DEX.push({id:'x:moon',cat:'limited',name:'月光種',base:'puff',evos:['wing'],h1:'シーズン1限定：月面に適応した姿',h2:'月面の最終試験に、翼を持って合格する',tags:['wing']});
const SEASON_LIMITED={1:'moon',2:'moon'};
function limitedEnv(){return SEASON_LIMITED[seasonNow()]||null;}
const SPEC_MAX=60;
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function lsGet(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function loadDex(){
  let d=lsGet('ea_dex2',null);
  if(!d){d={};const old=lsGet('ea_dex',{});Object.values(old).forEach(o=>{if(o&&o.base&&o.evos)dexIds(o.base,o.evos,-1,null,false).forEach(id=>{d[id]=d[id]||{c:0,w:0,base:o.base,evos:o.evos,mut:-1};d[id].c+=o.count||1;});});lsSet('ea_dex2',d);}
  return d;
}
function saveDex(d){lsSet('ea_dex2',d);}
function loadSpecs(){return lsGet('ea_spec',[]).map(s=>(s.bond=bondLv(s.aff||0),s));}
function saveSpecs(a){lsSet('ea_spec',a);}
function tagsUsed(){return lsGet('ea_tags',[]);}
function addTags(evos){const u=new Set(tagsUsed());evos.forEach(t=>u.add(t));lsSet('ea_tags',[...u]);}
function runsDone(){return lsGet('ea_runs',0);}
function homeOf(x){if(!x)return null;if(x.home!==undefined)return x.home;return x.win&&!x.replay&&x.env?x.env:null;}
function withHome(s,x){s.home=homeOf(x);return s;}
function landEvos(env){const st=lsGet('ea_story',{c:[]}),u=lsGet('ea_unl',[]);return (typeof REGIONS!=='undefined'?REGIONS:[]).filter(r=>r.env===env&&st.c.includes(r.id)).map(r=>JP_EVO[r.id]).filter(id=>u.includes(id));}
function specName(sp){if(sp.custom)return sp.custom;const pl=placeOf(sp);if(sp.god===2)return '大御神・'+pl+'ノ'+godTitle(sp);if(sp.god)return regionOf(sp).n+'の主・'+pl+'ノ'+godTitle(sp);return pl+'の'+(sp.lim?'月光・':'')+(sp.awk?'覚醒':'')+creatureName(sp.base,sp.evos,sp.mut,sp.god);}
function todayStr(){const d=new Date();return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');}
async function copyText(t,btn){
  let ok=false;
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(t);ok=true;}}catch(e){}
  let box=document.getElementById('copybox');
  if(!box){box=document.createElement('textarea');box.id='copybox';box.readOnly=true;(btn&&btn.parentNode?btn.parentNode:$('#app')).insertBefore(box,btn?btn.nextSibling:null);}
  box.hidden=false;box.value=t;
  if(!ok){try{box.focus();box.select();box.setSelectionRange(0,t.length);ok=document.execCommand&&document.execCommand('copy');}catch(e){}}
  if(btn){const o=btn.dataset.label||btn.textContent;btn.dataset.label=o;btn.textContent=ok?'コピーしました！ LINEなどに貼り付けて送ってね':'下の欄の文字を長押し→すべて選択→コピーしてね';setTimeout(()=>{btn.textContent=o;},3500);}
  return ok;
}

// ---------- progression: rank, themes, streak ----------
const RANKS=[[0,'見習い研究員'],[40,'研究助手'],[110,'研究員'],[200,'主任研究員'],[320,'進化学者'],[470,'上級進化学者'],[650,'研究所長'],[880,'伝説の創造者']];
const PERKS={3:'候補の引き直しが2回に',5:'最初の進化候補が4つに',7:'最終試験の環境を選べる'};
function xp(){return lsGet('ea_xp',0);}
function rankOf(x){let i=0;RANKS.forEach((r,k)=>{if(x>=r[0])i=k;});const nx=RANKS[i+1];return {lv:i+1,name:RANKS[i][1],cur:x-RANKS[i][0],need:nx?nx[0]-RANKS[i][0]:0};}
function themesToday(){
  const d=todayStr(),rg=mulberry32(+d*7+3),tg=TAG_IDS[Math.floor(rg()*10)],bs=Object.keys(BASES)[Math.floor(rg()*5)];
  const all=[
    {id:'tag',t:TAGS[tg].n+'の進化を持って最終試験に合格',f:(f)=>f.win&&f.evos.some(e=>EVO[e].tag===tg)},
    {id:'base',t:BASES[bs].name+'で最終試験に合格',f:f=>f.win&&f.base===bs},
    {id:'sp',t:'特殊進化を起こす',f:f=>!!findSpecial(f.evos)},
    {id:'uniq',t:'5回とも違う性質で進化する',f:f=>new Set(f.evos).size===5},
    {id:'fast',t:'最終試験を15秒以内に勝つ',f:(f,res)=>f.win&&res.dur<=15},
    {id:'hp',t:'残りHP50%以上で合格',f:(f,res)=>f.win&&res.final[0]>=.5},
    {id:'over',t:'暴走進化のまま最終試験に挑む',f:f=>loadOf(f.evos)>LOAD_CAP},
    {id:'dodge',t:'最終試験で5回以上回避する',f:(f,res)=>res.st[0].dodges>=5}];
  for(let i=all.length-1;i>0;i--){const j=Math.floor(rg()*(i+1));[all[i],all[j]]=[all[j],all[i]];}
  return all.slice(0,3);
}
function themeDone(){const t=lsGet('ea_theme',{});return t.d===todayStr()?t.done:[];}
function themeList(){const done=themeDone();return `<div class="themes"><small>今日の研究テーマ（達成で研究点+30）</small>${themesToday().map(t=>`<div class="${done.includes(t.id)?'ok':''}">${done.includes(t.id)?'✔':'・'} ${t.t}</div>`).join('')}</div>`;}
function rankBar(){const r=rankOf(xp());return `<div class="rank"><b>Lv${r.lv} ${r.name}</b>${r.need?`<div class="bar"><i style="width:${r.cur/r.need*100}%"></i></div><small>次まで ${r.need-r.cur}</small>`:'<small>最高位</small>'}</div>`;}
function partnerLine(p){return pline('hello',persOf(p));}
function partner(){const a=loadSpecs();return a.find(s=>s.fav)||a[0]||null;}
// near-miss: undiscovered specials one tag away
function nearMiss(evos){
  const dex=loadDex(),c=tagCounts(evos),out=[];
  SPECIALS.forEach(sp=>{if(dex['s:'+sp.id])return;const miss=sp.req.filter(t=>!c[t]);if(miss.length===1&&sp.req.length>1)out.push(`あと「${TAGS[miss[0]].n}」があれば、未発見の特殊進化（${sp.req.length}つの性質の共鳴）に届いていた`);});
  if(!Object.values(c).some(v=>v>=3)){const t=Object.keys(c).find(k=>c[k]===2);if(t&&!dex['r:pure:'+S.run.base])out.push(`「${TAGS[t].n}」をもう1回選べば純血種になっていた`);}
  return out.slice(0,2);
}

// ---------- title / help ----------
function showTitle(){
  S.fromLink=false;checkLogin();
  if(location.hash){try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
  const dex=loadDex(),n=Object.keys(dex).length,sp=loadSpecs().length;
  render(`<div class="title">${(()=>{const p=partner(),i=p?loadSpecs().findIndex(x=>x.k===p.k):-1;return `<div class="hv">${scene('home',{h:400,notrav:1})}<div class="logo">しんか研究所</div><div class="hero" ${p?`onclick="showCare(${i})"`:''}>${p?creatureSVG(p.base,p.evos,{mut:p.mut,god:p.god,bond:p.bond,lim:p.lim,awk:p.awk,skin:p.skin,pers:p.pers}):creatureSVG('slime',['thunder','wing'])}</div></div><div class="plab"><b>${p?esc(specName(p)):'まだ名前のない生物'}</b><small>${p?`「${partnerLine(p)}」`:'最初の1体を育てると、ここに立つ'}</small></div>`;})()}
  <p class="story">巨大な神々が眠る国で、生物を進化させて<b>超・神化</b>を目指し、仲間との対戦で頂点に立て！</p>
  ${(()=>{const o=savedRun(),td=o&&o.today===todayStr();return o?`<button class="btn main" onclick="resumeRun()">${td?'今日の研究の':'研究の'}つづきから<small style="display:block;font-size:12px;font-weight:400">${esc(savedLabel(o))}</small></button><button class="btn" onclick="newRun()">新しく研究を始める</button>`:'<button class="btn main" onclick="newRun()">研究を始める</button>';})()}
  <div class="duo2"><button class="btn todayb" onclick="showToday()">今日の研究<small>${(()=>{const o=todayState();return o&&o.done?`${o.s}点　順位を見る`:'全員が同じ条件で1日1回';})()}</small></button><button class="btn team" onclick="showTeamMenu()">仲間と対戦<small>グループ番号で参加</small></button></div>
  <div class="lks"><button class="lk" onclick="showHelp()">遊び方</button>${weekBtn()}</div>
  ${evoLine()}
  ${rankBar()}${lsGet('ea_titles',[]).length?`<p class="titles">称号：${lsGet('ea_titles',[]).slice(-2).map(esc).join('・')}</p>`:''}${lsGet('ea_streak',0)>1?`<p class="streak">最終試験 ${lsGet('ea_streak',0)}連続合格中</p>`:''}
  <details class="fold seth" ${S.setOpen||(bkState()||{}).err?'open':''} ontoggle="S.setOpen=this.open"><summary>設定・データの引っ越し<small>自動バックアップ：${(bkState()||{}).err?'確認が必要':(bkState()||{}).on?'オン':'オフ'}</small></summary>${bkBox(false)}
  <div class="row"><button class="btn" onclick="toggleBGM(this)">BGM：${BGM.on?'オン':'オフ'}</button><button class="btn" onclick="toggleSound();this.textContent='声・効果音：'+(SND.on?'オン':'オフ')">声・効果音：${SND.on?'オン':'オフ'}</button></div></details>
  <p class="note">v${VER} ／ 記録はこの端末のブラウザに保存されます</p></div>`);tabBar('home');
  verBar();checkVer();setTimeout(()=>bkRun(),1500);
}
function evoLine(){
  const sp=SPECIALS[0],ev=sp.req.map(t=>Object.keys(EVO).find(k=>EVO[k].tag===t)),b=sp.base||'draco';
  const st=[['ふつう',[],{}],['進化',[ev[0]],{}],['特殊進化',ev,{}],['神格化',ev,{god:1}],['超・神化',ev,{god:2}]];
  return `<div class="evoline">${st.map(([n,e,o],i)=>`${i?'<i>›</i>':''}<div><div class="sil">${creatureSVG('draco',e,o)}</div><small>${n}</small></div>`).join('')}</div>`;
}
function showHelp(){
  const sec=(t,items,c)=>`<section class="hsec"${c?` style="--c:${c}"`:''}><h3>${t}</h3><ul>${items.map(x=>`<li>${x}</li>`).join('')}</ul></section>`;
  render(`<div class="panel help hpad"><h2>遊び方</h2><button class="btn" onclick="guideAgain()">案内つきで1回遊ぶ<small>画面を指しながら、選び方を順番に説明する</small></button>
  ${sec('1. 遊び方の流れ',['基本生物を選び、<b>5回進化</b>させる（1回 約4分）','途中で2回の実戦テスト、最後に<b>最終試験</b>','実戦テストの前に<b>ふつう・強敵・休息</b>から道を選ぶ。減ったHPは持ち越し、勝つと60%回復する','合格するたびに次の<b>難度</b>（1〜10）が開き、制限が増える','1回目の進化のあと、3つの<b>研究道具</b>から1つを選ぶ（2回目の研究から）。効果はその研究の間だけ','<b>継承</b>：始めるときに、前の子や仲間の子から特性を1つ受け継げる','途中で閉じても、ホームの「<b>研究のつづきから</b>」で再開できる','育てた生物は図鑑に入り、お世話・交配・対戦に使える'])}
  ${sec('2. 物語：しんか録',['巨大な星が浮かぶ国、日ノ本。土地を守る巨大な神「<b>主</b>」は、人に忘れられて眠りについた','その力のかけらが「しんか生物」。人と心を通わせ、進化して初めて<b>神に還る</b>','ホームの「<b>ストーリー</b>」で、神殿や天空都市に眠る「荒ぶる主」を鎮めよう。<b>神格化した子で勝つと、その地方の主</b>になる','8地方を鎮めると終章「高天原」、その先に第二部「世界編」と第三部「宇宙編」が続く。章をクリアすると限定の進化や限定キャラがもらえる'],'#fbbf24')}
  ${sec('3. 属性と相性',['1回目の進化で<b>属性</b>が決まる：炎・水・植物・土（まれに<b>宇宙・光・闇</b>。宇宙は最終試験に3連続合格中だと出やすい）','2回目からは速さ・耐性・飛行などの<b>特性</b>を足していく','相性有利で与えるダメージ1.25倍：炎→植物、植物→水・土、水→炎・土、土→炎','<b>宇宙</b>は能力も高く、どの属性にも1.35倍。<b>光と闇</b>は互いに1.4倍、他の属性にも1.2倍','光は負けなしで、闇は負けた直後に出やすい。たまに<b>2つ目の属性</b>を宿せる','特性の組み合わせで<b>ボーナス</b>（例：翼＋速さ＝疾風）。進化の画面で「特性を指名」すると、欲しい特性を確実に取れる（1回の育成で1回無料、以降30pt）','進化の画面に<b>次の相手</b>（属性・特性・相性）が表示される。相性を見て育てよう','<b>実戦テストは勝たないと次の進化へ進めない</b>。同じ相手に3回まで挑めて、3回負けると研究失敗（育てた子は図鑑に残る）'],'#818cf8')}
  ${sec('4. 強くするコツ',['作戦は<b>攻め→技→守り→攻め</b>の順に強い（与えるダメージ×1.2、不利だと×0.85）','<b>遺伝子負荷</b>は上限13まで。強い進化ほど重いので、何に使うかを選ぼう','回避の高い相手には<b>音波器官</b>（必中）、防御の高い相手には<b>雷の器官・大角</b>（貫通）が効く','<b>相手の予告</b>（作戦・必殺・速さ・威力）を見て、進化と作戦を選ぼう。最初の3回だけは、勝率と★おすすめのヒントも出る','最終試験の環境で<b>有利</b>な性質と、<b>ふるさと</b>の種族を選ぶと、その環境で最大+28%','最初に決まる<b>環境＝研究の土地</b>。実戦テストも最終試験もそこで戦い、候補も土地に寄る。合格すると<b>土地の加護</b>（その環境ではどの戦いでも能力+10%）','「<b>共鳴している…</b>」は特殊進化の合図。必殺技が付く','同じ性質を<b>3回</b>選ぶと純血種','<b>金枠</b>（変異）は効果1.5倍。迷わず選ぶ','負けると、敗因に効く性質が次に出やすい'])}
  ${sec('5. 覚醒・神格化・超・神化',['格上の相手にピンチになると<b>覚醒</b>することがある','特殊進化した子で、最終試験をHP60%以上で合格→<b>神格化</b>','神格化した子の愛着度をLv5まで上げると、お世話の画面から「<b>超・神化の試練</b>」に挑める。攻め・技・守りの番人に3連勝すれば<b>必ず超・神化</b>'],'#a78bfa')}
  ${sec('6. 友達と戦う',['1人が「仲間と対戦」→「<b>グループを作る</b>」','画面に出る<b>グループ番号（3桁の数字）</b>をみんなに伝える','友達は「仲間と対戦」→「<b>グループに参加する</b>」で番号を入れる','出場すれば、あとは<b>自動でランキング</b>が更新される','ランキングの生物をタップすると、能力・特性・作戦を見られる','「<b>今日の研究</b>」は、全員が同じ条件で1日1回だけ挑む点数勝負','「<b>ドラフト戦</b>」は、週替わりの6体から3体を選ぶ。育てた生物の強さは関係しない','生物が3体以上いれば<b>3体チーム戦</b>にも出られる。週替わりの3つの土地に1体ずつ置き、2つで勝てば勝ち','ランキングの「<b>挑戦</b>」で相手と環境を選び、<b>手動（コマンド）かオート</b>で戦える。手動では<b>相手の次の行動</b>が予告される。勝敗がその相手との成績に上書きされる（1日5回まで）','LINEのリンクはそのままタップせず、<b>番号で参加</b>が確実'],'#38e1ff')}
  ${sec('7. 交配とハーフ',['図鑑の「<b>交配</b>」で2体を選ぶと子が生まれる（1日1回、研究所で増やせる）','<b>強い親どうし</b>ほど、強い子・突然変異・生まれつき愛着度が高い子が出やすい','<b>別の種族どうし</b>なら35%で<b>ハーフ</b>誕生（全10種）。両親の能力を少しずつ受け継ぐ','神格化した親どうしだと、まれに最初から神の子が生まれる','<b>ハーフどうし</b>の交配で、ごくまれに<b>幻の種族</b>（麒麟・鳳凰・蛟）が生まれる'],'#f9a8d4')}
  ${sec('8. 研究所（ポイントの使い道）',['ホームの「<b>研究所</b>」で研究ポイントを使う。<b>使っても研究ランクは下がらない</b>','<b>設備</b>：交配回数・選び直し・愛着度・挑戦回数などがずっと強化される','<b>コレクション</b>：目標を達成して「受け取る」と、ポイントと称号がもらえる','<b>着せ替え・背景</b>：色違いや画面の背景を買える'],'#a78bfa')}
  ${sec('9. スマホで遊ぶ準備',['iPhone（Safari）：共有ボタン→「<b>ホーム画面に追加</b>」','Android（Chrome）：右上の︙→「<b>ホーム画面に追加</b>」','以後は<b>いつもホーム画面のアイコン</b>から遊ぶ（入口ごとに記録が別になるため）','新しい版が出ると、ホームの上に<b>緑のボタン</b>が出る。押すと更新される（記録はそのまま）','戦闘の速さは、戦闘中の「<b>3倍速</b>」のボタンで1〜4倍に変えられる'])}
  ${sec('10. データの引っ越し（大切）',['記録は、ふだんは<b>この端末のブラウザだけ</b>に保存される','ホームの「<b>自動バックアップ</b>」をオンにすると、オンラインにも自動で保存される','そのとき出る12文字の<b>引っ越し番号</b>を控えておけば、機種変更しても番号だけで続きから遊べる（ほかの人には見せない）','番号を使わない場合は、機種変更・ブラウザ変更・履歴削除の<b>前に</b>、長い引っ越しコードを作って保管'],'#fb923c')}
  <button class="btn move" onclick="showMove()">データの引っ越しを開く</button></div>`);
  fixBar('<button class="btn main" onclick="showTitle()">戻る</button>');
}

// ---------- dex ----------
function specIds(sp){return [...dexIds(sp.base,sp.evos,sp.mut,sp.env,sp.win,sp.god),...(sp.lim?['x:'+sp.lim]:[])];}
function showDex(cat){showZukan(cat||'mine');}
function showSpecs(edit){showZukan('mine',{edit});}
function specPow(sp){return powerOf(withHome(buildStats(sp.base,sp.evos,sp.mut,sp.god,sp.bond,sp.pers,sp.awk),sp));}
const PERS_FL={brave:'強い相手ほど燃えるタイプ',calm:'マイペースでのんびり屋',hasty:'いつもそわそわして落ち着かない',steady:'頼れるしっかり者',lonely:'ひとりが苦手な甘えん坊',whim:'何を考えているか読めない気分屋'};
function specDesc(sp){
  const b=BASES[sp.base],dom=dominantTag(sp.evos),c=tagCounts(sp.evos),spc=findSpecial(sp.evos),pi=persOf(sp),P=PERS[pi];
  const pure=Object.keys(c).find(t=>c[t]>=3);
  let t=(sp.lim?'月の光を浴びた':'')+(sp.mut>=0?'突然変異の印を持つ':'')+b.name+'生まれの子'+(sp.parents?'（第'+(sp.gen||2)+'世代）':'')+'。';
  if(spc)t+='「'+spc.name+'」に進化し、特殊能力「'+spc.ab.n+'」を使う。';
  else if(pure)t+=TAGS[pure].n+'の力だけを重ねた純血の体を持つ。';
  else if(dom)t+=TAGS[dom].n+'の力が特に強い。';
  else t+='まだ進化していない、まっさらな姿。';
  if(sp.god===2)t+='神をも超えた存在になった。';else if(sp.god)t+='神の力を宿している。';
  if(sp.awk&&sp.god!==2)t+='ピンチで目覚めた覚醒の炎をまとう。';
  t+='性格は「'+P.n+'」で、'+PERS_FL[P.id]+'。もとは'+b.role.replace('が得意','')+'が得意な種族。';
  return t;
}
function stBadge(c){if(!c)return '';return (c.god===2?'<span class="stb ult">超神化</span>':'')+(c.awk?'<span class="stb awk">覚醒</span>':'');}
function specRow(sp,i,edit){
  const rar=rarityOf(sp.evos,sp.mut,sp.god);
  const acts=S.pick?`<button class="mini pickb" onclick="S.pick.fn(${i})">${S.pick.label}</button>`:`<button class="mini care-b" onclick="showCare(${i})">お世話 ♥${sp.bond}</button><button class="mini" onclick="showCard(${i})">カード</button><button class="mini" onclick="showSpecs(${i})">名前</button><button class="mini" onclick="favSpec(${i})">${sp.fav?'★解除':'★'}</button><button class="mini" onclick="delSpec(${i},this)">手放す</button>`;
  return `<div class="spec ${sp.gift?'gift':''}">${sp.gift?giftMap(sp):`<div class="dsv">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,lim:sp.lim,awk:sp.awk,skin:sp.skin,pers:sp.pers})}</div>`}
    <div class="spi">${edit===i?`<input id="nm" maxlength="12" value="${esc(sp.custom)}" placeholder="${esc(creatureName(sp.base,sp.evos,sp.mut,sp.god))}"><button class="mini" onclick="renameSpec(${i})">決定</button>`:`<b>${sp.fav?'★ ':''}${esc(specName(sp))}${stBadge(sp)}</b>`}
    <div><span class="rar r${rar}">${rar}</span> <span class="note">${sp.parents?'第'+(sp.gen||2)+'世代':ENVS[sp.env].name+'で'+(sp.win?(sp.df?'難度'+sp.df+'に':'')+'合格':'不合格')}／戦闘力${specPow(sp)}</span></div><div class="chips">${chips(sp.evos)}</div><p class="sdesc">${esc(specDesc(sp))}</p>
    <div class="acts">${acts}</div></div></div>`;
}
const ZF_G=[['base','種族',()=>Object.entries(BASES).map(([k,b])=>[k,b.name])],['tag','性質',()=>TAG_IDS.map(k=>[k,TAGS[k].n])],['rar','レア度',()=>['N','R','SR','SSR','GOD','ULTRA'].map(k=>[k,k])],['sp','特別',()=>[['god','神格'],['ultra','超神'],['awk','覚醒'],['mut','突然変異'],['lim','限定'],['fav','お気に入り★']]]];
function zfState(){if(!S.zf){const z=lsGet('ea_zf',null);S.zf=z&&z.base?z:{base:[],tag:[],rar:[],sp:[]};if(S.zfOpen==null)S.zfOpen=!!lsGet('ea_zfo',false);}return S.zf;}
function zfOn(){const z=zfState();return ZF_G.some(([g])=>z[g].length);}
function zfMatch(sp){const z=zfState();
  if(z.base.length&&!z.base.includes(sp.base))return false;
  if(z.tag.length&&!z.tag.every(t=>sp.evos.some(e=>EVO[e].tag===t)))return false;
  if(z.rar.length&&!z.rar.includes(rarityOf(sp.evos,sp.mut,sp.god)))return false;
  const f={god:sp.god===1||sp.god===true,ultra:sp.god===2,awk:!!sp.awk,mut:sp.mut>=0,lim:!!sp.lim,fav:!!sp.fav};
  if(z.sp.length&&!z.sp.every(k=>f[k]))return false;return true;}
function zfToggle(g,k){const z=zfState(),x=z[g].indexOf(k);x<0?z[g].push(k):z[g].splice(x,1);S.zfOpen=true;lsSet('ea_zf',z);lsSet('ea_zfo',true);showZukan('mine');}
function zfClear(){S.zf=null;lsSet('ea_zf',null);showZukan('mine');}
function zfBlock(a,n){const z=zfState(),on=zfOn();
  return `<details class="zf" ${S.zfOpen?'open':''} ontoggle="S.zfOpen=this.open;lsSet('ea_zfo',this.open)"><summary>絞り込み${on?`（${n}/${a.length}体を表示中）`:''}</summary>
  ${ZF_G.map(([g,l,opts])=>`<div class="zfg"><small>${l}</small>${opts().map(([k,n])=>`<label class="${z[g].includes(k)?'on':''}"><input type="checkbox" ${z[g].includes(k)?'checked':''} onchange="zfToggle('${g}','${k}')">${esc(n)}</label>`).join('')}</div>`).join('')}
  <p class="note">同じ行でチェックした種族・レア度は「どれか」、性質・特別は「すべて」に合う生物を表示する。</p>${on?'<button class="mini" onclick="zfClear()">チェックをすべて外す</button>':''}</details>`;}
function showZukan(tab,o){
  o=o||{};const dex=loadDex(),used=new Set(tagsUsed()),runs=runsDone(),a=loadSpecs();
  const cnt=k=>DEX.filter(e=>e.cat===k&&dex[e.id]).length+'/'+DEX.filter(e=>e.cat===k).length;
  const tabs=`<div class="ttabs">${[['mine','所持 '+a.length],...Object.entries(CAT).map(([k,n])=>[k,n+' '+cnt(k)])].map(([k,n])=>`<button class="${k===tab?'on':''}" onclick="showZukan('${k}')">${n}</button>`).join('')}</div>`;
  const head=S.pick?`<div class="env-note" style="--c:#38e1ff">${S.pick.title}<button class="mini" style="margin-left:8px" onclick="const b=S.pick.back;S.pick=null;b()">やめる</button></div>`:'';
  let body='';
  if(tab==='mine'){
    let list=a.map((sp,i)=>[sp,i]).filter(([sp])=>zfMatch(sp));
    list=list.map(x=>[x[0],x[1],specPow(x[0])]).sort((p,q)=>q[2]-p[2]);
    body=a.length?`${zfBlock(a,list.length)}<p class="note">戦闘力が高い順に並んでいる。</p><div class="specs">${list.map(([sp,i])=>specRow(sp,i,o.edit)).join('')||'<p class="note">条件に合う生物がいない。チェックを外してみてね。</p>'}</div>`:'<p class="note">まだ生物がいない。育成を終えると自動でここに登録される。</p>';
  }else{
    const list=DEX.filter(e=>e.cat===tab);
    body=`<div class="dex">${list.map(e=>{const d=dex[e.id];
      if(d){const own=a.filter(sp=>specIds(sp).includes(e.id));const ex=own[0]||d;
        return `<div class="dexi ${o.sp===e.id?'open':''}" onclick="showZukan('${tab}',{sp:'${e.id}'})"><div class="dsv">${creatureSVG(ex.base,ex.evos,{mut:ex.mut,god:ex.god,bond:ex.bond,lim:ex.lim,awk:ex.awk,skin:ex.skin,pers:ex.pers})}</div><b>${esc(e.name)}</b><small>${own.length?`所持 ${own.length}体`:'所持なし'}／発見${d.c}回</small></div>`;}
      const h2=e.cat==='rare'?runs>=3:e.tags.some(t=>used.has(t));
      return `<div class="dexi unk"><div class="dsv sil">${creatureSVG(e.base,e.evos)}</div><b>？？？</b><small>${esc(e.h1)}</small>${h2?`<small class="h2">ヒント：${esc(e.h2)}</small>`:''}</div>`;}).join('')}</div>`;
    if(o.sp){const e=DEX.find(x=>x.id===o.sp);const own=a.map((sp,i)=>[sp,i]).filter(([sp])=>specIds(sp).includes(o.sp)).sort((p,q)=>specPow(q[0])-specPow(p[0]));
      body=`<h2 id="spsel">${esc(e.name)}　所持${own.length}体</h2>${own.length?`<div class="specs">${own.map(([sp,i])=>specRow(sp,i)).join('')}</div>`:'<p class="note">今は持っていない（発見の記録だけが残っている）。</p>'}`+body;}
  }
  render(`<div class="panel"><h2>いきもの図鑑　発見 ${Object.keys(dex).length}/${DEX.length}</h2>${head}${!S.pick&&a.length>=2?'<div class="row"><button class="btn main" onclick="showBreed()">交配（1日1回）</button><button class="btn" onclick="showTactics()">戦術別ランキング</button></div>':''}${S.pick?'':achBlock()}${tabs}${body}
  <p class="note">育てた生物は自動でここに登録される（最大${SPEC_MAX}体）。関係する性質を使って戦うと、未発見の種族のヒントが開く。</p>
  </div>`);if(!S.pick)tabBar('zukan');
  if(o.edit!=null){const n=$('#nm');if(n)n.focus();}
  if(o.sp){const h=$('#spsel');if(h)h.scrollIntoView({block:'start'});}
}

// ---------- run ----------
// ---------- 育成の途中保存（閉じても続きから。戦闘中に閉じたら同じ乱数で同じ戦いを再生するので、やり直しはできない） ----------
function saveRun(ph,x,step){const r=S.run;if(!r||r.fromSpec||r.replay||r.final||!r.base)return;const o={};
  Object.keys(r).forEach(k=>{if(typeof r[k]!=='function'&&!['cur','wrc'].includes(k))o[k]=r[k];});
  o.rs=r.rng.st();o.ph=ph;o.px=x||null;if(step!=null)o.step=step;o.sv=VER;o.t=Date.now();lsSet('ea_cur',o);}
function clearRun(){try{localStorage.removeItem('ea_cur');}catch(e){}}
function savedRun(){const o=lsGet('ea_cur',null);return o&&o.rs!=null&&BASES[o.base]&&ENVS[o.boss]&&Array.isArray(o.evos)&&o.evos.every(e=>EVO[e])&&STEPS[o.step]?o:null;}
function savedLabel(o){const st=STEPS[o.step];return `${ENVS[o.boss].name}・${creatureName(o.base,o.evos,o.mut,o.god)}・${st==='evo'?'第'+(o.evos.length+1)+'進化':st==='boss'?'最終試験':'実戦テスト'}`;}
function resumeRun(){const o=savedRun();if(!o){clearRun();return showTitle();}
  const ph=o.ph,x=o.px,r=Object.assign({},o,{rng:mulberry32(o.rs)});if(verNum(o.sv)<3000)r.oldLoad=true;['rs','ph','px','sv','t'].forEach(k=>delete r[k]);S.run=r;S.sel=-1;const st=STEPS[r.step];
  try{
    if(ph==='evo'&&st==='evo'&&r.cands&&r.cands.length)return showEvo();
    if(ph==='battle'&&st!=='evo'&&x&&DIRECTIVES[x.dir]){if(st==='battle'&&!rtOf(r,r.step))r.rt=Object.assign({},r.rt,{[r.step]:'n'});showPre(st==='boss');return startBattle(x.dir,x.seed);}
    if(st==='battle'&&!rtOf(r,r.step))return showRoute();
    if(st!=='evo')return showPre(st==='boss');
    return nextStep();
  }catch(e){clearRun();S.run=null;showTitle();toast('続きを開けなかった','新しい研究を始めてね');}}
function pauseRun(){S.run=null;showTitle();toast('ここまで保存した','ホームの「つづきから」で再開できる');}
function askNewRun(o){render(`<div class="panel"><h2>途中の研究がある</h2><div class="csv" style="max-width:170px;margin:0 auto">${creatureSVG(o.base,o.evos,{mut:o.mut})}</div><p style="text-align:center"><b>${esc(savedLabel(o))}</b></p>
  <button class="btn main" onclick="resumeRun()">つづきから再開する</button><button class="btn" onclick="clearRun();newRun(...S.nr)">途中の研究をやめて、新しく始める</button>${o.today===todayStr()?'<p class="note warn">これは今日の研究。やめると、今日はもう挑めない。</p>':''}<button class="btn" onclick="showTitle()">ホームへ</button></div>`);}
function newRun(mode,extra){
  const sv=savedRun();if(sv){S.nr=[mode,extra];return askNewRun(sv);}clearRun();
  const daily=mode==='daily';if(daily&&todayState())return showToday();
  const seed=daily?hashStr('today'+todayStr()):(Date.now()^Math.floor(Math.random()*1e9))>>>0;
  const rng=mulberry32(seed);const envs=ENV5;
  const lv=rankOf(xp()).lv;
  S.run=Object.assign({seed,rng,base:null,evos:[],mut:-1,step:0,rerolls:daily?2:(lv>=3?2:1)+labLv('obs'),firstBonus:lv>=5&&!daily,envPick:lv>=7&&!daily,lastLoss:null,wonLast:false,boss:daily?ENV5[Math.floor(rng()*5)]:(limitedEnv()&&rng()<1/3)?limitedEnv():envs[Math.floor(rng()*envs.length)],cands:null,log:[],today:daily?todayStr():null,diff:daily||extra?1:Math.min(diffState().sel,diffState().m)},extra||{});
  if(S.run.challenge){S.run.boss=S.run.challenge.env;S.run.envPick=false;}
  showSelect();
}
function showSelect(){
  const r=S.run;
  const head=r.challenge?`<p class="env-note" style="--c:#f472b6">挑戦状：最終試験の相手は <b>${esc(r.challenge.name||creatureName(r.challenge.base,r.challenge.evos,r.challenge.mut,r.challenge.god))}</b></p>`:(r.today?`<p class="env-note" style="--c:#fde047">今日の研究 ${r.today.slice(4,6)}/${r.today.slice(6)}　種族を選ぶと、今日の1回を使う</p>`:'');
  render(`<div class="panel"><h2>基本生物を選ぶ</h2>${head}<p class="env-note" style="--c:${ENVS[r.boss].c}">最終試験の環境：<b>${ENVS[r.boss].name}</b>　${ENVS[r.boss].desc}</p>
  ${diffBox(r)}${inhBox(r)}
  ${r.envPick?`<div class="envpick">${Object.entries(ENVS).filter(([k,e])=>!e.limited||k===limitedEnv()).map(([k,e])=>`<button class="mini ${k===r.boss?'on':''}" style="--c:${e.c}" onclick="S.run.boss='${k}';showSelect()">${e.name}</button>`).join('')}</div>`:''}
  ${banner(r.boss,{h:150})}<div class="landbox"><b>この研究の土地：${ENVS[r.boss].name}</b><ul><li>戦いは、最後まですべてこの環境で行う</li><li>候補に出やすい属性：${(ENV_EL[r.boss]||[]).map(e=>EL_NAME[e]).join('、')}</li><li>得意な性質：${(ENV_FAV[r.boss]||[]).map(t=>TAGS[t].n).join('、')}</li><li>合う性質や「ふるさと」の種族は、最大で能力+28%</li><li>最終試験に合格した生物は、この先ずっとこの環境で能力+10%</li>${landEvos(r.boss).length?`<li>限定の進化「${landEvos(r.boss).map(id=>EVO[id].name).join('、')}」が候補に出やすい</li>`:''}</ul></div>
  ${Object.entries(BASES).map(([k,b])=>{const s=buildStats(k,[]);return `<div class="bcard" onclick="pickBase('${k}')"><div class="bsv">${creatureSVG(k,[])}</div><div><h3>${b.name}<small>${b.role}</small>${ENV_HOME[r.boss]===k?'<span class="homeb">ふるさと +10%</span>':''}</h3>${statRows(s)}<p class="innate">${b.innate}</p></div></div>`;}).join('')}
  <button class="btn" onclick="showTitle()">やめる</button></div>`);if(!r.today)guide('select');
}
function pickBase(k){if(S.run.today){if(todayState())return showToday();lsSet('ea_today',{d:S.run.today});}if(dOf(S.run)>=8)S.run.rerolls=Math.max(0,S.run.rerolls-1);S.run.base=k;S.run.pers=Math.floor(S.run.rng()*PERS.length);nextStep();}
function nextStep(){
  const r=S.run;if(r.step>=STEPS.length)return;
  const st=STEPS[r.step];
  if(st==='evo'){if(needTool(r))return showTool();drawCands(r,true);saveRun('evo');showEvo();}
  else if(st==='battle'&&!rtOf(r,r.step))showRoute();
  else showPre(st==='boss');
}
function showEvo(){
  const r=S.run;const cur=withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r);const L=loadOf(r.evos);
  const cand=S.sel>=0?r.cands[S.sel]:null,selId=cand?cand.id:null;
  const nMut=cand&&cand.mut?r.evos.length:r.mut;
  const nE=selId?[...r.evos,selId]:r.evos;
  const nxt=selId?buildStats(r.base,nE,nMut):null;const nL=loadOf(nE);
  const hint=hintLeft()>0;
  render(`${progress()}<div class="panel evo hpad">
  <div class="evo-head"><div class="csv">${creatureSVG(r.base,nE,{cls:selId?'preview':'',mut:nMut})}</div>
  <div class="cinfo"><h3>${creatureName(r.base,r.evos,r.mut,r.god)}</h3><div class="chips">${chips(r.evos)||'<span class="note">未進化</span>'}</div>${synOf(r.evos).length?`<small class="synl">ボーナス：${synOf(r.evos).map(x=>x.n).join('・')}</small>`:''}
  <div class="load"><span>遺伝子負荷</span><div class="lbar"><i style="width:${Math.min(100,L/LOAD_CAP*100)}%"></i>${selId?`<i class="add ${nL>LOAD_CAP?'over':''}" style="left:${Math.min(100,L/LOAD_CAP*100)}%;width:${Math.max(0,Math.min(100,nL/LOAD_CAP*100)-L/LOAD_CAP*100)}%"></i>`:''}</div><b>${nL}/${LOAD_CAP+(r.tool==='cap'?2:0)}</b></div><small class="note" style="display:block">今回は負荷${roomOf(r)}まで選べる（上限は超えられない）</small></div></div>
  <div class="stats">${statRows(nxt||cur,nxt?cur:null)}</div>
  <h2>第${r.evos.length+1}進化　${elemsOf(r.evos).length?'特性を選ぶ':'属性を決める'}<small class="note" style="margin-left:6px">総合値（戦闘力の上がり幅）が大きい順</small></h2>${elemsOf(r.evos).length?'':`<div class="elbox"><b>属性の相性</b>（有利な相手に与えるダメージが増える）
<div class="elg"><span><u style="background:#e4572e"></u>炎</span><i>→</i><span><u style="background:#3f9b5f"></u>植物</span>
<span><u style="background:#3f9b5f"></u>植物</span><i>→</i><span><u style="background:#2c8fc0"></u>水・<u style="background:#a9793f"></u>土</span>
<span><u style="background:#2c8fc0"></u>水</span><i>→</i><span><u style="background:#e4572e"></u>炎・<u style="background:#a9793f"></u>土</span>
<span><u style="background:#a9793f"></u>土</span><i>→</i><span><u style="background:#e4572e"></u>炎</span></div>
<small>ふつうの有利は<b>1.25倍</b>。まれに出る<b>🌌宇宙</b>はどの属性にも1.35倍、<b>☀光と🌑闇</b>は互いに1.4倍・ほかの属性にも1.2倍。</small>
<small>ここで決めた属性はこのあと変わらない。最終試験の環境（土地）に合う属性を選ぶと有利。</small></div>`}
  ${hpBar(r)}${toolBar(r)}${hint?hintNote():''}
  <button class="mini treeb" onclick="showEvoTree()">進化ツリーを見る</button>
  <div class="cands">${r.cands.map((c,i)=>{const e=EVO[c.id];const t=TAGS[e.tag];const rep=r.evos.includes(c.id);
    return `<div class="cand ${S.sel===i?'sel':''} ${c.res?'res':''} ${c.mut?'mutc':''} ${c.no?'noload':''}" style="--c:${c.mut?'#fde047':t.c}" onclick="selCand(${i})"><div class="ct"><b>${c.mut?'変異・':''}${e.name}${rep?'Ⅱ':''}</b><span class="chip" style="--c:${t.c}">${c.el?'属性:':''}${t.n}</span><span class="gain ${c.gain>=0?'':'neg'}">総合${c.gain>=0?'+':''}${c.gain}</span><span class="ld">負荷${e.load+(rep?1:0)}</span></div>
    <div class="pm"><span class="p">＋ ${e.plus}${c.mut?'（1.5倍）':rep?'（半分）':''}</span><span class="m">− ${e.minus}${c.mut?'（1.5倍）':rep?'（半分）':''}</span></div>${c.el&&elemsOf(r.evos).length?`<div class="resn">レア！ 2つ目の属性「${EL_NAME[c.id]}」を宿せる</div>`:c.el&&EL_RARE.includes(c.id)?`<div class="resn">レア属性「${EL_NAME[c.id]}」の兆し</div>`:''}${(()=>{const was=synOf(r.evos).map(x=>x.id),nw=synOf([...r.evos,c.id]).filter(x=>!was.includes(x.id));return nw.map(x=>`<div class="envb">組み合わせボーナス「${x.n}」成立：${x.d}</div>`).join('');})()}${c.res?'<div class="resn">何かが共鳴している…</div>':''}${(ENV_FAV[r.boss]||[]).includes(e.tag)?`<div class="envb">最終試験の${ENVS[r.boss].name}で有利（+6%）</div>`:''}${c.mut?'<div class="resn">突然変異の兆し</div>':''}${c.inh?`<div class="envb">${esc(r.inh.n)}から受け継ぐ特性</div>`:''}${hint?(()=>{const w0=candWR(r,null),w1=candWR(r,c.id);return w0==null?'':`<div class="wrp ${w1>w0?'up':w1<w0?'dn':''}">ヒント：次の相手への勝率 ${w0}% → <b>${w1}%</b></div>`;})():''}${(()=>{const h=recStep(r.base,r.evos,c.id);return h?`<div class="envb rch">${h}</div>`:'';})()}${c.no?'<div class="ovr">負荷が足りないので選べない</div>':''}</div>`;}).join('')}</div>
  ${(()=>{const U=upcoming(r);if(!U)return '';const o=U.opp,ob=withHome(buildStats(o.base,o.evos,o.mut,o.god,o.bond,o.pers,o.awk),o),oe=elemsOf(o.evos),me=elemsOf(nE);
    const adv=elemMult(me,oe),dis=elemMult(oe,me);
    return `<div class="nextopp"><b>次の相手（${STEPS[U.i]==='boss'?'最終試験':'実戦テスト'}・${ENVS[U.env].name}）</b><div class="no-row"><div class="dsv">${creatureSVG(o.base,o.evos,{cls:'flip',god:o.god})}</div><div><span>${esc(o.name||creatureName(o.base,o.evos,o.mut,o.god))}</span><small>属性：${oe.map(e=>EL_NAME[e]).join('・')||'なし'}／戦闘力${powerOf(ob)}</small><div class="chips">${chips(o.evos)}</div><small class="${adv>1?'good':dis>1?'bad':''}">${adv>1?'相性有利！（与えるダメージ×'+adv+'）':dis>1?'相性不利（受けるダメージ×'+dis+'）':'相性は五分'}</small></div></div>${foreBox(withHp(cur,r),withHp(withHome(nxt||cur,r),r),upStats(U),U.env,o.dir)}</div>`;})()}
  <div class="row"><button class="btn" ${r.rerolls?'':'disabled'} onclick="reroll()">候補を引き直す（残り${r.rerolls}）</button><button class="btn" onclick="showNominate()">特性を指名する<small style="display:block;font-size:11px">${(r.noms==null?1:r.noms)>0?'無料 残り'+(r.noms==null?1:r.noms)+'回':r.today?'今日の研究では1回だけ':'30pt（研究ポイント '+pts()+'）'}</small></button></div>
  <button class="mini pauseb" onclick="pauseRun()">中断してホームへ（ここまで保存される）</button>
  </div>`);
  fixBar(selId?`<div class="evobar"><div class="dsv">${creatureSVG(r.base,nE,{mut:nMut})}</div><button class="btn main" onclick="confirmEvo()">この進化にする<small>${esc(EVO[selId].name)}・総合${cand.gain>=0?'+':''}${cand.gain}</small></button></div>`:'<button class="btn main" disabled>候補をタップして選ぶ</button>');if(!selId)guide(elemsOf(r.evos).length?'tr':'el');
}
function candWR(r,id){const U=upcoming(r);if(!U||U.i!==r.step+1)return null;if(!r.wrc||r.wrc.i!==U.i||r.wrc.n!==r.evos.length)r.wrc={i:U.i,n:r.evos.length,v:{}};const key=id||'_';if(r.wrc.v[key]!=null)return r.wrc.v[key];
  const o=U.opp,B=withHome(buildStats(o.base,o.evos,o.mut,o.god,o.bond,o.pers,o.awk),o),A=withHp(buildStats(r.base,id?[...r.evos,id]:r.evos,r.mut),r);let w=0;for(let k=0;k<40;k++)if(simulate(A,B,U.env,k*97+11,'first','first').winner===0)w++;return r.wrc.v[key]=Math.round(w/40*100);}
function recStep(base,evos,id){if(evos.length>=3)return '';const got=lsGet('ea_rec',[]);for(const rc of RECIPES){if(rc.b!==base||!evos.every((e,i)=>rc.ev[i]===e)||rc.ev[evos.length]!==id)continue;const nm=got.includes(rc.id)?'「'+rc.name+'」':'？？？';return evos.length===2?`秘伝レシピ${nm}が成立する！`:`秘伝レシピ${nm}に近づく（あと${2-evos.length}つ）`;}return '';}
function showEvoTree(){const r=S.run;if(!r)return;const rest=STEPS.slice(r.step).filter(x=>x==='evo').length;
  const node=(ev,lab,cls)=>`<div class="tnode ${cls||''}"><div class="dsv">${creatureSVG(r.base,ev,{mut:r.mut})}</div><div><small>${lab}</small><b>${(()=>{const rc=recipeOf(r.base,ev);return rc&&!lsGet('ea_rec',[]).includes(rc.id)?'？？？':esc(creatureName(r.base,ev,r.mut));})()}</b></div></div>`;
  let h=node([],'はじまり');r.evos.forEach((e,i)=>{h+=`<div class="tline">↓ 第${i+1}進化：${esc(EVO[e].name)}</div>`+node(r.evos.slice(0,i+1),i===r.evos.length-1?'いまの姿':'第'+(i+1)+'進化','');});
  const br=r.cands.map(c=>{const ev=[...r.evos,c.id],sp=findSpecial(ev),sp0=findSpecial(r.evos),was=synOf(r.evos).map(x=>x.id),nw=synOf(ev).filter(x=>!was.includes(x.id)),rh=recStep(r.base,r.evos,c.id),o=[];
    if(rh)o.push(rh);if(sp&&(!sp0||sp0.id!==sp.id))o.push('特殊進化「'+sp.name+'」');nw.forEach(x=>o.push('ボーナス「'+x.n+'」'));
    return `<div class="tbr"><div class="tline">→ ${esc(EVO[c.id].name)}</div>${node(ev,'この候補を選ぶと','cand')}${o.length?`<small class="tnote">${o.map(esc).join('／')}</small>`:''}</div>`;}).join('');
  const L=lsGet('ea_rec',[]),near=RECIPES.filter(rc=>rc.b===r.base&&r.evos.length<3&&r.evos.every((e,i)=>rc.ev[i]===e));
  const ov=document.createElement('div');ov.className='tree-ov';ov.onclick=e=>{if(e.target===ov)ov.remove();};
  ov.innerHTML=`<div class="panel"><h2>進化ツリー</h2><div class="tree">${h}<div class="tline now">▼ ここから分かれる（残りの進化 ${rest}回）</div><div class="tbrs">${br}</div></div>
  ${near.length?`<p class="note">この種族・この順番で進むと、秘伝レシピ ${near.map(rc=>L.includes(rc.id)?'「'+rc.name+'」':'？？？').join('・')} にたどり着ける可能性がある。</p>`:''}
  <button class="btn" onclick="this.closest('.tree-ov').remove()">閉じる</button></div>`;document.body.appendChild(ov);}
function roomOf(r){return r.oldLoad?99:(r.tool==='cap'?2:0)+loadRoom(r.evos,STEPS.slice(r.step+1).filter(x=>x==='evo').length);}
function sortCands(r){const base=powerOf(buildStats(r.base,r.evos,r.mut));r.cands.forEach(c=>{const nm=c.mut?r.evos.length:r.mut;c.gain=powerOf(buildStats(r.base,[...r.evos,c.id],nm))-base;});const rm=roomOf(r);r.cands.forEach(c=>{c.no=!loadFits(r.evos,c.id,rm);});r.cands.sort((a,b)=>(a.no?1:0)-(b.no?1:0)||b.gain-a.gain);}
function selCand(i){if(S.run.cands[i].no)return toast('負荷が足りない','残りの進化のぶんも負荷を残しておく必要がある');const y=window.scrollY;S.sel=i;showEvo();$('#app').classList.remove('in');window.scrollTo(0,y);}
function reroll(){const r=S.run;if(!r.rerolls)return;r.rerolls--;r.rrn=(r.rrn||0)+1;drawCands(r,false);saveRun('evo');showEvo();}
function showNominate(){const r=S.run,rm=roomOf(r),els=elemsOf(r.evos),free=(r.noms==null?1:r.noms)>0;
  const pool=els.length?TRAITS.concat(r.today?[]:unlockedEvos()).filter(id=>!(id==='split'&&r.evos.includes('split'))):EL_COMMON;
  render(`${progress()}<div class="panel"><h2>特性を指名する</h2><p class="note">${els.length?'欲しい特性を1つ選ぶと、候補に加わって選ばれた状態になる。':'属性を1つ選ぶ（宇宙・光・闇は指名できない）。'}${free?'この育成では無料で1回使える。':'研究ポイント30を使う。'}</p>
  <div class="noms">${pool.map(id=>{const e=EVO[id],t=TAGS[e.tag],nw=synOf([...r.evos,id]).filter(x=>!synOf(r.evos).some(y=>y.id===x.id));return `<button class="nomb" ${loadFits(r.evos,id,rm)?'':'disabled'} style="--c:${t.c}" onclick="doNominate('${id}')"><b>${e.name}</b><small>負荷${e.load+(r.evos.includes(id)?1:0)}　${e.plus}</small>${nw.length?`<small class="good">ボーナス「${nw.map(x=>x.n).join('・')}」</small>`:''}</button>`;}).join('')}</div>
  <button class="btn" onclick="showEvo()">やめる</button></div>`);}
function doNominate(id){const r=S.run;const free=(r.noms==null?1:r.noms)>0;if(!free&&r.today)return toast('今日の研究では1回だけ','全員が同じ条件で挑むため');if(!free&&!spend(30))return toast('研究ポイントが足りない','あと'+(30-pts())+'ポイント');
  if(free)r.noms=(r.noms==null?1:r.noms)-1;r.cands=r.cands.filter(c=>c.id!==id);r.cands.unshift({id,res:!!findSpecial([...r.evos,id])&&!findSpecial(r.evos),el:ELEMS.includes(id)?1:0,nom:true,mut:!!(r.eb&&r.mut<0)});sortCands(r);S.sel=r.cands.findIndex(c=>c.id===id);saveRun('evo');showEvo();}
function confirmEvo(){
  const r=S.run;const cand=r.cands[S.sel];const id=cand.id;const before=r.evos.slice();const mB=r.mut;const spB=findSpecial(before);
  if(cand.mut)r.mut=r.evos.length;
  r.evos.push(id);r.eb=r.restd=false;const spA=findSpecial(r.evos);const newSp=spA&&(!spB||spA.id!==spB.id)?spA:null;const rcA=recipeOf(r.base,r.evos),newRc=rcA&&!recipeOf(r.base,before)?rcA:null;
  if(newRc){const L=lsGet('ea_rec',[]);if(!L.includes(newRc.id)){L.push(newRc.id);lsSet('ea_rec',L);}}
  const fnm=newRc?newRc.name:newSp?newSp.name:creatureName(r.base,r.evos,r.mut),seenF=lsGet('ea_seenf',[]),isNew=!seenF.includes(fnm);if(isNew){seenF.push(fnm);lsSet('ea_seenf',seenF);}
  const e=EVO[id];const t=TAGS[e.tag];
  const col=newRc?newRc.c:newSp?TAGS[newSp.req[0]].c:cand.mut?'#fde047':t.c;
  const ov=document.createElement('div');ov.className='evo-ov'+(newSp||newRc?' sp':'')+(newRc?' rc':'');ov.style.setProperty('--c',col);
  const runes='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  const parts=Array.from({length:24},(_,k)=>`<i style="--a:${k*15}deg;--d:${110+(k%3)*30}px;animation-delay:${(k%6)*.05}s"></i>`).join('');
  ov.innerHTML=`<div class="ecircle"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="${col}" stroke-width="2"/><circle cx="100" cy="100" r="78" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="3 5"/>${[...runes].slice(0,16).map((ch,k)=>{const a=k*22.5*Math.PI/180;return `<text x="${100+Math.cos(a)*85}" y="${104+Math.sin(a)*85}" fill="${col}" font-size="11" text-anchor="middle">${ch}</text>`;}).join('')}<path d="M100 22 L168 140 L32 140Z M100 178 L32 60 L168 60Z" fill="none" stroke="${col}" stroke-width="1.2" opacity=".7"/></svg></div>
  <div class="eparts">${parts}</div><div class="eold">${creatureSVG(r.base,before,{mut:mB})}</div><div class="eflash"></div><div class="ewave"></div><div class="enew">${creatureSVG(r.base,r.evos,{mut:r.mut})}</div>
  ${isNew?'<div class="enewb">新発見！</div>':''}<div class="etxt"><div class="etag"><span class="chip" style="--c:${t.c}">${t.n}</span>${newRc?'秘伝レシピ発見！':newSp?'特殊進化':cand.mut?'突然変異':'進化'} ― ${e.name}</div><b>${fnm}</b>${newRc?'<span>姿が大きく変わった！ HP・攻撃・防御+6%</span>':newSp?`<span>特殊能力「${newSp.ab.n}」を獲得</span>`:isNew?'<span>初めて見る姿だ</span>':''}</div><div class="tap">タップでとばす</div>`;
  document.body.appendChild(ov);r.wonLast=false;saveRun('next',null,r.step+1);
  const quick=!isNew&&!newSp&&!newRc&&!cand.mut;
  if(quick)try{ov.getAnimations({subtree:true}).forEach(a=>{a.playbackRate=1.8;});}catch(_){}
  beep(180,.5,'sine',.05,true);setTimeout(()=>chime(newRc?[523,659,784,1047,1319,1568,2093]:newSp?[523,659,784,1047,1319]:[523,784,1047],70,.045),quick?600:1100);
  try{navigator.vibrate&&navigator.vibrate(newSp?[30,40,30,40,120]:[20,30,60]);}catch(_){}
  let done=false;const go=()=>{if(done)return;done=true;ov.remove();if(S.run!==r)return;r.step++;nextStep();};
  setTimeout(()=>ov.onclick=go,300);setTimeout(go,newRc||newSp?4500:quick?1700:3200);
}

// ---------- battle setup ----------
function nextBattleStep(r){for(let i=r.step;i<STEPS.length;i++)if(STEPS[i]!=='evo')return i;return -1;}
function upcoming(r){const i=nextBattleStep(r);if(i<0)return null;if(r.up&&r.up.i===i)return r.up;const boss=STEPS[i]==='boss';
  if(boss&&r.challenge){r.up={i,env:r.challenge.env,opp:r.challenge};return r.up;}
  const rg=mulberry32(((r.seed||1)^(i*2654435761))>>>0),env=r.boss&&ENVS[r.boss]?r.boss:ENV5[Math.floor(rg()*5)],nE=boss?5:(i>=4?3:2);
  const opp=genOpponent(rg,nE,r.today?[]:r.evos,!boss&&i>3&&rg()<.5,env);opp.mut=-1;if(boss&&dOf(r)>=10)opp.god=1;r.up={i,env,opp};return r.up;}
function showPre(boss){
  const r=S.run;
  let env,opp;const U=!r.fromSpec&&r.up&&r.up.i===r.step?r.up:null;
  if(U){env=U.env;opp=U.opp;}
  else if(boss&&r.challenge){opp=r.challenge;env=opp.env;}
  else{env=r.boss||ENV5[Math.floor(r.rng()*5)];
    const nE=boss?5:(r.evos.length>=3?3:2);
    opp=genOpponent(r.rng,nE,r.evos,!boss&&r.step>3&&r.rng()<.5,env);opp.mut=-1;}
  r.cur={env,opp,boss,chal:boss&&!!r.challenge,mul:r.fromSpec?null:mulOf(r,boss,boss&&!!r.challenge,r.step)};
  saveRun('pre');
  const oName=r.cur.chal?(opp.name||creatureName(opp.base,opp.evos,opp.mut,opp.god)):(boss?'試験体':'')+creatureName(opp.base,opp.evos,opp.mut,opp.god);
  r.cur.oName=oName;
  const hint=hintLeft()>0;
  render(`${r.fromSpec?'':progress()}<div class="panel pre hpad"><h2>${r.cur.chal?'挑戦状の対戦':boss?'最終試験':'実戦テスト'}</h2>
  <p class="env-note" style="--c:${ENVS[env].c}">環境：<b>${ENVS[env].name}</b>　${ENVS[env].desc}</p>
  <div class="vs"><div><div class="csv sm">${creatureSVG(r.base,r.evos,{mut:r.mut,god:r.god,bond:r.bond,lim:r.lim,awk:r.awk,skin:r.skin,pers:r.pers})}</div><b>${esc(r.myName||creatureName(r.base,r.evos,r.mut,r.god))}</b><div class="chips">${chips(r.evos)}</div></div><div class="vst">VS</div>
  <div><div class="csv sm">${creatureSVG(opp.base,opp.evos,{mut:opp.mut,god:opp.god,bond:opp.bond,lim:opp.lim,awk:opp.awk,skin:opp.skin,pers:opp.pers})}</div><b>${esc(oName)}</b><div class="chips">${chips(opp.evos)}</div></div></div>
  ${(()=>{const A=withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r),B=oppStats(r.cur),ea=envBonus(A,env),eb=envBonus(B,env),pa=powerOf(A)*(1+ea),pb=powerOf(B)*(1+eb);
    return `<div class="prestats two"><div><h3>あなた</h3>${ea?`<div class="envup">${ENVS[env].name}に適応 +${Math.round(ea*100)}%</div>`:''}${statRows(A)}</div><div><h3>相手</h3>${eb?`<div class="envup">${ENVS[env].name}に適応 +${Math.round(eb*100)}%</div>`:''}${statRows(B)}</div></div>
    ${pa<pb*0.85?'<div class="gekoku">下克上チャンス！ ピンチになると覚醒するかもしれない</div>':''}`;})()}
  ${hpBar(r)}${(()=>{const m=r.cur.mul||{h:boss&&!r.cur.chal?1.1:1,a:boss&&!r.cur.chal?1.08:1};return m.h>1||m.a>1?`<p class="note">${boss?'試験体':rtOf(r,r.step)==='e'?'強敵':'この相手'}は、もとの能力よりHP+${Math.round(m.h*100-100)}%・攻撃+${Math.round(m.a*100-100)}%強化されている</p>`:'';})()}
  ${foreBox(withHp(withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r),r),null,oppStats(r.cur),env,opp.dir)}
  <h2>作戦を選ぶ</h2>${(()=>{const rc=hint?recommend(r):null,best=rc?Object.keys(rc).sort((a,b)=>rc[b]-rc[a])[0]:null;
  return `${hint?hintNote():'<p class="note">相手の予告と自分の強みを見て、作戦を1つ選ぼう。<b>攻め→技→守り→攻め</b>の順に強い（与えるダメージ×1.2、不利だと×0.85）。</p>'}<div class="dirs">${DIR_ORDER.map(k=>[k,DIRECTIVES[k]]).map(([k,d])=>`<button class="btn dir g-${DIR_G[k]} ${k===best?'best':''}" onclick="pickDir('${k}',this)"><b>${k===best?'★':''}${d.name}<i class="dg">${DIR_GN[DIR_G[k]]}</i>${rc?`<span class="pct">${rc[k]}%</span>`:''}</b><small>${d.desc}</small></button>`).join('')}</div>`;})()}
  ${r.fromSpec?'':'<button class="mini pauseb" onclick="pauseRun()">中断してホームへ（ここまで保存される）</button>'}</div>`);
  fixBar('<button class="btn main" disabled>作戦を選ぶ</button>');if(!r.fromSpec)guide('pre');
}
// ---------- 予告（勝率や★の代わりに見せる「材料」）。最初の3回の研究だけはヒントとして勝率も出す ----------
const HINT_RUNS=3,DIR_ORDER=['first','berserk','last','hold','evade','endure','guard','counter'];
function hintLeft(){return Math.max(0,HINT_RUNS-runsDone());}
function hintNote(){return `<p class="note hintn">最初の${HINT_RUNS}回だけのヒント：勝率の目安と★おすすめを表示中（あと${hintLeft()}回）</p>`;}
const AB_KIND={pierce:'防御を貫く一撃',double:'連続攻撃',flash:'目くらまし攻撃',guard:'守りを固める',heal:'大きく回復',poison:'強い毒',revive:'分身の復活か回復',freeze:'守りつつ、こちらを遅くする',vanish:'姿を消して毒をまく'};
function upStats(U){const o=U.opp,B=withHome(buildStats(o.base,o.evos,o.mut,o.god,o.bond,o.pers,o.awk),o);const b=STEPS[U.i]==='boss',m=mulOf(S.run||{},b,b&&!!(S.run&&S.run.challenge),U.i);if(m.h!==1||m.a!==1){B.hp=Math.round(B.hp*m.h);B.atk*=m.a;}return B;}
function estBattle(A,B,env){ // 目安（会心・回避・作戦の補正は入れない）
  const g=s=>{const k=(1+envBonus(s,env))*(s.home&&s.home===env?1.1:1);let v=s.spd*(env==='moon'?1.1:1);if(env==='glacier'&&!s.iceRes)v*=s.wing?0.9:0.75;return {hp:s.hp*k*(s.split?1.1:1),atk:s.atk*k,def:s.def*k,spd:v};};
  const a=g(A),b=g(B);if(A.hpr!=null)a.hp*=A.hpr;const d=(x,y,X,Y)=>x.atk*20/(20+y.def)*elemMult(X.els,Y.els)*(X.split?2:1);
  return {hp:[a.hp,b.hp].map(Math.round),dmg:[d(a,b,A,B),d(b,a,B,A)].map(Math.round),turn:Math.round(10*a.spd/b.spd),ratio:a.spd/b.spd};}
function spTurn(B,ratio,A){let s=0;for(let n=1;n<20;n++){s+=20+B.spGain;if(s>=100)return n;s+=6*0.8*ratio*(A.split?2:1);}return 20;}
function foreBox(A,A2,B,env,dir){
  const e=estBattle(A,B,env),f=A2?estBattle(A2,B,env):e,d=DIRECTIVES[dir]||DIRECTIVES.first,ch=(x,y,u)=>x===y?`<b>${x}${u}</b>`:`${x}${u}→<b class="${y>x?'good':'bad'}">${y}${u}</b>`,chr=(x,y)=>x===y?`<b>${x}</b>`:`${x}→<b class="${y<x?'good':'bad'}">${y}</b>`;
  return `<div class="fore"><b class="foh">相手の予告</b>
  <div><span>作戦</span><p><b>${d.name}</b>（${DIR_GN[DIR_G[dir]]||DIR_GN.atk}）　${dir==='hold'?'必殺をためておき、威力2.6倍で撃つ':d.desc}<br><small class="note">「${DIR_GN[DIR_WIN[DIR_G[dir]||'atk']]}」の作戦に強く、「${DIR_GN[Object.keys(DIR_WIN).find(k=>DIR_WIN[k]===(DIR_G[dir]||'atk'))]}」の作戦に弱い</small></p></div>
  <div><span>必殺</span><p><b>${esc(B.ab.n)}</b>（${AB_KIND[B.ab.k]||''}）　${dir==='hold'?'あなたのHPが65%を切るまで温存する':`だいたい${spTurn(B,f.ratio,A2||A)}回目の行動`}</p></div>
  <div><span>速さ</span><p>相手が10回動くあいだに、あなたは${ch(e.turn,f.turn,'回')}</p></div>
  <div><span>威力</span><p>あなた ${ch(e.dmg[0],f.dmg[0],'')}（相手のHP ${e.hp[1]}）<br>相手 ${chr(e.dmg[1],f.dmg[1])}（あなたのHP ${ch(e.hp[0],f.hp[0],'')}）</p></div></div>`;}
function oppStats(c){const B=buildStats(c.opp.base,c.opp.evos,c.opp.mut,c.opp.god,c.opp.bond,c.opp.pers,c.opp.awk);if(c.storyBoss){B.hp=Math.round(B.hp*c.storyBoss);B.atk*=1+(c.storyBoss-1)/2;return B;}if(c.raidBoss){B.hp=4000;B.atk*=1.15;return B;}if(c.mul){if(c.mul.h!==1||c.mul.a!==1){B.hp=Math.round(B.hp*c.mul.h);B.atk*=c.mul.a;}return B;}if(c.boss&&!c.chal){B.hp=Math.round(B.hp*1.1);B.atk*=1.08;}return B;}
function recommend(r){const c=r.cur,A=withHp(withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r),r),B=oppStats(c),out={};
  Object.keys(DIRECTIVES).forEach(d=>{let w=0;for(let i=0;i<16;i++){if(simulate(A,B,c.env,9001+i*7919,d,c.opp.dir).winner===0)w++;}out[d]=Math.round(w/16*100);});return out;}
function startBattle(dir,fixedSeed){
  sndInit();const r=S.run;const c=r.cur;
  const A=withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r),B=oppStats(c);withHp(A,r);
  const seed=fixedSeed!=null?fixedSeed:(r.rng()*4294967296)>>>0;
  const res=simulate(A,B,c.env,seed,dir,c.opp.dir);
  c.res=res;c.A=A;c.B=B;c.dir=dir;c.seed=seed;
  saveRun('battle',{dir,seed});
  if(!r.replay)addTags(r.evos);
  render(`<div class="arena env-${c.env}">${arenaScene(c.env)}<div class="top"><span class="clock">0.0秒</span><span>${ENVS[c.env].name}</span><button class="mini" onclick="toggleSound()" id="snd">${SND.on?'音あり':'音なし'}</button><button class="mini" onclick="toggleSpeed()" id="spd">${S.speed}倍速</button><button class="mini" onclick="skipBattle()">スキップ</button></div>
  <div class="side s1"><div class="hpw"><b>${esc(c.oName)}</b><div class="hp" id="hp1"></div><div class="spb"><i id="sp1"></i></div></div><div class="fsv" id="f1">${creatureSVG(c.opp.base,c.opp.evos,{cls:'flip',mut:c.opp.mut,god:c.opp.god,bond:c.opp.bond,lim:c.opp.lim,awk:c.opp.awk,skin:c.opp.skin,pers:c.opp.pers,faces:true})}</div></div>
  <div class="mid" id="msg"></div>
  <div class="side s0"><div class="fsv" id="f0">${creatureSVG(r.base,r.evos,{mut:r.mut,god:r.god,bond:r.bond,lim:r.lim,awk:r.awk,skin:r.skin,pers:r.pers,faces:true})}</div><div class="hpw"><b>${esc(r.myName||creatureName(r.base,r.evos,r.mut,r.god))}</b><div class="hp" id="hp0"></div><div class="spb"><i id="sp0"></i></div></div></div>
  <div class="flash" id="flash"></div></div>`);
  drawHP(res.events[0]?res.events[0].hp:[[A.hp],[B.hp]]);
  play(res);
}

// ---------- results ----------
function whyBlock(res,c,win){
  const mine=reasons(res,0,c.env,c.A,c.B),theirs=reasons(res,1,c.env,c.B,c.A);
  const why=win?mine:theirs;
  return {theirs,html:`<div class="why"><h3>${win?'勝因':'敗因'}</h3><ul>${why.map(x=>`<li>${esc(x.t)}</li>`).join('')}</ul></div>
  ${!win?`<div class="sug"><small>次に試すなら</small>${SUG[theirs[0].k]}</div>`:''}
  <p class="note">戦闘時間 ${res.dur.toFixed(1)}秒${res.reason==='time'?'（時間切れ判定）':''} ／ 指令「${DIRECTIVES[c.dir].name}」</p>`};
}
function showResult(){
  const r=S.run,c=r.cur,res=c.res,win=res.winner===0;
  const wb=whyBlock(res,c,win);
  r.wonLast=win&&!c.boss;r.lastLoss=win?null:wb.theirs[0].k;if(!win)r.lostAny=true;r.log.push({win,boss:c.boss});
  if(r.replay)return showReplayResult(win,wb);
  if(!c.boss){
    if(!win&&!r.fromSpec&&!r.replay){r.tries=(r.tries||0)+1;
      if(r.tries>=triesOf(r)){clearRun();r.final={base:r.base,evos:r.evos.slice(),mut:r.mut,env:c.env,dir:c.dir,win:false,god:r.god,awk:r.awk,pers:r.pers,lim:r.lim};const ok=saveSpecimen(),td=todayEnd(r,false,res);wkRun(r,false);
        render(`${progress()}<div class="panel res"><div class="big lose">研究失敗</div>${td}${wb.html}<p class="note">${triesOf(r)}回続けて負けたため、この研究はここで終わり。${ok?'育てた生物は図鑑に残した。':''}次の相手の属性・相性を見て、特性の指名や組み合わせボーナスで備えよう。</p><button class="btn main" onclick="newRun()">新しい研究を始める</button><button class="btn" onclick="showTitle()">ホームへ</button></div>`);return;}
      saveRun('pre');
      render(`${progress()}<div class="panel res"><div class="big lose">敗北</div>${wb.html}<p class="env-note" style="--c:#f87171">勝たないと次の進化へ進めない。同じ相手にあと<b>${triesOf(r)-r.tries}回</b>再挑戦できる（${triesOf(r)}回負けると研究失敗）。</p><button class="btn main" onclick="retryBattle()">作戦を変えて再挑戦</button></div>`);return;}
    r.tries=0;const rw=r.fromSpec||r.replay?'':routeWin(r,res);saveRun('next',null,r.step+1);
    render(`${progress()}<div class="panel res"><div class="big ${win?'win':'lose'}">${win?'勝利':'敗北'}</div>${wb.html}<p class="note">${rw}${dOf(r)>=9?'':'勝利ボーナス：次の進化候補が4つ'}</p><button class="btn main" onclick="afterBattle()">次の進化へ</button></div>`);
    return;
  }
  if(!r.fromSpec)clearRun();
  const name=r.myName||creatureName(r.base,r.evos,r.mut,r.god),rar=rarityOf(r.evos,r.mut,r.god);
  if(r.specK){addAff(r.specK,'battle');if(win&&c.chal)addDiary(r.specK,'挑戦状の対戦で'+c.oName+'に勝った');}
  if(r.raid)return showRaidResult(res);
  if(!r.fromSpec&&!r.replay&&win&&c.env==='moon'&&r.evos.some(e=>EVO[e].tag==='wing'))r.lim='moon';
  const newGod=!r.fromSpec&&!r.replay&&!r.god&&isGod(r.evos,win,res.final[0]);if(newGod)r.god=1;
  const awkWin=res.awaken[0]&&(win||(r.raid&&res.final[0]>0));
  let newAwk=false;if(!r.fromSpec&&!r.replay&&awkWin&&!r.awk){r.awk=true;newAwk=true;}
  if(r.fromSpec&&r.specK&&awkWin)specUpgrade(r.specK);
  if(newAwk&&!newGod)setTimeout(()=>bigReveal('awaken',{base:r.base,evos:r.evos,mut:r.mut,awk:true},'覚醒'+creatureName(r.base,r.evos,r.mut),'逆境で目覚めた ― 能力+10%、これからも覚醒しやすい'),50);
  let found=[];
  if(!r.fromSpec){
    const dex=loadDex();
    [...dexIds(r.base,r.evos,r.mut,c.env,win,r.god),...(r.lim?['x:'+r.lim]:[]),...(r.god===2&&findSpecial(r.evos)?['u:'+findSpecial(r.evos).id]:[])].forEach(id=>{if(!dex[id]){found.push(id);dex[id]={c:0,w:0,base:r.base,evos:r.evos.slice(),mut:r.mut,god:r.god,bond:r.bond,lim:r.lim,awk:r.awk,skin:r.skin,pers:r.pers};}dex[id].c++;if(win)dex[id].w++;});
    saveDex(dex);lsSet('ea_runs',runsDone()+1);setTimeout(checkAch,found.length?4500:600);
  }
  r.final={base:r.base,evos:r.evos.slice(),mut:r.mut,god:r.god||0,awk:!!r.awk,pers:r.pers,lim:r.lim||null,env:c.env,dir:c.dir,win};
  if(newGod)setTimeout(()=>godOverlay(r),50);
  let prog='';
  if(!r.fromSpec){
    const before=rankOf(xp());let gain=10+(win?20:0)+found.length*15+(r.today?10:0);gain=Math.round(gain*(1+0.1*(dOf(r)-1)));
    const newly=[];
    lsSet('ea_xp',xp()+gain);const after=rankOf(xp());
    if(win){reqAdd('win');elemsOf(r.evos).forEach(e=>reqAdd('win_'+e));if(r.today)reqAdd('dailywin');}try{if(powerOf(withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r))>=450)reqAdd('pow450');}catch(e){}
    if(!c.chal)lsSet('ea_streak',win?lsGet('ea_streak',0)+1:0);
    const nm=nearMiss(r.evos);
    const dw=win?diffWin(r):'';const te=todayEnd(r,win,res);wkRun(r,win);prog=`${te}${dw}<div class="gain">研究ポイント +${gain}${newly.length?`<small>テーマ達成：${newly.map(t=>t.t).join('、')}</small>`:''}</div>
    ${after.lv>before.lv?`<div class="rankup">研究ランクUP！ Lv${after.lv} ${after.name}${PERKS[after.lv]?`<small>解放：${PERKS[after.lv]}</small>`:''}</div>`:''}
    ${nm.length?`<div class="near"><small>惜しい！</small>${nm.map(esc).join('<br>')}</div>`:''}`;
  }
  const s=withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r);const wins=r.log.filter(x=>x.win).length;
  const title=newGod?'神格化':c.chal?(win?'挑戦に勝利':'挑戦に敗北'):('最終試験 '+(win?'合格':'不合格'));
  const newNames=found.map(id=>DEX.find(e=>e.id===id)).filter(Boolean).map(e=>e.name);
  let actions='';
  if(c.chal){actions=`<button class="btn main" onclick="copyResultLink(this)">結果リンクをコピーして送る</button>`;}
  if(r.today){actions+=`${todayState()?`<button class="btn main" onclick="copyToday(this)">今日の結果をコピーして送る</button>`:''}<button class="btn" onclick="showToday()">今日の順位を見る</button>`;}
  if(!r.fromSpec){const ok=saveSpecimen();actions+=ok?`<p class="newfind">図鑑に登録した（お世話・カード・仲間との対戦に使える）</p>${pendBtn()}<button class="btn" onclick="showCare(0)">この子のお世話をする</button>`:`<p class="note warn">図鑑がいっぱい（${SPEC_MAX}体）なので登録できなかった。図鑑で手放してから育成してね。</p>`;}
  render(`<div class="panel res"><div class="big ${win?'win':'lose'}">${title}</div>
  ${newNames.length?`<div class="newfind">図鑑に新登録：${newNames.map(esc).join('、')}</div>`:''}
  <div class="card r${rar}"><div class="cardh"><span class="rar r${rar}">${rar}</span>${newNames.length?'<span class="new">新発見</span>':''}</div><div class="csv">${creatureSVG(r.base,r.evos,{mut:r.mut,god:r.god,bond:r.bond,lim:r.lim,awk:r.awk,skin:r.skin,pers:r.pers})}</div><h3>${esc(name)}</h3>
  <div class="hist">${r.evos.map((id,i)=>`<span class="chip" style="--c:${TAGS[EVO[id].tag].c}">${i+1}. ${i===r.mut?'変異・':''}${EVO[id].name}</span>`).join('')}</div>${statRows(s)}
  <p class="note">${r.fromSpec?'':`戦績 ${wins}勝${r.log.length-wins}敗 ／ `}遺伝子負荷 ${loadOf(r.evos)}/${LOAD_CAP}${s.over?'（暴走）':''}</p></div>
  ${prog}${wb.html}${actions}<textarea id="copybox" hidden readonly></textarea>
  <button class="btn ${actions?'':'main'}" onclick="newRun()">別の進化を試す</button><button class="btn" onclick="showTitle()">ホームへ</button></div>`);
}
function afterBattle(){S.run.step++;nextStep();}
function retryBattle(){showPre(false);}
function pickDir(k,el){document.querySelectorAll('.dirs .dir').forEach(b=>b.classList.remove('picked'));el.classList.add('picked');S.dirPick=k;
  setBar(`<button class="btn main" onclick="startBattle(S.dirPick)">作戦「${DIRECTIVES[k].name}」で戦う</button>`);}

// ---------- specimens ----------
function pendBtn(){const id=lsGet('ea_pendg',null),g=id&&groups()[id];if(!g)return '';return `<button class="btn main big2" onclick="joinPending()">この子で「${esc(g.n)}」に出場する</button>`;}
function joinPending(){const id=lsGet('ea_pendg',null);lsSet('ea_pendg',null);S.fromLink=true;if(groups()[id])joinGroup(id,0);else showTitle();}
function saveSpecimen(){
  const r=S.run,f=r.final,a=loadSpecs();
  if(r.saved)return true;if(a.length>=SPEC_MAX)return false;r.saved=true;
  a.unshift({k:Date.now().toString(36),base:f.base,evos:f.evos,mut:f.mut,env:f.env,dir:f.dir,custom:'',fav:false,win:f.win,god:f.god,awk:f.awk,pers:f.pers,lim:f.lim,date:todayStr(),...(f.win&&dOf(r)>1?{df:dOf(r)}:{}),diary:[{d:todayStr(),t:`誕生。${ENVS[f.env].name}の最終試験に${f.win?'合格':'挑戦'}した`},...(f.god?[{d:todayStr(),t:'神格化した'}]:[]),...(f.lim?[{d:todayStr(),t:'月面に適応し、月光種になった'}]:[]),...(r.inh&&f.evos.includes(r.inh.id)?[{d:todayStr(),t:`${r.inh.n}から「${EVO[r.inh.id].name}」を受け継いだ`}]:[])]});
  saveSpecs(a);return true;
}
function renameSpec(i){const a=loadSpecs();a[i].custom=($('#nm').value||'').trim().slice(0,12);saveSpecs(a);showSpecs();}
function favSpec(i){const a=loadSpecs();a[i].fav=!a[i].fav;saveSpecs(a);showSpecs();}
function delSpec(i,btn){if(btn.dataset.ok){if(loadSpecs()[i]&&loadSpecs()[i].fav){btn.textContent='★を外してから';return;}const a=loadSpecs();a.splice(i,1);saveSpecs(a);showSpecs();}else{btn.dataset.ok=1;btn.textContent='本当に手放す？';}}

// ---------- tactic ranking (specimens) ----------
function specSig(a){return a.map(s=>s.k+s.evos.join('')).join('|');}
function tacticTable(specs,dir){
  const L=specs.map((sp,i)=>({i,sp,w:0,l:0,hp:0}));const envs=ENV5;
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)envs.forEach(env=>{
    const a=L[i].sp,b=L[j].sp,res=simulate(withHome(buildStats(a.base,a.evos,a.mut,a.god,a.bond,a.pers,a.awk),a),withHome(buildStats(b.base,b.evos,b.mut,b.god,b.bond,b.pers,b.awk),b),env,hashStr(a.k+b.k+env+dir),dir,dir);
    const wi=res.winner===0?i:j;L[wi].w++;L[res.winner===0?j:i].l++;L[i].hp+=res.final[0];L[j].hp+=res.final[1];});
  return L;
}
function showTactics(tab){
  const specs=loadSpecs();tab=tab||'all';
  if(specs.length<2){render(`<div class="panel"><h2>戦術別ランキング</h2><p class="note">生物が2体以上いると使える。</p><button class="btn main" onclick="showSpecs()">図鑑へ戻る</button></div>`);return;}
  const sig=specSig(specs);if(!S.tac||S.tac.sig!==sig)S.tac={sig,t:{}};
  const D=Object.keys(DIRECTIVES);
  const tabs=`<div class="ttabs">${[['all','総合'],...D.map(d=>[d,DIRECTIVES[d].name])].map(([k,n])=>`<button class="${k===tab?'on':''}" onclick="showTactics('${k}')">${n}</button>`).join('')}</div>`;
  const need=tab==='all'?D:[tab];const todo=need.filter(d=>!S.tac.t[d]);
  if(todo.length){
    render(`<div class="panel"><h2>戦術別ランキング</h2>${tabs}<p class="note" id="tp">対戦を計算中… 0/${need.length}</p></div>`);
    let k=0;const step=()=>{if(!$('#tp'))return;const d=todo[k];S.tac.t[d]=tacticTable(specs,d);k++;const p=$('#tp');if(p)p.textContent=`対戦を計算中… ${need.length-todo.length+k}/${need.length}`;if(k<todo.length)setTimeout(step,0);else showTactics(tab);};setTimeout(step,30);return;
  }
  let rows,head;
  if(tab==='all'){
    rows=specs.map((sp,i)=>{let w=0,l=0,best=D[0];D.forEach(d=>{const e=S.tac.t[d][i];w+=e.w;l+=e.l;if(e.w>S.tac.t[best][i].w)best=d;});return {sp,w,l,best};}).sort((a,b)=>b.w-a.w);
    head='全8戦術・5環境で全員が同じ戦術を使って総当たりした合計。「得意」はいちばん勝てた戦術。';
  }else{
    rows=S.tac.t[tab].slice().sort((a,b)=>b.w-a.w||b.hp-a.hp);head=`全員が「${DIRECTIVES[tab].name}」（${DIRECTIVES[tab].desc}）で、5つの環境で総当たり。`;
  }
  render(`<div class="panel"><h2>戦術別ランキング</h2>${tabs}<p class="note">${head}</p>
  <div class="rank-t">${rows.map((e,i)=>`<div class="rk"><span class="no n${i+1}">${i+1}</span><div class="dsv">${creatureSVG(e.sp.base,e.sp.evos,{mut:e.sp.mut,god:e.sp.god,bond:e.sp.bond,lim:e.sp.lim,awk:e.sp.awk,skin:e.sp.skin,pers:e.sp.pers})}</div><div class="who"><b>${esc(specName(e.sp))}</b><small>${e.best?'得意：'+DIRECTIVES[e.best].name:chipsText(e.sp.evos)}</small></div><span class="wl">${e.w}勝<small>${e.l}敗</small></span></div>`).join('')}</div>
  <button class="btn main" onclick="showSpecs()">図鑑へ戻る</button></div>`);
}
function chipsText(evos){return evos.map(id=>TAGS[EVO[id].tag].n).join('・');}

// ---------- care / bond ----------
const BOND_T=[15,40,75,120,175,240,315,400,500,620];
function bondLv(a){let l=0;BOND_T.forEach((t,i)=>{if(a>=t)l=i+1;});return l;}
const CARE={pet:{n:'なでる',max:5,pt:2},food:{n:'ごはんをあげる',max:1,pt:6},play:{n:'いっしょに遊ぶ',max:1,pt:6},battle:{n:'いっしょに戦う',max:3,pt:3},talk:{n:'なかまと話す',max:1,pt:4}};
const TALK={pet:['えへへ、くすぐったい','もっとなでて！','うれしいな','ごろごろ…'],food:['おいしい！','もぐもぐ…しあわせ','これ大好き！'],play:['たのしかった！','もう一回！','いっしょだと元気が出る'],battle:['いっしょに戦えてうれしい','もっと強くなるね']};
function addAff(k,kind){const a=lsGet('ea_spec',[]);const sp=a.find(x=>x.k===k);if(!sp)return null;const d=todayStr();if(!sp.care||sp.care.d!==d)sp.care={d,pet:0,food:0,play:0,battle:0};
  sp.care[kind]=sp.care[kind]||0;if(sp.care[kind]>=CARE[kind].max)return null;const before=bondLv(sp.aff||0);sp.care[kind]++;sp.aff=(sp.aff||0)+Math.round(CARE[kind].pt*(1+0.5*labLv('care')));sp.last=Date.now();const up=bondLv(sp.aff)>before;if(up){sp.diary=sp.diary||[];sp.diary.push({d,t:'愛着度がLv'+bondLv(sp.aff)+'になった'});}lsSet('ea_spec',a);return {up,lv:bondLv(sp.aff)};}
function specUpgrade(k){const a=lsGet('ea_spec',[]);const sp=a.find(x=>x.k===k);if(!sp)return;let kind=null;
  if(!sp.awk){sp.awk=true;kind='awaken';}
  if(!kind)return;sp.diary=sp.diary||[];sp.diary.push({d:todayStr(),t:kind==='ultra'?'超・神化した':'覚醒体になった'});lsSet('ea_spec',a);
  const dex=loadDex();if(kind==='ultra'){const s2=findSpecial(sp.evos);if(s2&&!dex['u:'+s2.id]){dex['u:'+s2.id]={c:1,w:1,base:sp.base,evos:sp.evos,mut:sp.mut,god:2};saveDex(dex);setTimeout(checkAch,4500);}}
  const L=loadSpecs().find(x=>x.k===k);setTimeout(()=>bigReveal(kind,L,specName(L),kind==='ultra'?'神が覚醒した ― 全能力+15%':'逆境で目覚めた ― 能力+10%'),60);}
function addDiary(k,t){const a=lsGet('ea_spec',[]);const sp=a.find(x=>x.k===k);if(!sp)return;sp.diary=sp.diary||[];const d=todayStr();if(sp.diary.some(x=>x.d===d&&x.t===t))return;sp.diary.push({d,t});if(sp.diary.length>40)sp.diary.splice(1,1);lsSet('ea_spec',a);}
function moodOf(sp){const days=sp.last?(Date.now()-sp.last)/864e5:0;return days>2?'さみしそう…':sp.bond>=6?'とてもなついている':sp.bond>=3?'なついている':'まだ少し緊張している';}
function showCare(i,msg){
  const sp=loadSpecs()[i];if(!sp)return showSpecs();if(!msg){msg=sp.last&&(Date.now()-sp.last)>2*864e5?'…さみしかった。でも来てくれた！':pline('hello',persOf(sp));setTimeout(()=>speak(msg,persOf(sp),sp.base),250);}const d=todayStr();const c=sp.care&&sp.care.d===d?sp.care:{pet:0,food:0,play:0,battle:0};
  const lv=sp.bond,cur=sp.aff||0,lo=lv?BOND_T[lv-1]:0,hi=BOND_T[lv]||lo;
  render(`<div class="panel care"><h2>${esc(specName(sp))}のお世話</h2>
  <div class="carebox" onclick="careDo(${i},'pet')"><div class="csv big" id="cb">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:lv,awk:sp.awk,skin:sp.skin,pers:sp.pers,lim:sp.lim,faces:true,mood:sp.last&&(Date.now()-sp.last)>864e5?'sad':(new Date().getHours()<5?'sleepy':null)})}</div><div class="talk" id="talk">${esc(msg||moodOf(sp))}</div></div>
  <div class="bond"><span>愛着度 <b>Lv${lv}</b></span><span class="hearts">${'♥'.repeat(lv)}${'♡'.repeat(10-lv)}</span>${hi>lo?`<div class="bar"><i style="width:${(cur-lo)/(hi-lo)*100}%"></i></div><small>次のLvまで ${hi-cur}</small>`:'<small>最大</small>'}
  <small>能力+${(lv*1.5).toFixed(1).replace('.0','')}%（最大Lv10で+15%）${lv<3?'／Lv3でリボン':lv<6?'／Lv6でハートのバッジ':lv<10?'／Lv10で花かんむり':''}</small></div>
  <div class="cares">${['pet','food','play',...(loadSpecs().length>1?['talk']:[])].map(k=>`<button class="btn ${(c[k]||0)<CARE[k].max?'':'done'}" ${(c[k]||0)<CARE[k].max?'':'disabled'} onclick="${k==='talk'?`chat(${i})`:`careDo(${i},'${k}')`}">${CARE[k].n}<small>${(c[k]||0)<CARE[k].max?`残り${CARE[k].max-(c[k]||0)}回`:'今日はおしまい'}</small></button>`).join('')}</div>
  <p class="note">体をタップしてもなでられる。挑戦状やチームで一緒に戦うと1日3回まで愛着度が上がる。お世話は1日ごとに回復する。</p>
  ${sp.pers!=null&&PERS[sp.pers]?`<p class="pers">性格：<b>${PERS[sp.pers].n}</b>　${PERS[sp.pers].d}</p>`:''}
  ${statRows(withHome(buildStats(sp.base,sp.evos,sp.mut,sp.god,sp.bond,sp.pers,sp.awk),sp))}
  ${sp.parents?`<p class="note">親：${esc(sp.parents)}（第${sp.gen||2}世代）</p>`:''}
  ${trialBtn(sp,i)}
  <button class="btn" onclick="showTree(${i})">家系図を見る</button>
  ${skinsUnlocked().length?`<h2>色違い</h2><div class="skins"><button class="mini ${sp.skin?'':'on'}" onclick="setSkin(${i},null)">元の色</button>${skinsUnlocked().map(z=>`<button class="mini ${sp.skin===z.id?'on':''}" onclick="setSkin(${i},'${z.id}')"><i style="background:${z.body==='rainbow'?'linear-gradient(90deg,#f9a8d4,#fde047,#86efac,#93c5fd)':z.body}"></i>${z.n}</button>`).join('')}</div>`:'<p class="note">図鑑の分類を半分埋めると、色違いが使えるようになる。</p>'}
  ${sp.diary&&sp.diary.length?`<h2>成長日記</h2><div class="diary">${sp.diary.slice().reverse().slice(0,10).map(x=>`<div><span>${x.d.slice(4,6)}/${x.d.slice(6)}</span>${esc(x.t)}</div>`).join('')}</div>`:''}
  <button class="btn" onclick="showSpecs()">図鑑へ戻る</button><button class="btn" onclick="showTitle()">ホームへ</button></div>`);
}
function careDo(i,kind){
  const sp=loadSpecs()[i];if(!sp)return;const r=addAff(sp.k,kind);
  if(!r){const t=$('#talk');const s2=kind==='pet'?'えへへ、今日はもう満足！':'今日はもうおしまい、また明日ね';if(t)t.textContent=s2;speak(s2,persOf(sp),sp.base);return;}
  reqAdd('care');
  let msg=pline(kind,persOf(sp));if(r.up)msg=`愛着度がLv${r.lv}になった！ 能力+${(r.lv*1.5).toFixed(1).replace('.0','')}%`;
  showCare(i,msg);speak(msg,persOf(sp),sp.base);const b=$('#cb');if(b){b.classList.add('happy');setTimeout(()=>b.classList.remove('happy'),1800);anim(b,kind==='play'?'hop':'squish');for(let k=0;k<(r.up?6:3);k++)setTimeout(()=>{const h=document.createElement('div');h.className='heart';h.textContent='♥';h.style.left=(30+Math.random()*40)+'%';b.appendChild(h);setTimeout(()=>h.remove(),1100);},k*120);}
  try{navigator.vibrate&&navigator.vibrate(r.up?[30,40,60]:12);}catch(_){}
}

// ---------- 図鑑の達成報酬 ----------
const SKINS=[{id:'pastel',n:'パステル',cat:'base',body:'#fbcfe8'},{id:'night',n:'夜光',cat:'special',body:'#3730a3',glow:true},{id:'gold',n:'金色',cat:'rare',body:'#fcd34d'},{id:'camo',n:'迷彩',cat:'env',body:'#84cc16'},{id:'plat',n:'白金',cat:'god',body:'#e2e8f0'},{id:'rainbow',n:'虹色',cat:'ultra',body:'rainbow'},{id:'moonc',n:'月色',cat:'limited',body:'#ddd6fe'}];
const ACH_TOTAL=[[10,'見習い採集家'],[25,'図鑑マニア'],[50,'進化博士'],[80,'伝説の研究者']];
function achList(){const dex=loadDex(),n=Object.keys(dex).filter(k=>DEX.some(e=>e.id===k)).length,out=[];
  ACH_TOTAL.concat([[DEX.length,'図鑑の神']]).forEach(([v,t])=>out.push({id:'t'+v,kind:'title',label:`合計${v}種を発見`,reward:'称号「'+t+'」',title:t,cur:n,need:v}));
  Object.entries(CAT).forEach(([k,nm])=>{const all=DEX.filter(e=>e.cat===k).length,got=DEX.filter(e=>e.cat===k&&dex[e.id]).length,sk=SKINS.find(z=>z.cat===k);
    out.push({id:'h'+k,kind:'skin',label:`${nm}を半分発見`,reward:'色違い「'+sk.n+'」',skin:sk.id,cur:got,need:Math.ceil(all/2)});
    out.push({id:'f'+k,kind:'title',label:`${nm}をすべて発見`,reward:'称号「'+nm+'マスター」',title:nm+'マスター',cur:got,need:all});});
  return out;}
function skinsUnlocked(){const a=lsGet('ea_ach',[]),o=lsGet('ea_shop',[]);return SKINS.filter(z=>a.includes('h'+z.cat)||o.includes(z.id));}
function checkAch(){const got=lsGet('ea_ach',[]);const fresh=achList().filter(a=>a.cur>=a.need&&!got.includes(a.id));if(!fresh.length)return;
  lsSet('ea_ach',got.concat(fresh.map(a=>a.id)));const tl=lsGet('ea_titles',[]);fresh.forEach(a=>{if(a.title&&!tl.includes(a.title))tl.push(a.title);});lsSet('ea_titles',tl);
  fresh.forEach((a,i)=>setTimeout(()=>toast(`図鑑ボーナス！ ${a.label}`,a.reward+(a.kind==='skin'?' が使えるようになった（お世話の画面で変更）':' を手に入れた')),i*2600));}
function toast(t,s){const d=document.createElement('div');d.className='toast';d.innerHTML=`<b>${esc(t)}</b><span>${esc(s)}</span>`;document.body.appendChild(d);chime([784,988,1175],90,.04);setTimeout(()=>d.remove(),2500);}
function achBlock(){const a=achList(),got=lsGet('ea_ach',[]);return `<details class="guide"><summary>達成報酬（${got.length}/${a.length}）</summary><div class="achs">${a.map(x=>`<div class="${got.includes(x.id)?'ok':''}"><b>${got.includes(x.id)?'✔ ':''}${x.label}</b><small>${x.reward}</small><div class="bar"><i style="width:${Math.min(100,x.cur/x.need*100)}%"></i></div><small>${Math.min(x.cur,x.need)}／${x.need}</small></div>`).join('')}</div></details>`;}
function setSkin(i,id){const a=lsGet('ea_spec',[]);if(!a[i])return;a[i].skin=id||null;lsSet('ea_spec',a);showCare(i,id?'どう？似合う？':'いつもの色にもどった');}

// ---------- 家系図 ----------
function nodeHTML(n,cls,label){if(!n)return `<div class="fnode none ${cls||''}"><small>${label||'不明'}</small></div>`;return `<div class="fnode ${cls||''}"><div class="dsv">${creatureSVG(n.base,n.evos,{mut:n.mut,god:n.god,awk:n.awk,skin:n.skin,pers:n.pers})}</div><b>${esc(n.n)}</b>${label?`<small>${label}</small>`:''}</div>`;}
// 起源：第1世代には土地にもとづく「デフォルトの祖先」を設定。交配するとその下に家系が足されていく
function ancNode(o){return Object.assign({mut:-1,god:0,awk:0,skin:null,pers:hashStr(o.k)%6,anc:true},o);}
function defaultParents(n){
  const R=n.reg?REGIONS.find(r=>r.id===n.reg):regionOf(n),rg=mulberry32(hashStr(String(n.k)+'anc')),pl=()=>R.places[Math.floor(rg()*R.places.length)];
  if(n.lv===1)return [ancNode({k:n.k+'g1',n:R.n+'の主・'+R.boss,base:R.base,evos:[R.el],god:1,lv:2,role:'土地の主'}),ancNode({k:n.k+'g2',n:pl()+'の土地神の欠片',base:Object.keys(BASES)[Math.floor(rg()*5)],evos:[],lv:2,role:'主の欠片'})];
  if(n.lv>=2)return [null,null];
  const el=elemsOf(n.evos||[])[0]||R.el,K=Object.keys(BASES),pb=BASES[n.base]&&BASES[n.base].hy?BASES[n.base].hy:[n.base,K[Math.floor(rg()*5)]];
  const el2=rg()<.6?el:EL_COMMON[Math.floor(rg()*5)];
  return [ancNode({k:n.k+'p1',n:pl()+'の野生の'+TAGS[el].pre+BASES[pb[0]].name,base:pb[0],evos:[el],lv:1,env:n.env,reg:R.id,role:'野生の祖先'}),ancNode({k:n.k+'p2',n:pl()+'の野生の'+TAGS[el2].pre+BASES[pb[1]].name,base:pb[1],evos:[el2],lv:1,env:n.env,reg:R.id,role:'野生の祖先'})];
}
function originText(sp){const R=regionOf(sp),pl=placeOf(sp),el=elemsOf(sp.evos)[0],en=el?EL_NAME[el]:'まだ名もない';
  let t=`${R.n}の主「${R.boss}」が眠りについたとき、その力のかけらが${pl}の地に落ちた。かけらは${en}の気配をまとい、野生の生き物たちの血を借りて、ひとつの命になった。`;
  if(sp.parents)t=`遠い祖先は、${R.n}の主のかけらから生まれた野生の生き物たち。その血は代を重ね、${sp.parents}のあいだに、この子が生まれた。`;
  if(sp.god===2)t+='そして研究者と歩んだ日々の果てに、八つの主を束ねる大御神へと至った。';else if(sp.god)t+=`やがて研究者と心を通わせ、${R.n}の新しい主として神に還った。`;
  return t;}
function showTree(i){
  const a=loadSpecs(),sp=a[i];if(!sp)return showZukan('mine');
  const live=k=>a.find(z=>z.k===k);
  let par=(sp.ps||[]).map((p,j)=>{const L=live(p.k);return L?{k:L.k,n:specName(L),base:L.base,evos:L.evos,mut:L.mut,god:L.god,awk:L.awk,skin:L.skin,pers:L.pers,env:L.env,ps:L.ps||p.ps||[],gone:false}:Object.assign({},p,{gone:true});});
  const isAnc=!par.length;if(isAnc)par=defaultParents(Object.assign({},sp,{lv:0}));
  const gp=par.map(p=>p.ps&&p.ps.length?p.ps:defaultParents(Object.assign({},p,{lv:p.anc?p.lv:0})));
  const kids=a.filter(z=>(z.pk||[]).includes(sp.k));
  const src=sp.src||'';const col={a:'#f9a8d4',b:'#93c5fd',n:'#fde047'};
  const inh=sp.evos.map((e,j)=>`<span class="chip" style="--c:${col[src[j]]||TAGS[EVO[e].tag].c}">${EVO[e].name}${src[j]==='a'?'（父方）':src[j]==='b'?'（母方）':src[j]==='n'?'（新しい性質）':''}</span>`).join('');
  const lab=(p,j)=>p.anc?p.role:(j?'母方':'父方')+(p.gone?'（手放した）':'');
  render(`<div class="panel"><h2>${esc(specName(sp))}の家系図</h2>
  <p class="story-t">${esc(originText(sp))}</p>
  <div class="frow gp">${gp.map(g=>g.map(q=>nodeHTML(q,'sm '+(q&&q.anc?'anc':''),q?(q.anc?q.role:'祖父母'):'')).join('')).join('')}</div><div class="fline"></div>
  <div class="frow">${par.map((p,j)=>nodeHTML(p,p.anc?'anc':'',lab(p,j))).join('')}</div><div class="fline"></div>
  <div class="frow">${nodeHTML({n:specName(sp),base:sp.base,evos:sp.evos,mut:sp.mut,god:sp.god,awk:sp.awk,skin:sp.skin,pers:sp.pers},'me','第'+(sp.gen||1)+'世代')}</div>
  ${isAnc?'<p class="note" style="text-align:center">金の枠は、土地にまつわる「起源の祖先」。交配すると、この下に家系が増えていく。</p>':''}
  ${src?`<p class="note">受け継いだ性質（ピンク＝父方、青＝母方、金＝新しい性質）</p><div class="chips" style="justify-content:center">${inh}</div>`:''}
  ${kids.length?`<div class="fline"></div><p class="note" style="text-align:center">子ども ${kids.length}体</p><div class="frow">${kids.map(z=>nodeHTML({n:specName(z),base:z.base,evos:z.evos,mut:z.mut,god:z.god,awk:z.awk,skin:z.skin,pers:z.pers},'sm','第'+(z.gen||2)+'世代')).join('')}</div>`:''}
  <button class="btn main" onclick="showCare(${i})">お世話にもどる</button></div>`);
}

// ---------- card ----------
function specCode(sp){return encodeCreature({win:sp.win,base:sp.base,evos:sp.evos,dir:sp.dir,env:sp.env,mut:sp.mut,god:sp.god,awk:sp.awk,skin:sp.skin,pers:sp.pers,bond:sp.bond,pers:sp.pers,name:specName(sp),player:playerName()});}
function challengeURL(sp){return PAGE_URL+'#c-'+specCode(sp);}
const CARD_FONT='"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP","Yu Gothic UI",sans-serif';
function showCard(i){
  const sp=loadSpecs()[i];
  render(`<div class="panel"><h2>生物カード</h2><div class="cardimg" id="ci"><p class="note">カードを作っています…</p></div>
  <p class="note">画像を長押し（パソコンでは右クリック）で保存できます。</p>
  <button class="btn main" onclick="copyChallenge(${i},this)">挑戦リンクをコピー</button><textarea id="copybox" hidden readonly></textarea>
  
  <button class="btn" onclick="showSpecs()">図鑑へ戻る</button></div>`);
  cardPNG(sp).then(u=>{const c=$('#ci');if(c)c.innerHTML=`<img src="${u}" alt="${esc(specName(sp))}のカード">`;}).catch(()=>{const c=$('#ci');if(c)c.innerHTML='<p class="note">この端末ではカード画像を作れなかった。</p>';});
}
function copyChallenge(i,btn){if(!playerName())return askPlayer(()=>showCard(i));const sp=loadSpecs()[i];copyText(`${playerName()}の「${specName(sp)}」に勝てる？\nしんか研究所 挑戦状\n${challengeURL(sp)}`,btn);}
function svgImg(svg,size){return new Promise((ok,ng)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=ng;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ',`<svg width="${size}" height="${size}" `));});}
async function cardPNG(sp){
  const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),F=CARD_FONT;
  const rar=rarityOf(sp.evos,sp.mut,sp.god),rc={N:'#8495ac',R:'#2c7da0',SR:'#7b5ba8',SSR:'#d2a21a',GOD:'#d2a21a',ULTRA:'#c94f3d'}[rar]||'#8495ac';
  g.fillStyle='#e8eef6';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.fillRect(50,50,W-100,H-100);g.fillStyle='#cddcef';g.fillRect(50,50,W-100,680);
  g.fillStyle=rc;g.fillRect(50,50,190,84);g.fillStyle='#fff';g.font=`700 46px ${F}`;g.textAlign='center';g.fillText(rar,145,109,170);
  g.fillStyle='#14294a';g.font=`700 32px ${F}`;g.textAlign='right';g.fillText('しんか研究所',W-85,108);
  const im=await svgImg(creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,lim:sp.lim,awk:sp.awk,skin:sp.skin,pers:sp.pers}),590);g.drawImage(im,(W-590)/2,120,590,590);
  g.textAlign='left';g.fillStyle='#14294a';g.font=`700 64px ${F}`;g.fillText(specName(sp),100,825,W-200);
  g.font=`500 30px ${F}`;g.fillStyle='#4a5d78';g.fillText(sp.evos.map((id,i)=>(i===sp.mut?'変異・':'')+EVO[id].name).join(' → '),100,880,W-200);
  const s=withHome(buildStats(sp.base,sp.evos,sp.mut,sp.god,sp.bond,sp.pers,sp.awk),sp);
  STAT_LABEL.forEach(([k,l,mx],i)=>{const y=930+i*56;g.fillStyle='#14294a';g.textAlign='left';g.font=`700 32px ${F}`;g.fillText(l,100,y+24);
    g.fillStyle='#d3dce8';g.fillRect(230,y,620,22);g.fillStyle='#2f72b8';g.fillRect(230,y,Math.min(1,s[k]/mx)*620,22);
    g.fillStyle='#14294a';g.textAlign='right';g.fillText(Math.round(s[k]),W-100,y+24);});
  g.fillStyle='#1d4f91';g.fillRect(50,1215,W-100,85);g.fillStyle='#fff';g.textAlign='center';g.font=`700 42px ${F}`;g.fillText('この生物に勝てる？',W/2,1272);
  return cv.toDataURL('image/png');
}

// ---------- challenge & replay ----------
function route(){
  const h=decodeURIComponent((location.hash||'').slice(1));
  if(h.startsWith('c-')){const c=decodeCreature(h.slice(2));if(c)return showChallenge(c);}
  if(h.startsWith('g-'))return openGroupLink(h.slice(2));
  if(h.startsWith('o-'))return openOnline(h.slice(2));
  if(h.startsWith('m-'))return showMove(h.slice(2));
  if(h.startsWith('r-')){const p=h.slice(2).split('-');const a=decodeCreature(p[0]),b=decodeCreature(p[1]),seed=parseInt(p[2],36);if(a&&b&&!isNaN(seed))return startReplay(a,b,seed);}
  showTitle();
}
function showChallenge(c){
  S.chal=c;const nm=c.name||creatureName(c.base,c.evos,c.mut,c.god),rar=rarityOf(c.evos,c.mut,c.god),specs=loadSpecs();
  render(`<div class="panel"><h2>${c.player?esc(c.player)+'から':''}挑戦状が届きました</h2>
  <div class="card r${rar}"><div class="cardh"><span class="rar r${rar}">${rar}</span></div><div class="csv">${creatureSVG(c.base,c.evos,{mut:c.mut,god:c.god,bond:c.bond,lim:c.lim,awk:c.awk,skin:c.skin,pers:c.pers})}</div><h3>${esc(nm)}</h3><div class="hist">${chips(c.evos)}</div>${statRows(withHome(buildStats(c.base,c.evos,c.mut,c.god,c.bond,c.pers,c.awk),c))}</div>
  <p class="env-note" style="--c:${ENVS[c.env].c}">戦場：<b>${ENVS[c.env].name}</b>　${ENVS[c.env].desc}</p>
  <p class="sub" style="text-align:center;font-size:20px;color:#f472b6;font-weight:900">この生物に勝てる？</p>
  <button class="btn main" onclick="newRun(null,{challenge:S.chal})">新しく育てて挑戦する（約4分）</button>
  ${specs.length?`<h2>図鑑の生物で挑戦する</h2><div class="specs">${specs.map((sp,i)=>`<div class="spec pick" onclick="chalWithSpec(${i})"><div class="dsv">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,lim:sp.lim,awk:sp.awk,skin:sp.skin,pers:sp.pers})}</div><div class="spi"><b>${esc(specName(sp))}</b><div class="chips">${chips(sp.evos)}</div></div></div>`).join('')}</div>`:''}
  <button class="btn" onclick="showTitle()">ホームへ</button></div>`);
}
function chalWithSpec(i){
  const sp=loadSpecs()[i];const seed=(Date.now()^Math.floor(Math.random()*1e9))>>>0;
  S.run={seed,rng:mulberry32(seed),base:sp.base,evos:sp.evos.slice(),mut:sp.mut,god:sp.god,awk:sp.awk,bond:sp.bond,pers:sp.pers,lim:sp.lim,specK:sp.k,step:STEPS.length-1,rerolls:0,log:[],challenge:S.chal,fromSpec:true,myName:sp.custom,specDir:sp.dir,specEnv:sp.env};
  showPre(true);
}
function copyResultLink(btn){
  const r=S.run,c=r.cur;
  const me=encodeCreature({base:r.base,evos:r.evos,dir:c.dir,env:r.specEnv||c.env,mut:r.mut,god:r.god,awk:r.awk,bond:r.bond,pers:r.pers,name:r.myName||creatureName(r.base,r.evos,r.mut,r.god),player:playerName()});
  const op=encodeCreature(c.opp);
  const url=PAGE_URL+'#r-'+me+'-'+op+'-'+c.seed.toString(36);
  copyText(`しんか研究所 対戦結果：${c.res.winner===0?'挑戦者の勝ち':'あなたの生物の勝ち'}\nリプレイを見る ${url}`,btn);
}
function startReplay(a,b,seed,opt){
  opt=opt||{};
  S.run={teamBack:opt.teamBack,seed,rng:mulberry32(seed),base:a.base,evos:a.evos,mut:a.mut,god:a.god,awk:a.awk,bond:a.bond,pers:a.pers,step:STEPS.length-1,log:[],replay:true,myName:a.name||creatureName(a.base,a.evos,a.mut,a.god)};
  S.run.cur={env:b.env,opp:b,boss:true,chal:true,oName:b.name||creatureName(b.base,b.evos,b.mut,b.god)};
  render(`<div class="panel"><h2>対戦結果が届きました</h2><div class="vs"><div><div class="csv sm">${creatureSVG(a.base,a.evos,{mut:a.mut,god:a.god,bond:a.bond,lim:a.lim,awk:a.awk,skin:a.skin,pers:a.pers})}</div><b>${esc(S.run.myName)}</b><small class="note">${opt.an?esc(opt.an):'挑戦者'}</small></div><div class="vst">VS</div><div><div class="csv sm">${creatureSVG(b.base,b.evos,{mut:b.mut,god:b.god,bond:b.bond,lim:b.lim,awk:b.awk,skin:b.skin,pers:b.pers})}</div><b>${esc(S.run.cur.oName)}</b><small class="note">${opt.bn?esc(opt.bn):'挑戦を受けた生物'}</small></div></div>
  <button class="btn main" onclick="startBattle('${a.dir}',${seed})">リプレイを見る</button>${opt.teamBack?`<button class="btn" onclick="showTeam('${opt.teamBack}')">グループに戻る</button>`:''}<button class="btn" onclick="showTitle()">ホームへ</button></div>`);
}
function showReplayResult(win,wb){
  render(`<div class="panel res"><div class="big ${win?'win':'lose'}">${esc(win?S.run.myName:S.run.cur.oName)}の勝ち</div><p class="note">勝因・敗因は左側（${esc(S.run.myName)}）から見たもの</p>${wb.html}${S.run.teamBack?`<button class="btn main" onclick="showTeam('${S.run.teamBack}')">グループに戻る</button>`:''}
  <button class="btn main" onclick="newRun()">自分も育ててみる</button><button class="btn" onclick="showTitle()">ホームへ</button></div>`);
}
// ---------- データの引っ越し（端末やURLが変わっても記録を持ち運ぶ） ----------
const MOVE_KEYS=['ea_spec','ea_dex2','ea_groups','ea_player','ea_xp','ea_titles','ea_ach','ea_tags','ea_runs','ea_streak','ea_theme','ea_breed','ea_me','ea_sound','ea_bgm','ea_speed','ea_spent','ea_lab','ea_shop','ea_bg','ea_coll','ea_hyb','ea_cnt','ea_breedn','ea_story','ea_phm','ea_login','ea_req','ea_unl','ea_rec','ea_rh','ea_seenf','ea_cur','ea_diff','ea_today','ea_week','ea_guide'];
async function makeMoveCode(){const o={};MOVE_KEYS.forEach(k=>{const v=lsGet(k,undefined);if(v!==undefined)o[k]=v;});
  let bytes=new TextEncoder().encode(JSON.stringify(o)),tag='0';if(window.CompressionStream){try{bytes=await zip(bytes,'c');tag='1';}catch(e){}}
  return 'SHINKA'+tag+'-'+b62enc(bytes);}
async function readMoveCode(code){const mm=/SHINKA([01])-([0-9A-Za-z]+)/.exec(String(code||'').replace(/\s+/g,''));if(!mm)throw new Error('code');let bytes=b62dec(mm[2]);if(mm[1]==='1')bytes=await zip(bytes,'d');return JSON.parse(new TextDecoder().decode(bytes));}
function showMove(pre){
  const a=loadSpecs(),dex=loadDex();
  render(`<div class="panel"><h2>データの引っ越し</h2><p class="note">今の記録：生物${a.length}体／図鑑${Object.keys(dex).length}種。読み込んでも、この端末の記録は消えずに合わさる（同じ生物は重複しない）。</p>
  ${pre?'':bkBox(true)}
  <h3>引っ越し番号で読み込む</h3><p class="note">前の端末で自動バックアップをオンにしていれば、12文字の番号だけで記録が戻る。</p>
  <input id="bkn" maxlength="20" autocapitalize="characters" autocomplete="off" placeholder="例：ABCD-EFGH-JKMN" style="width:100%"><button class="btn main" onclick="bkLoad(this)">番号で読み込む</button><p class="note" id="bkr"></p>
  <details class="fold" ${pre?'open':''}><summary>番号を使わずに、長いコードで引っ越す</summary>
  <h3>1. 今の記録をコードにする</h3>
  <button class="btn" onclick="copyMove(this)">引っ越しコードをコピー</button><textarea id="copybox" hidden readonly></textarea>
  <p class="note">コピーしたコードは、メモアプリや自分あてのLINEなどに貼って保管してね。</p>
  <h3>2. 引っ越し先でコードを読み込む</h3><textarea id="mv" style="height:120px" placeholder="SHINKA1-…">${esc(pre||'')}</textarea>
  <button class="btn" onclick="doMove()">読み込んで合わせる</button><p class="note" id="mvr"></p></details>
  <button class="btn" onclick="showTitle()">ホームへ</button></div>`);
}
async function copyMove(btn){copyText(await makeMoveCode(),btn);}
async function doMove(){
  const out=$('#mvr');let o;try{o=await readMoveCode($('#mv').value);}catch(e){out.textContent='コードを読み取れなかった。最初から最後まで、すべてコピーできているか確かめてね。';return;}
  const n=importMove(o);out.textContent=`引っ越し完了！ 生物${n.s}体と図鑑${n.d}種を追加した。`;toast('引っ越し完了',`生物${n.s}体・図鑑${n.d}種を追加`);
}
function importMove(o){
  const spec=lsGet('ea_spec',[]),have=new Set(spec.map(s=>s.k));let addS=0;(o.ea_spec||[]).forEach(s=>{if(s&&s.k&&!have.has(s.k)){spec.push(s);have.add(s.k);addS++;}});lsSet('ea_spec',spec.slice(0,Math.max(SPEC_MAX,spec.length)));
  const dex=loadDex();let addD=0;Object.entries(o.ea_dex2||{}).forEach(([k,v])=>{if(!dex[k]){dex[k]=v;addD++;}else{dex[k].c=Math.max(dex[k].c||0,v.c||0);dex[k].w=Math.max(dex[k].w||0,v.w||0);}});saveDex(dex);
  const gs=groups();const hadGroups=Object.keys(gs).length>0;Object.values(o.ea_groups||{}).forEach(g=>{if(g&&g.i)gs[g.i]=gs[g.i]?mergeGroup(gs[g.i],g):g;});lsSet('ea_groups',gs);
  ['ea_xp','ea_runs','ea_streak','ea_spent'].forEach(k=>{if(o[k]!=null)lsSet(k,Math.max(lsGet(k,0),o[k]));});
  ['ea_lab','ea_cnt','ea_rh'].forEach(k=>{if(o[k]){const c=lsGet(k,{});Object.entries(o[k]).forEach(([a,v])=>{c[a]=Math.max(c[a]||0,v);});lsSet(k,c);}});
  if(o.ea_story){const st=storyState();st.c=[...new Set([...st.c,...(o.ea_story.c||[])])];st.g=Object.assign({},o.ea_story.g||{},st.g);if(o.ea_story.gd||st.gd)st.gd=[...new Set([...(st.gd||[]),...(o.ea_story.gd||[])])];lsSet('ea_story',st);}
  ['ea_titles','ea_ach','ea_tags','ea_shop','ea_coll','ea_hyb','ea_phm','ea_unl','ea_rec','ea_seenf'].forEach(k=>{if(o[k])lsSet(k,[...new Set([...lsGet(k,[]),...o[k]])]);});
  if(o.ea_diff){const c=diffState();lsSet('ea_diff',{m:Math.max(c.m,o.ea_diff.m||1),sel:c.sel,c:Math.max(c.c,o.ea_diff.c||0)});}
  if(o.ea_today&&(!lsGet('ea_today',null)||o.ea_today.d>lsGet('ea_today',null).d||(o.ea_today.d===lsGet('ea_today',null).d&&o.ea_today.done)))lsSet('ea_today',o.ea_today);
  if(o.ea_cur&&!savedRun())lsSet('ea_cur',o.ea_cur);
  if(o.ea_player&&!playerName())lsSet('ea_player',o.ea_player);
  if(o.ea_me&&(!lsGet('ea_me','')||!hadGroups))lsSet('ea_me',o.ea_me);
  ['ea_theme','ea_breed','ea_sound','ea_bgm','ea_speed','ea_bg','ea_breedn','ea_login','ea_req','ea_week','ea_guide'].forEach(k=>{if(o[k]!=null&&lsGet(k,undefined)===undefined)lsSet(k,o[k]);});applyBg();
  return {s:addS,d:addD};
}

// ---------- player name ----------
function playerName(){return lsGet('ea_player','');}
function askPlayer(next){
  S.afterName=next;
  render(`<div class="panel"><h2>プレーヤー名</h2><p class="note">ランキングや挑戦状に表示される名前（12文字まで）</p>
  <input id="pn" maxlength="12" value="${esc(playerName())}" placeholder="例：はなわ" style="width:100%"><button class="btn main" onclick="setPlayer()">決定</button><button class="btn" onclick="showTitle()">戻る</button></div>`);
  setTimeout(()=>{const n=$('#pn');if(n)n.focus();},50);
}
function setPlayer(){const v=($('#pn').value||'').trim().slice(0,12);if(!v){$('#pn').placeholder='名前を入れてね';return;}lsSet('ea_player',v);const f=S.afterName;S.afterName=null;(f||showTitle)();}

// ---------- god evolution ----------
function godOverlay(r){bigReveal(r.god===2?'ultra':'god',{base:r.base,evos:r.evos,mut:r.mut,god:r.god,awk:r.awk,skin:r.skin,pers:r.pers},creatureName(r.base,r.evos,r.mut,r.god),r.god===2?'神格化と覚醒が同時に起きた！ 全能力+15%':'特殊進化での圧勝 ― 全能力+8%');}

/*GROUP*/
addEventListener('hashchange',()=>{const h=location.hash;if(/^#[crgmo]-/.test(h))route();});
route();
