// ===== EVOLVE ARENA : game logic (pure) =====
function mulberry32(a){const f=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};f.st=()=>a;return f;} // st(): 途中保存用。mulberry32(st()) で続きの乱数になる

const TAGS={
  armor:{n:'耐',c:'#a8bccf',pre:'鋼殻'}, regen:{n:'植',c:'#4ade80',pre:'翠'},
  thunder:{n:'雷',c:'#38e1ff',pre:'雷角'}, speed:{n:'速',c:'#fb923c',pre:'疾風'},
  wing:{n:'翼',c:'#7dd3fc',pre:'有翼'}, camo:{n:'擬態',c:'#a3e635',pre:'幻'},
  poison:{n:'闇',c:'#8b5cf6',pre:'闇'}, light:{n:'光',c:'#fde047',pre:'光'},
  split:{n:'分裂',c:'#f472b6',pre:'双子'}, ice:{n:'水',c:'#38bdf8',pre:'水'},
  fire:{n:'炎',c:'#f97316',pre:'炎'}, claw:{n:'爪',c:'#e2e8f0',pre:'爪牙'}, horn:{n:'角',c:'#fbbf24',pre:'大角'},
  crystal:{n:'土',c:'#d6a35c',pre:'岩'}, sonic:{n:'音',c:'#a78bfa',pre:'音波'}, eye:{n:'宙',c:'#818cf8',pre:'星'}
};

const BASES={
  slime:{name:'スライム',hp:155,atk:8,def:5,spd:8,reg:13,c:'#7ee8d8',innate:'分体再生：HP30%以下で一度だけ最大HPの30%を回復。防御すると回復2倍',role:'回復が得意'},
  beast:{name:'ビースト',hp:85,atk:12,def:4,spd:11,reg:2,c:'#ffa3a3',innate:'猛追と連撃：相手HP50%以下で攻撃+20%。通常攻撃の20%でもう一撃',role:'攻撃が得意'},
  shell:{name:'シェル',hp:140,atk:12,def:15,spd:7,reg:4,c:'#ffd27a',innate:'殻ごもり：最大HPの15%を超える一撃を半減。受けた攻撃の10%を跳ね返す',role:'防御が得意'},
  puff:{name:'ポム',hp:92,atk:8.5,def:3,spd:13,reg:5,c:'#f5c2ff',innate:'ふわり：回避+12%。よけた直後、35%でふわり反撃',role:'回避が得意'},
  draco:{name:'ドラコ',hp:105,atk:10,def:8,spd:9,reg:4,c:'#a7f3a0',innate:'竜の息吹：必殺技ゲージが速くたまり、威力+25%',role:'特殊が得意'}
};
// hybrids (ハーフ): non-enumerable so base pickers / DEX keep the 5 pure species
const HYB_NAMES={'slime|beast':'スラビー','slime|shell':'スラシェル','slime|puff':'ポムスラ','slime|draco':'スラドラ','beast|shell':'シェルビー','beast|puff':'ポムビー','beast|draco':'ドラビー','shell|puff':'ポムシェル','shell|draco':'ドラシェル','puff|draco':'ポムドラ'};
const ROLE_W={slime:'回復',beast:'攻撃',shell:'防御',puff:'回避',draco:'特殊'};
const HKEYS=[];
(()=>{const K=Object.keys(BASES),mx=(a,b)=>'#'+[1,3,5].map(i=>Math.round((parseInt(a.substr(i,2),16)+parseInt(b.substr(i,2),16))/2).toString(16).padStart(2,'0')).join('');
  for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i],b=K[j],A=BASES[a],B=BASES[b],v=k=>Math.round((A[k]+B[k])/2*1.02*10)/10,id='h_'+a+'_'+b;
    Object.defineProperty(BASES,id,{enumerable:false,value:{name:HYB_NAMES[a+'|'+b],hp:v('hp'),atk:v('atk'),def:v('def'),spd:v('spd'),reg:v('reg'),c:mx(A.c,B.c),hy:[a,b],
      innate:'ハーフ：'+A.name+'と'+B.name+'の固有能力を6割ずつ受け継ぐ',role:ROLE_W[a]+'と'+ROLE_W[b]+'が得意'}});HKEYS.push(id);}})();
function hybridOf(a,b){if(!a||!b||a===b||BASES[a].hy||BASES[b].hy)return null;const K=Object.keys(BASES);const[x,y]=K.indexOf(a)<K.indexOf(b)?[a,b]:[b,a];return 'h_'+x+'_'+y;}
function innOf(id){const H=BASES[id]&&BASES[id].hy,k=BASES[id]&&BASES[id].ph?0.7:0.6;if(H)return {[H[0]]:k,[H[1]]:k};return {[id]:1};}


// fx(s,k): k=1 first pick, 0.5 for repeats
const EVOS=[
  {id:'armor',name:'鋼鉄の甲羅',tag:'armor',load:3,plus:'防御+9・HP+8',minus:'速度−1',fx:(s,k)=>{s.def+=9*k;s.hp+=8*k;s.spd-=1*k;}},
  {id:'regen',name:'植物の力',tag:'regen',load:2,plus:'回復+6',minus:'攻撃−2',fx:(s,k)=>{s.reg+=6*k;s.atk-=2*k;}},
  {id:'thunder',name:'雷の器官',tag:'thunder',load:3,plus:'攻撃+3・30%で防御貫通',minus:'回復−2',fx:(s,k)=>{s.atk+=3*k;s.pierce+=0.3*k;s.reg-=2*k;}},
  {id:'speed',name:'高速移動',tag:'speed',load:4,plus:'速度+2',minus:'HP−15',fx:(s,k)=>{s.spd+=2*k;s.hp-=15*k;}},
  {id:'wing',name:'翼',tag:'wing',load:3,plus:'回避+22%',minus:'防御−3',fx:(s,k)=>{s.eva+=0.22*k;s.def-=3*k;}},
  {id:'camo',name:'擬態',tag:'camo',load:2,plus:'回避+14%・初撃を必ず回避',minus:'HP−5',fx:(s,k)=>{s.camoEva+=0.14*k;s.firstDodge=true;s.hp-=5*k;}},
  {id:'poison',name:'闇の力',tag:'poison',load:2,plus:'攻撃+4・HP+10・命中で強い闇の毒（毎秒ダメージ）',minus:'防御−1',fx:(s,k)=>{s.poison+=1.4*k;s.atk+=4*k;s.hp+=10*k;s.def-=1*k;}},
  {id:'light',name:'光の力',tag:'light',load:2,plus:'攻撃+3・回避+6%・相手の命中−12%・特殊がとても溜まりやすい',minus:'自分の擬態が無効',fx:(s,k)=>{s.atk+=3*k;s.eva+=0.06*k;s.blind+=0.12*k;s.spGain+=7*k;}},
  {id:'split',name:'分裂',tag:'split',load:3,plus:'2体に分かれ攻撃回数×2',minus:'1体ごとの攻撃−4%・範囲攻撃に弱い',fx:(s,k)=>{s.split=true;}},
  {id:'fire',name:'炎の力',tag:'fire',load:3,plus:'攻撃+3',minus:'防御−2',fx:(s,k)=>{s.atk+=3*k;s.def-=2*k;}},
  {id:'claw',name:'鋭い爪',tag:'claw',load:2,plus:'会心率+10%・速度+1',minus:'HP−5',fx:(s,k)=>{s.crit+=0.10*k;s.spd+=1*k;s.hp-=5*k;}},
  {id:'horn',name:'大角',tag:'horn',load:3,plus:'攻撃+5・防御+3・30%で防御貫通',minus:'速度−1',fx:(s,k)=>{s.atk+=5*k;s.def+=3*k;s.pierce+=0.3*k;s.spd-=1*k;}},
  {id:'crystal',name:'大地の力',tag:'crystal',load:3,plus:'防御+5・HP+15・攻撃+2・受けたダメージの15%を反射',minus:'速度−1',fx:(s,k)=>{s.def+=5*k;s.hp+=15*k;s.atk+=2*k;s.reflect+=0.15*k;s.spd-=1*k;}},
  {id:'sonic',name:'音波器官',tag:'sonic',load:2,plus:'必中（相手の回避を無視）・範囲攻撃・攻撃+2',minus:'防御−1',fx:(s,k)=>{s.sonic=true;s.atk+=2*k;s.def-=1*k;}},
  {id:'eye',name:'宇宙の力',tag:'eye',load:2,plus:'HP+20・攻撃+4・防御+4・速度+1・命中+15%・特殊が溜まりやすい',minus:'なし',fx:(s,k)=>{s.hp+=20*k;s.atk+=4*k;s.def+=4*k;s.spd+=1*k;s.acc+=0.15*k;s.spGain+=6*k;}},
  {id:'ice',name:'水の力',tag:'ice',load:2,plus:'HP+18・回復+3・氷河で減速しない',minus:'火山の熱ダメージ+50%',fx:(s,k)=>{s.hp+=18*k;s.reg+=3*k;s.iceRes=true;}}
];
const EVO=Object.fromEntries(EVOS.map(e=>[e.id,e]));
// ===== 属性：炎(fire)・水(ice)・植物(regen)・土(crystal)・宇宙(eye)・光(light)・闇(poison)。それ以外は特性 =====
const ELEMS=['fire','ice','regen','crystal','eye','light','poison'],EL_COMMON=['fire','ice','regen','crystal'],EL_RARE=['light','poison'];
const ENV_EL={volcano:['fire','crystal'],glacier:['ice','crystal'],forest:['regen','crystal'],abyss:['ice','regen'],storm:['fire','ice'],moon:['regen','ice']};
const EL_NAME={fire:'炎',ice:'水',regen:'植物',crystal:'土',eye:'宇宙',light:'光',poison:'闇'};
const TRAITS=EVOS.map(e=>e.id).filter(id=>!ELEMS.includes(id));
const SYN=[
  {id:'shippu',n:'疾風',req:['wing','speed'],d:'速度+10%・回避+5%',f:s=>{s.spd*=1.1;s.eva+=0.05;}},
  {id:'teppeki',n:'鉄壁',req:['armor','horn'],d:'防御+12%',f:s=>{s.def*=1.12;}},
  {id:'karyudo',n:'狩人',req:['claw','speed'],d:'会心率+8%',f:s=>{s.crit+=0.08;}},
  {id:'raimei',n:'雷鳴',req:['thunder','sonic'],d:'貫通率+10%',f:s=>{s.pierce+=0.1;}},
  {id:'genei',n:'幻影',req:['camo','wing'],d:'回避+6%',f:s=>{s.eva+=0.06;}},
  {id:'gokaku',n:'剛角',req:['horn','claw'],d:'攻撃+8%',f:s=>{s.atk*=1.08;}},
  {id:'bunshin',n:'影分身',req:['split','speed'],d:'攻撃+8%',f:s=>{s.atk*=1.08;}},
  {id:'enso',n:'炎爪',req:['fire','claw'],d:'攻撃+3',f:s=>{s.atk+=3;}},
  {id:'suigai',n:'水鎧',req:['ice','armor'],d:'HP+20',f:s=>{s.hp+=20;}},
  {id:'shinrin',n:'森の守り',req:['regen','camo'],d:'回復+3・回避+3%',f:s=>{s.reg+=3;s.eva+=0.03;}},
  {id:'ganseki',n:'岩角',req:['crystal','horn'],d:'防御+4・攻撃+2',f:s=>{s.def+=4;s.atk+=2;}},
  {id:'seiun',n:'星雲',req:['eye','wing'],d:'速度+1・特殊ゲージ+5',f:s=>{s.spd+=1;s.spGain+=5;}},
  {id:'hakko',n:'白光',req:['light','speed'],d:'回避+5%・攻撃+2',f:s=>{s.eva+=0.05;s.atk+=2;}},
  {id:'yami',n:'闇討ち',req:['poison','claw'],d:'会心率+8%・毒+0.4',f:s=>{s.crit+=0.08;s.poison+=0.4;}}];
function synOf(evos){const t=new Set(evos.map(e=>EVO[e]&&EVO[e].tag));return SYN.filter(x=>x.req.every(r=>t.has(r)));}
function elemsOf(evos){const o=[];evos.forEach(e=>{const t=EVO[e]&&EVO[e].tag;if(ELEMS.includes(t)&&!o.includes(t))o.push(t);});return o;}
const EL_BEAT={fire:['regen'],regen:['ice','crystal'],ice:['fire','crystal'],crystal:['fire']};
function elAdv(a,d){if(a===d)return 1;if(EL_RARE.includes(a)&&EL_RARE.includes(d))return 1.4;if(a==='eye')return 1.35;if(EL_RARE.includes(a))return 1.2;return (EL_BEAT[a]||[]).includes(d)?1.25:1;}
function elemMult(A,D){if(!A||!D||!A.length||!D.length)return 1;let m=1;A.forEach(a=>D.forEach(d=>{m=Math.max(m,elAdv(a,d));}));return m;}

const SPECIALS=[
  {id:'tenrai',name:'天雷の御使い',req:['wing','thunder','light'],rank:3,ab:{k:'pierce',mult:2.2,full:true,area:true,n:'天雷'},bonus:s=>{s.atk+=1;s.eva+=.03;}},
  {id:'eternal',name:'永久凍殻',req:['armor','regen','ice'],rank:3,ab:{k:'guard',dur:3,red:.5,heal:.1,n:'永久凍結'},bonus:s=>{s.hp+=10;}},
  {id:'senei',name:'千影の群',req:['camo','poison','split'],rank:3,ab:{k:'vanish',dur:3,st:4,n:'千影'},bonus:s=>{s.camoEva+=.05;}},
  {id:'jinrai',name:'迅雷天馬',req:['speed','thunder','wing'],rank:3,ab:{k:'double',n2:3,pierce:true,n:'迅雷三連'},bonus:s=>{s.spd+=2;}},
  {id:'thunderwing',name:'雷翼獣',req:['wing','thunder'],rank:2,ab:{k:'pierce',mult:2.4,full:true,n:'天雷'},bonus:s=>{s.atk+=2;}},
  {id:'fortress',name:'不滅甲獣',req:['armor','regen'],rank:2,ab:{k:'guard',dur:3.5,red:.6,heal:.12,n:'不滅'},bonus:s=>{s.hp+=10;}},
  {id:'phantom',name:'幻影毒獣',req:['camo','poison'],rank:2,ab:{k:'vanish',dur:2,st:3,n:'幻影'},bonus:s=>{s.poison+=.5;}},
  {id:'lightwing',name:'光翼精霊',req:['light','wing'],rank:2,ab:{k:'flash',mult:1.4,blind:.4,dur:3,n:'光翼の閃光'},bonus:s=>{s.eva+=.05;}},
  {id:'afterimage',name:'残像生物',req:['speed','split'],rank:2,ab:{k:'revive',double:true,n:'残像'},bonus:s=>{s.spd+=2;}},
  {id:'iceshell',name:'氷殻竜',req:['ice','armor'],rank:2,ab:{k:'freeze',dur:3,red:.5,n:'氷殻'},bonus:s=>{s.def+=3;}},
  {id:'plague',name:'疫胞群',req:['poison','split'],rank:2,ab:{k:'poison',st:3,n:'疫胞散布'},bonus:s=>{s.poison+=.5;}},
  {id:'flash',name:'閃光体',req:['thunder','light'],rank:2,ab:{k:'pierce',mult:1.8,area:true,n:'閃光雷'},bonus:s=>{s.spGain+=4;}},
  {id:'blazehorn',name:'炎角竜',req:['fire','horn'],rank:2,ab:{k:'pierce',mult:2.3,area:true,n:'獄炎突進'},bonus:s=>{s.atk+=2;}},
  {id:'galeclaw',name:'疾風爪獣',req:['claw','speed'],rank:2,ab:{k:'double',n2:4,n:'疾風乱舞'},bonus:s=>{s.spd+=1;}},
  {id:'prism',name:'晶光体',req:['crystal','light'],rank:2,ab:{k:'flash',mult:1.5,blind:.4,dur:3,n:'プリズム光'},bonus:s=>{s.def+=2;}},
  {id:'sonicwing',name:'音速鳥',req:['sonic','wing'],rank:2,ab:{k:'double',n2:3,pierce:true,n:'ソニックブーム'},bonus:s=>{s.eva+=.04;}},
  {id:'evileye',name:'邪眼獣',req:['eye','poison'],rank:2,ab:{k:'vanish',dur:2,st:4,n:'邪眼'},bonus:s=>{s.acc+=.05;}},
  {id:'frostfire',name:'氷炎獣',req:['fire','ice'],rank:2,ab:{k:'pierce',mult:2,area:true,n:'氷炎'},bonus:s=>{s.hp+=10;}}
];
const TAG_AB={thunder:{k:'pierce',mult:2,chain:true,n:'雷撃'},armor:{k:'guard',dur:3,red:.5,n:'鉄壁'},regen:{k:'heal',pct:.2,n:'急速再生'},
  poison:{k:'poison',st:3,n:'毒霧'},light:{k:'flash',mult:1.2,blind:.3,dur:2,n:'閃光波'},split:{k:'revive',n:'再分裂'},
  fire:{k:'pierce',mult:1.35,area:true,n:'業火'},claw:{k:'double',n2:3,n:'乱れ引っかき'},horn:{k:'pierce',mult:2.2,n:'突進'},crystal:{k:'guard',dur:3,red:.5,n:'結晶壁'},sonic:{k:'flash',mult:1.1,blind:.25,dur:2,n:'超音波'},eye:{k:'freeze',dur:2.5,red:.3,n:'金縛り'}};
const DEFAULT_AB={k:'double',n2:2,n:'連撃'};

const ENVS={
  volcano:{name:'火山',desc:'5秒ごとに熱ダメージ（最大HPの4%）',c:'#f97316'},
  glacier:{name:'氷河',desc:'全員の速度−25%（水の力を持つ子は減速しない。翼は−10%）',c:'#7dd3fc'},
  forest:{name:'森林',desc:'擬態の回避+15%。光は相手の擬態を半減',c:'#4ade80'},
  abyss:{name:'深海',desc:'回復量+50%、全員の命中−5%',c:'#818cf8'},
  moon:{name:'月面',limited:true,desc:'期間限定。全員の速度+10%・回避+8%',c:'#e9d5ff'},
  storm:{name:'雷雲',desc:'6秒ごとに落雷（最大HPの5%）。雷を持つ者は吸収して特殊が溜まる',c:'#facc15'}
};
const DIRECTIVES={
  first:{name:'先制',desc:'開幕の行動ゲージ+100／攻撃+8%／防御−10%'},
  endure:{name:'耐久',desc:'防御+20%／速度−5%'},
  hold:{name:'特殊温存',desc:'相手HP65%以下まで必殺を温存し威力2.6倍'},
  evade:{name:'回避重視',desc:'回避+14%／攻撃−5%'},
  berserk:{name:'狂戦士',desc:'攻撃+18%／防御−25%'},
  counter:{name:'反撃',desc:'被弾時25%で反撃（攻撃×0.6）／速度−10%'},
  last:{name:'背水',desc:'HP50%以下で攻撃+25%／それまで攻撃−8%'},
  guard:{name:'守護',desc:'回復+60%／攻撃−15%'}
};
// 作戦の3すくみ：攻め→技→守り→攻め
const DIR_G={first:'atk',berserk:'atk',last:'atk',endure:'def',guard:'def',counter:'def',hold:'tec',evade:'tec'},DIR_GN={atk:'攻め',def:'守り',tec:'技'},DIR_WIN={atk:'tec',tec:'def',def:'atk'},DIR_UP=1.2,DIR_DN=0.85;
function dirAdv(a,d){const x=DIR_G[a],y=DIR_G[d];return !x||!y?1:DIR_WIN[x]===y?DIR_UP:DIR_WIN[y]===x?DIR_DN:1;}
const LOAD_CAP=13;
const SKIN_IDS=['pastel','night','gold','camo','plat','rainbow','moonc','ocean','sakura','shadow','mint','flame','amethyst','nanairo'];
const PERS=[
  {id:'brave',n:'勇敢',d:'攻撃+6%／防御−3%',f:s=>{s.atk*=1.06;s.def*=0.97;},lines:['どんな相手でも負けないぞ！','早く戦いたい！']},
  {id:'calm',n:'のんびり',d:'HP+6%／速度−4%',f:s=>{s.hp*=1.06;s.spd*=0.96;},lines:['ふわぁ…いい天気','ゆっくりいこうよ']},
  {id:'hasty',n:'せっかち',d:'速度+6%／防御−4%',f:s=>{s.spd*=1.06;s.def*=0.96;},lines:['はやく！はやく！','次はなにする？']},
  {id:'steady',n:'しっかり',d:'防御+6%／攻撃−3%',f:s=>{s.def*=1.06;s.atk*=0.97;},lines:['準備はできてるよ','まかせて']},
  {id:'lonely',n:'さみしがり',d:'回復+10%／攻撃−3%',f:s=>{s.reg*=1.10;s.atk*=0.97;},lines:['そばにいてね','どこにも行かないで']},
  {id:'whim',n:'きまぐれ',d:'回避+3%／HP−3%',f:s=>{s.eva+=0.03;s.hp*=0.97;},lines:['ふふっ、なんでもない','気が向いたらね']}];
const ENV5=['volcano','glacier','forest','abyss','storm'];

function tagCounts(evos){const c={};evos.forEach(id=>{const t=EVO[id].tag;c[t]=(c[t]||0)+1;});return c;}
function findSpecial(evos){const c=tagCounts(evos);for(const sp of SPECIALS){if(sp.req.every(t=>c[t]))return sp;}return null;}
function loadRoom(evos,left){return LOAD_CAP-loadOf(evos)-2*Math.max(0,left);} // いま選べる負荷の上限（残りの進化に最低2ずつ残す）
function loadFits(evos,id,room){return room==null||loadOf([...evos,id])-loadOf(evos)<=room;}
function loadOf(evos){const seen={};let L=0;evos.forEach(id=>{L+=EVO[id].load+(seen[id]?1:0);seen[id]=1;});return L;}
function dominantTag(evos){const c=tagCounts(evos);let best=null,bv=0;evos.forEach(id=>{const t=EVO[id].tag;if(c[t]>bv){bv=c[t];best=t;}});return best;}

function buildStats(baseId,evos,mut,god,bond,pers,awk){
  if(mut==null)mut=-1;
  const b=BASES[baseId];
  const s={base:baseId,hp:b.hp,atk:b.atk,def:b.def,spd:b.spd,reg:b.reg,eva:0,camoEva:0,firstDodge:false,pierce:0,poison:0,blind:0,spGain:0,split:false,iceRes:false,crit:0,reflect:0,sonic:false,acc:0};
  // growth: every evolution raises the base a little, so visible stats climb
  s.hp+=10*evos.length;s.atk+=1*evos.length;s.def+=1*evos.length;s.reg+=0.5*evos.length;
  const seen={};evos.forEach((id,i)=>{EVO[id].fx(s,(seen[id]?0.5:1)*(i===mut?1.5:1));seen[id]=1;});
  const sp=findSpecial(evos); if(sp)sp.bonus(s);
  s.syn=synOf(evos);s.syn.forEach(x=>x.f(s));const rc=recipeOf(baseId,evos);if(rc){s.recipe=rc.id;s.hp*=1.06;s.atk*=1.06;s.def*=1.06;}
  const c=tagCounts(evos);
  if(c.light){s.camoEva=0;s.firstDodge=false;}
  if(s.split)s.atk*=0.96;
  const over=Math.max(0,loadOf(evos)-LOAD_CAP); s.hp*=Math.max(0.3,1-0.08*over); s.over=over;
  const inn=s.inn=innOf(baseId);s.els=elemsOf(evos);
  s.eva+=0.12*(inn.puff||0);s.reflect+=0.10*(inn.shell||0);s.spGain+=10*(inn.draco||0);
  if(god){const g=god===2?1.15:1.08;s.hp*=g;s.atk*=g;s.def*=g;}
  if(awk){s.hp*=1.1;s.atk*=1.1;s.spd*=1.05;}
  s.awk=!!awk;
  if(bond>0){const b=1+0.015*Math.min(10,bond);s.hp*=b;s.atk*=b;s.def*=b;s.reg*=b;}
  s.bond=bond||0;
  if(pers!=null&&PERS[pers]){PERS[pers].f(s);s.pers=pers;}
  s.god=god===2?2:god?1:0;
  s.hp=Math.max(30,Math.round(s.hp)); s.atk=Math.max(2,s.atk); s.def=Math.max(0,s.def); s.spd=Math.max(3,s.spd); s.reg=Math.max(0,s.reg);
  s.special=sp; s.ab=sp?sp.ab:(TAG_AB[dominantTag(evos)]||DEFAULT_AB); s.tags=c; s.light=!!c.light; s.wing=!!c.wing;
  return s;
}
function powerOf(s){return Math.round(s.hp*0.5+s.atk*6+s.def*4+s.spd*5+s.reg*4+(s.eva+s.camoEva)*150+s.pierce*60+s.poison*25+s.blind*120+(s.split?45:0)+s.crit*100+s.reflect*120+(s.sonic?20:0)+s.acc*100+(s.special?40:0)+(s.god===2?60:s.god?30:0)+(s.awk?25:0));}
// ---- 秘伝レシピ（種族＋最初の3進化の順番で、姿が大きく変わる隠し形態） ----
const RECIPES=[
 {id:'guren',name:'紅蓮獅子',b:'beast',ev:['fire','claw','horn'],c:'#f97316'},
 {id:'hyoka',name:'氷華の精',b:'puff',ev:['ice','wing','camo'],c:'#7dd3fc'},
 {id:'shinra',name:'森羅大蛇',b:'draco',ev:['regen','sonic','horn'],c:'#4ade80'},
 {id:'kongo',name:'金剛甲',b:'shell',ev:['crystal','armor','horn'],c:'#d6d3d1'},
 {id:'hoshiyomi',name:'星詠み',b:'slime',ev:['eye','split','sonic'],c:'#c084fc'},
 {id:'akatsuki',name:'暁の鳳',b:'puff',ev:['light','wing','speed'],c:'#fde047'},
 {id:'meifu',name:'冥府の番犬',b:'beast',ev:['poison','claw','speed'],c:'#a855f7'},
 {id:'raimei',name:'雷鳴竜',b:'draco',ev:['fire','thunder','wing'],c:'#facc15'},
 {id:'mizukagami',name:'水鏡',b:'slime',ev:['ice','camo','split'],c:'#38bdf8'},
 {id:'koke',name:'苔むす古亀',b:'shell',ev:['regen','armor','camo'],c:'#84cc16'},
 {id:'sajin',name:'砂塵狼',b:'beast',ev:['crystal','speed','sonic'],c:'#fbbf24'},
 {id:'tsukikage',name:'月影',b:'puff',ev:['poison','camo','wing'],c:'#818cf8'}];
function recipeOf(base,evos){return evos&&evos.length>=3?RECIPES.find(r=>r.b===base&&r.ev.every((e,i)=>evos[i]===e))||null:null;}
function creatureName(baseId,evos,mut,god){
  const rc=recipeOf(baseId,evos);if(rc)return (god===2?'超神・':god?'神・':'')+rc.name;
  const sp=findSpecial(evos); if(sp)return (god===2?'超神・':god?'神・':'')+sp.name;
  const els=elemsOf(evos),b=BASES[baseId].name,c=tagCounts(evos),m=mut>=0?'変異':'';
  const d=els.length?null:dominantTag(evos);
  if(els.length){const pre=els.map(e=>TAGS[e].pre).join('');return m+(els.some(e=>c[e]>=3)?'純血':'')+pre+b;}
  if(!d)return b;
  if(c[d]>=3)return m+'純血'+TAGS[d].pre+b;
  return m+TAGS[d].pre+b;
}
function rarityOf(evos,mut,god){if(god===2)return 'ULTRA';if(god)return 'GOD';const sp=findSpecial(evos);const c=tagCounts(evos);if(sp&&sp.rank===3)return 'SSR';if(mut>=0||Object.values(c).some(v=>v>=3)||loadOf(evos)>=LOAD_CAP)return 'SR';if(sp)return 'R';return 'N';}

// ===== battle simulation =====
function simulate(A,B,env,seed,dirA,dirB){return simGen(A,B,env,seed,dirA,dirB,null).next().value;}
// ctl.manual: side 0 waits for a command each action (yield). cmd={k:'atk'|'def'|'sp',dir}
function* simGen(A,B,env,seed,dirA,dirB,ctl){
  const rng=mulberry32(seed);
  const mk=(s0,dir,side)=>{
    const eb=envBonus(s0,env);const s=Object.assign({},s0,{hp:s0.hp*(1+eb),atk:s0.atk*(1+eb),def:s0.def*(1+eb)});if(!s.inn)s.inn=innOf(s.base);if(s0.home&&s0.home===env){s.hp*=1.1;s.atk*=1.1;s.def*=1.1;s.blessed=true;}
    const units=s.split?[s.hp*0.55,s.hp*0.55]:[s.hp];
    const um=units[0],mx=units.reduce((a,b)=>a+b,0);if(s0.hpr)units.forEach((u,i)=>{units[i]=u*s0.hpr;}); // hpr：前の戦いから持ち越したHPの割合
    return {s,side,dir,units,umax:um,max:mx,gauge:dir==='first'?100:0,sp:0,psn:0,psnSrc:0,guardT:0,guardRed:0,guardHeal:0,vanishT:0,blindT:0,blindAmt:0,slowT:0,firstUsed:false,revived:false,slimeUsed:false,
      eb,awoke:false,am:1,
      st:{dealt:0,pierce:0,poison:0,healed:0,actions:0,dodges:0,env:0,taken:0,blocked:0,spDmg:0,specials:0}};
  };
  const F=[mk(A,dirA,0),mk(B,dirB,1)];
  const pw=[powerOf(F[0].s),powerOf(F[1].s)];F.forEach((f,i)=>{f.under=pw[i]<pw[1-i]*0.85;f.canAwk=f.under||f.s.awk;});
  const ev=[]; let t=0;
  const hp=f=>f.units.reduce((a,u)=>a+Math.max(0,u),0);
  const alive=f=>f.units.some(u=>u>0);
  const snap=()=>[F[0].units.map(u=>Math.max(0,u)),F[1].units.map(u=>Math.max(0,u))];
  const push=(o)=>{o.t=Math.round(t*10)/10;o.hp=snap();o.sp=[F[0].sp,F[1].sp];ev.push(o);};
  F.forEach(f=>{if(f.s.blessed)push({type:'status',side:f.side,label:'土地の加護'});});
  const spd=f=>{let v=f.s.spd*(f.awoke?1.2:1);if(env==='moon')v*=1.1;if(f.dir==='counter')v*=0.9;if(env==='glacier'&&!f.s.iceRes)v*=f.s.wing?0.9:0.75;if(f.dir==='endure')v*=0.95;if(f.slowT>0)v*=0.7;return v;};
  const defOf=f=>f.s.def*(f.awoke?1.15:1)*(f.dir==='first'?0.9:1)*(f.dir==='endure'?1.2:1)*(f.dir==='berserk'?0.75:1);
  const atkMul=f=>f.dir==='berserk'?1.18:f.dir==='first'?1.08:f.dir==='evade'?0.95:f.dir==='guard'?0.85:f.dir==='last'?(hp(f)<f.max*0.5?1.25:0.92):1;
  const esc=()=>t>12?1+0.2*(t-12):1;
  const evaOf=(f,att)=>{if(att.s.sonic)return 0;let e=-(att.s.acc||0)+f.s.eva+(f.dir==='evade'?0.14:0)+(env==='moon'?0.08:0);let ce=f.s.camoEva;if(env==='forest'&&ce>0)ce+=0.15;if(att.s.light)ce*=0.5;return e+ce;};
  function dealTo(def,amt,area,src){
    let total=0;
    if(area){def.units.forEach((u,i)=>{if(u>0){def.units[i]-=amt;total+=amt;}});}
    else{const i=def.units.findIndex(u=>u>0);if(i>=0){def.units[i]-=amt;total+=amt;}}
    def.st.taken+=total; return total;
  }
  function healF(f,amt){if(amt<=0)return 0;let i=-1,lo=1e9;f.units.forEach((u,j)=>{if(u>0&&u<lo){lo=u;i=j;}});if(i<0)return 0;const h=Math.min(amt,f.umax-f.units[i]);f.units[i]+=h;f.st.healed+=Math.max(0,h);return Math.max(0,h);}
  function strike(a,d,mult,opts){
    opts=opts||{};
    if(!opts.sure){
      if(d.vanishT>0){d.st.dodges++;push({type:'miss',side:a.side,label:'消えた！'});return;}
      if(d.s.firstDodge&&!d.firstUsed&&!a.s.sonic){d.firstUsed=true;d.st.dodges++;push({type:'miss',side:a.side,label:'擬態で回避'});return;}
      const hit=Math.max(0.5,0.95-(env==='abyss'?0.05:0)-evaOf(d,a)-(a.blindT>0?a.blindAmt:0)-(a.s.sonic?0:d.s.blind));
      if(rng()>hit){d.st.dodges++;push({type:'miss',side:a.side,label:'回避'});if(d.s.inn.puff&&!opts.counter&&alive(d)&&rng()<0.35*d.s.inn.puff)strike(d,a,0.7,{counter:true,sure:true,label:'ふわり反撃'});return;}
    }
    let pen=0,pierced=false;
    if(opts.full){pen=1;pierced=true;} else if(opts.pen){pen=opts.pen;pierced=true;} else if(rng()<a.s.pierce){pen=0.5;pierced=true;}
    let atk=a.s.atk*atkMul(a)*(a.awoke?1.35:1); if(a.s.inn.beast&&hp(d)<d.max*0.5)atk*=1+0.2*a.s.inn.beast;
    const df=defOf(d);
    let raw=atk*mult*esc()*(0.9+rng()*0.2);
    let dmg=raw*20/(20+df*(1-pen));
    d.st.blocked+=raw-dmg;
    let crit=false;if(!opts.counter&&rng()<0.08+(a.s.crit||0)){dmg*=1.5;crit=true;}
    if(d.guardT>0){d.st.blocked+=dmg*d.guardRed;dmg*=(1-d.guardRed);}
    if(d.s.inn.shell&&dmg>d.max*0.15){const k=0.5*d.s.inn.shell;d.st.blocked+=dmg*k;dmg*=1-k;}
    if(d.defend){d.st.blocked+=dmg*0.5;dmg*=0.5;}
    const em=elemMult(a.s.els,d.s.els);dmg*=em*dirAdv(a.dir,d.dir);
    const tot=dealTo(d,dmg,opts.area,a);
    a.st.dealt+=tot; if(pierced)a.st.pierce+=tot; if(opts.sp)a.st.spDmg+=tot;
    if(a.s.poison>0){d.psn=Math.min(4,d.psn+a.s.poison*0.4);}
    d.sp=Math.min(100,d.sp+6);
    push({type:opts.sp?'sphit':'hit',side:a.side,amt:Math.round(tot),pierce:pierced,crit,area:!!opts.area,label:opts.label||'',adv:em>1});
    if(d.s.reflect>0&&!opts.reflect&&alive(a)){const rf=tot*d.s.reflect;dealTo(a,rf,false);d.st.dealt+=rf;}
    if(d.dir==='counter'&&!opts.counter&&alive(d)&&alive(a)&&rng()<0.25)strike(d,a,0.6,{counter:true,sure:true,label:'反撃'});
  }
  function special(a,d){
    const ab=a.s.ab; const boost=(a.dir==='hold'?2.6:1)*(1+0.25*(a.s.inn.draco||0)); a.sp=0; a.st.specials++;
    push({type:'sp',side:a.side,label:ab.n});
    switch(ab.k){
      case 'pierce': strike(a,d,ab.mult*boost,{full:ab.full,pen:ab.full?0:0.6,area:ab.area||ab.chain,sp:1,sure:true,label:ab.n});break;
      case 'guard': a.guardT=ab.dur;a.guardRed=ab.red;if(ab.heal){const h=healF(a,a.max*ab.heal*boost);push({type:'heal',side:a.side,amt:Math.round(h)});}break;
      case 'heal': {const h=healF(a,a.max*ab.pct*boost);push({type:'heal',side:a.side,amt:Math.round(h)});break;}
      case 'poison': d.psn=Math.min(8,d.psn+ab.st*boost);push({type:'status',side:d.side,label:'毒+'+Math.round(ab.st*boost)});break;
      case 'flash': strike(a,d,ab.mult*boost,{area:true,sp:1,sure:true,label:ab.n});d.blindT=ab.dur;d.blindAmt=ab.blind;break;
      case 'revive': {const i=a.units.findIndex(u=>u<=0);if(i>=0){a.units[i]=a.umax*0.3*boost;push({type:'heal',side:a.side,amt:Math.round(a.umax*0.3),label:'分身復活'});}else{const h=healF(a,a.max*0.12*boost);push({type:'heal',side:a.side,amt:Math.round(h)});}
        if(ab.double){strike(a,d,1,{label:'残像撃'});strike(a,d,1,{label:'残像撃'});}break;}
      case 'freeze': a.guardT=ab.dur;a.guardRed=ab.red;d.slowT=ab.dur;push({type:'status',side:d.side,label:'凍結'});break;
      case 'vanish': a.vanishT=ab.dur;d.psn=Math.min(8,d.psn+ab.st);push({type:'status',side:d.side,label:'毒+'+ab.st});break;
      default: {const n=ab.n2||2;for(let i=0;i<n;i++)strike(a,d,1*boost,{pen:ab.pierce?0.5:0,sp:1,label:ab.n});}
    }
  }
  // 予告：a の番がもう一度来るまでに d がすること（手動の戦闘で見せる。乱数を使わないので勝敗には影響しない）
  const foresee=(a,d,add)=>{let g=d.gauge,m=a.gauge,s=Math.min(100,d.sp+add);const o=[];
    const one=()=>{g-=100;s=Math.min(100,s+20+d.s.spGain);if(s>=100&&!(d.dir==='hold'&&hp(a)>a.max*0.65)){o.push('sp');s=0;}else o.push('atk');};
    if(m>=100)return o;while(g>=100&&o.length<4)one();
    for(let k=0;k<300&&o.length<4;k++){m+=spd(a);g+=spd(d);if(m>=100&&m>=g)break;while(g>=100&&o.length<4)one();if(m>=100)break;}
    return o;};
  const nUnit=f=>f.s.split?Math.max(1,f.units.filter(u=>u>0).length):1;
  const estDmg=(x,y)=>{const h=(mult,pen)=>{let v=x.s.atk*atkMul(x)*(x.awoke?1.35:1)*mult*esc()*20/(20+defOf(y)*(1-pen));if(y.guardT>0)v*=1-y.guardRed;return v*elemMult(x.s.els,y.s.els)*dirAdv(x.dir,y.dir);};
    const ab=x.s.ab,b=(x.dir==='hold'?2.6:1)*(1+0.25*(x.s.inn.draco||0));
    return {n:Math.round(h(1,0)*nUnit(x)),s:ab.k==='pierce'?Math.round(h(ab.mult*b,ab.full?1:0.6)):ab.k==='flash'?Math.round(h(ab.mult*b,0)):ab.k==='double'?Math.round((ab.n2||2)*h(b,ab.pierce?0.5:0)):null};};
  function act(a,d,cmd){
    a.st.actions++;a.defend=false;
    if(cmd&&cmd.dir!=null&&(cmd.dir===''||DIRECTIVES[cmd.dir]))a.dir=cmd.dir;
    const k=cmd?cmd.k:null,hold=a.dir==='hold'&&hp(d)>d.max*0.65;
    if(k==='def'){a.defend=true;push({type:'status',side:a.side,label:'防御'});}
    else if(k==='sp'?a.sp>=100:(!k&&a.sp>=100&&!hold)){special(a,d);}
    else{const n=a.s.split?a.units.filter(u=>u>0).length:1;for(let i=0;i<Math.max(1,n);i++){if(!alive(d))break;strike(a,d,1,a.s.sonic?{area:true}:undefined);}
      if(a.s.inn.beast&&alive(d)&&rng()<0.2*a.s.inn.beast)strike(a,d,0.8,{label:'連撃'});}
    const r=a.s.reg*0.6*(env==='abyss'?1.5:1)*(a.dir==='guard'?1.6:1)*(k==='def'?1.4+0.6*(a.s.inn.slime||0):1)*(a.psn>0?0.5:1)*Math.max(0,1-0.125*Math.max(0,t-12)); const h=healF(a,r); if(h>=1)push({type:'regen',side:a.side,amt:Math.round(h)});
  }
  let winner=-1, reason='ko';
  for(let tick=0;tick<=300;tick++){
    t=tick/10;
    // timers
    F.forEach(f=>{['guardT','vanishT','blindT','slowT'].forEach(k=>{if(f[k]>0)f[k]=Math.max(0,f[k]-0.1);});});
    // poison per second
    if(tick%10===0&&tick>0){F.forEach((f,i)=>{if(f.psn>0&&alive(f)){const o=F[1-i];const amt=0.7*f.psn;const tot=dealTo(f,amt,true);o.st.poison+=tot;o.st.dealt+=tot;push({type:'poison',side:f.side,amt:Math.round(tot)});}});}
    if(env==='volcano'&&tick%50===0&&tick>0){F.forEach(f=>{if(!alive(f))return;const m=f.s.iceRes?1.5:1;let tot=0;f.units.forEach((u,j)=>{if(u>0){const a=f.umax*0.04*m;f.units[j]-=a;tot+=a;}});f.st.env+=tot;f.st.taken+=tot;push({type:'env',side:f.side,amt:Math.round(tot)});});}
    if(env==='storm'&&tick%60===0&&tick>0){const f=F[rng()<.5?0:1];if(f.s.tags.thunder){f.sp=Math.min(100,f.sp+30);push({type:'status',side:f.side,label:'落雷を吸収'});}else{let tot=0;f.units.forEach((u,j)=>{if(u>0){const a=f.umax*0.05;f.units[j]-=a;tot+=a;}});f.st.env+=tot;f.st.taken+=tot;push({type:'env',side:f.side,amt:Math.round(tot),label:'落雷'});}}
    F.forEach(f=>{if(alive(f)&&!f.awoke&&f.canAwk&&hp(f)<f.max*0.25){f.awoke=true;if(rng()<(f.under?0.5:0.25)){f.st.awaken=true;f.units=f.units.map(u=>u>0?u+f.umax*0.3:u);f.units=f.units.map(u=>Math.min(u,f.umax));f.sp=100;push({type:'awaken',side:f.side,god:f.s.god});}else{f.awoke=false;f.canAwk=false;}}
      if(f.s.inn.slime&&!f.slimeUsed&&alive(f)&&hp(f)<f.max*0.3){f.slimeUsed=true;const h2=healF(f,f.max*0.3*f.s.inn.slime);push({type:'heal',side:f.side,amt:Math.round(h2),label:'分体再生'});}});
    if(!alive(F[0])||!alive(F[1]))break;
    F.forEach(f=>f.gauge+=spd(f));
    const order=F[0].gauge>=F[1].gauge?[0,1]:[1,0];
    for(const i of order){const a=F[i],d=F[1-i];while(a.gauge>=100&&alive(a)&&alive(d)){a.gauge-=100;a.sp=Math.min(100,a.sp+20+a.s.spGain);let cmd=null;
      if(ctl&&ctl.manual&&a.side===0){push({type:'turn',side:0});cmd=yield {ev,t,fc:foresee(a,d,0),fcA:foresee(a,d,6*nUnit(a)),est:estDmg(d,a),sp:a.sp,dir:a.dir,max:[F[0].max,F[1].max],units:[F[0].units.length,F[1].units.length]};}
      act(a,d,cmd);}}
    if(!alive(F[0])||!alive(F[1]))break;
  }
  const a0=alive(F[0]),a1=alive(F[1]);
  if(a0&&!a1)winner=0;else if(a1&&!a0)winner=1;
  else{reason='time';const r0=hp(F[0])/F[0].max,r1=hp(F[1])/F[1].max;winner=r0>=r1?0:1;}
  push({type:'end',winner,reason});
  return {events:ev,winner,reason,dur:t,awaken:[!!F[0].st.awaken,!!F[1].st.awaken],eb:[F[0].eb,F[1].eb],under:[F[0].under,F[1].under],st:[F[0].st,F[1].st],max:[F[0].max,F[1].max],units:[F[0].units.length,F[1].units.length],clones:[F[0].units.filter(u=>u>0).length,F[1].units.filter(u=>u>0).length],final:[hp(F[0])/F[0].max,hp(F[1])/F[1].max]};
}

// reasons from perspective of side x (0=player)
const SUG={pierce:'植物の力（回復）で長期戦に持ち込むか、高速移動・翼で雷撃を避ける',heal:'闇の力（毒）で相手の回復を半減させる',speed:'高速移動か擬態で先手・回避を取る',dodge:'闇の力（毒）か光の力で、回避を無視して削る',poison:'鋼鉄の甲羅を外し、高火力か植物の力で短期決戦に持ち込む',clone:'光の力や音波器官の範囲攻撃で分身ごと叩く',env:'環境に合う進化を選ぶ（火山は植物の力、氷河は水の力）',block:'雷の器官（貫通）か闇の毒で、防御の上から削る',sp:'特殊が溜まる前に倒す高速・高火力の構成',power:'攻撃と速度のバランスを見直す'};
const SUG_TAG={pierce:'regen',heal:'poison',speed:'speed',dodge:'poison',poison:'regen',clone:'light',env:null,block:'thunder',sp:'speed',power:'thunder'};
function reasons(res,x,env,sx,sy){
  const X=res.st[x],Y=res.st[1-x];const out=[];
  if(X.pierce>0&&X.pierce>=0.4*X.dealt)out.push({k:'pierce',w:X.pierce/X.dealt,t:'雷撃が相手の防御を貫通した'});
  if(X.healed>20&&X.healed>=0.5*Y.dealt)out.push({k:'heal',w:X.healed/(Y.dealt+1),t:'回復能力が長期戦で有効だった'});
  if(X.actions-Y.actions>=5)out.push({k:'speed',w:(X.actions-Y.actions)/10,t:'速度差によって先手を取り続けた'});
  if(X.dodges>=5)out.push({k:'dodge',w:X.dodges/8,t:'回避で攻撃を'+X.dodges+'回しのいだ'});
  if(X.poison>0&&X.poison>=0.25*X.dealt)out.push({k:'poison',w:X.poison/X.dealt+.2,t:'闇の毒がじわじわ効いた'});
  if(sx.split&&res.clones[x]>0&&res.winner===x)out.push({k:'clone',w:.6,t:'分身を相手が処理しきれなかった'});
  if(Y.env>0&&Y.env>=0.2*Y.taken)out.push({k:'env',w:Y.env/Y.taken+.2,t:'相手が'+ENVS[env].name+'の環境に体力を削られた'});
  if(X.blocked>0.5*Y.dealt&&X.blocked>30)out.push({k:'block',w:X.blocked/(Y.dealt+X.blocked),t:'防御が攻撃を受け止めた'});
  if(X.spDmg>=0.3*X.dealt&&X.spDmg>0)out.push({k:'sp',w:X.spDmg/X.dealt,t:'特殊能力「'+sx.ab.n+'」が決め手になった'});
  out.sort((a,b)=>b.w-a.w);
  if(!out.length)out.push({k:'power',w:0,t:res.reason==='time'?'時間切れ時の残りHPで上回った':'総合的な火力で上回った'});
  return out.slice(0,3);
}

// counter tags vs a dominant tag
const COUNTER={fire:['regen','ice'],claw:['armor','crystal'],horn:['speed','poison'],crystal:['thunder','poison'],sonic:['regen','armor'],eye:['armor','regen'],armor:['thunder','poison'],regen:['poison','thunder'],thunder:['speed','wing'],speed:['poison','light'],wing:['poison','light'],camo:['light','poison'],poison:['regen','thunder'],light:['armor','regen'],split:['light','poison'],ice:['poison','thunder']};

function genOpponent(rng,nEvo,playerEvos,counter,env){
  const bases=Object.keys(BASES); const base=bases[Math.floor(rng()*bases.length)];
  const evos=[]; let pref=[];
  if(counter&&playerEvos.length){const d=dominantTag(playerEvos);pref=(COUNTER[d]||[]).slice();}
  if(env==='glacier'&&rng()<.4)pref.push('ice'); if(env==='storm'&&rng()<.4)pref.push('thunder'); if(env==='abyss'&&rng()<.4)pref.push('regen'); if(env==='forest'&&rng()<.4)pref.push('camo'); if(env==='volcano'&&rng()<.4)pref.push('regen');
  let guard=0;
  while(evos.length<nEvo&&guard++<50){
    let id; const oe=elemsOf(evos);
    if(!oe.length)id=rng()<.03?'eye':rng()<.06?EL_RARE[Math.floor(rng()*2)]:(pref.find(p=>ELEMS.includes(p)&&p!=='eye')||EL_COMMON[Math.floor(rng()*4)]);
    else{if(pref.length&&rng()<.7)id=pref.shift(); else id=TRAITS[Math.floor(rng()*TRAITS.length)];if(ELEMS.includes(id)&&!oe.includes(id)&&rng()>0.1)continue;}
    if(id==='split'&&evos.includes('split'))continue;
    if(loadOf([...evos,id])>LOAD_CAP)continue;
    evos.push(id);
  }
  const dirs=Object.keys(DIRECTIVES);
  return {base,evos,dir:dirs[Math.floor(rng()*dirs.length)]};
}

function genCandidates(rng,evos,n,lossKey,o){
  o=o||{};const els=elemsOf(evos);
  if(!els.length){ // 最初の進化：属性を決める（光・闇はレア）
    const p=EL_COMMON.slice();for(let i=p.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[p[i],p[j]]=[p[j],p[i]];}
    const le=(ENV_EL[o.env]||[]).filter(e=>p.includes(e));le.forEach(e=>{p.splice(p.indexOf(e),1);p.unshift(e);});
    const picks=p.slice(0,Math.min(n,4));if(picks.length<n)picks.push(EL_COMMON[Math.floor(rng()*4)]);if(rng()<(o.streak>=3?0.2:0.04))picks[picks.length-1]='eye';else if(rng()<0.03)picks[picks.length-1]='light';else if(rng()<0.03)picks[picks.length-1]='poison';
    return [...new Set(picks)].map(id=>({id,res:false,el:1,rare:EL_RARE.includes(id)||id==='eye'}));}
  const pool=TRAITS.concat(!o.plain&&typeof unlockedEvos==='function'?unlockedEvos():[]).filter(id=>!(id==='split'&&evos.includes('split')));
  const picks=[]; const res={};const extra=[];
  if(els.length<2){ // レア：2つ目の属性
    if(!els.includes('light')&&rng()<(o.noLoss?0.25:0.03))extra.push('light');
    else if(!els.includes('poison')&&rng()<(o.lostLast?0.25:0.03))extra.push('poison');
    else if(!els.includes('eye')&&rng()<(o.streak>=3?0.1:0.02))extra.push('eye');
    else if(rng()<(o.wonLast?0.2:0.05)){const cs=EL_COMMON.filter(e=>!els.includes(e));extra.push(cs[Math.floor(rng()*cs.length)]);}}
  extra.forEach(id=>{picks.push(id);});
  if(o.env){const ft=(ENV_FAV[o.env]||[]).filter(t=>pool.includes(t)&&!picks.includes(t));if(ft.length&&rng()<0.6)picks.push(ft[Math.floor(rng()*ft.length)]);}
  (o.land||[]).forEach(id=>{if(!picks.includes(id)&&rng()<0.4)picks.push(id);});
  const c=tagCounts(evos);
  // combo progress candidate
  const prog=[];
  SPECIALS.forEach(sp=>{const have=sp.req.filter(t=>c[t]).length;const miss=sp.req.filter(t=>!c[t]);if(have>0&&miss.length===1)prog.push(miss[0]);});
  if(prog.length){const id=prog[Math.floor(rng()*prog.length)];if(pool.includes(id)&&!picks.includes(id)){picks.push(id);res[id]=1;}}
  if(lossKey&&SUG_TAG[lossKey]&&pool.includes(SUG_TAG[lossKey])&&!picks.includes(SUG_TAG[lossKey]))picks.push(SUG_TAG[lossKey]);
  let g=0; while(picks.length<n&&g++<100){const id=pool[Math.floor(rng()*pool.length)];if(!picks.includes(id))picks.push(id);}
  // 負荷の上限：選べる候補を必ず2つ以上入れる
  if(o.room!=null){const ok=id=>loadFits(evos,id,o.room);let q=0;while(picks.filter(ok).length<2&&q++<200){const id=pool[Math.floor(rng()*pool.length)];if(picks.includes(id)||!ok(id))continue;const i=picks.map(ok).lastIndexOf(false);if(i>=0)picks[i]=id;else picks.push(id);}}
  // shuffle
  for(let i=picks.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[picks[i],picks[j]]=[picks[j],picks[i]];}
  return picks.slice(0,Math.max(n,picks.length)).map(id=>({id,res:!!res[id]||!!findSpecial([...evos,id])&&!findSpecial(evos),el:ELEMS.includes(id)?1:0,rare:ELEMS.includes(id)}));
}

// ===== dex catalog =====
const TAG_IDS=Object.keys(TAGS);
const ENV_TAGS={volcano:['regen','armor','poison'],glacier:['ice','wing','armor'],forest:['camo','light','poison'],abyss:['regen','camo','split'],storm:['thunder','wing','armor']};
const ENV_HOME={volcano:'beast',glacier:'shell',forest:'puff',abyss:'slime',storm:'draco'};
const ENV_FAV={volcano:[...ENV_TAGS.volcano,'fire'],glacier:[...ENV_TAGS.glacier,'crystal'],forest:[...ENV_TAGS.forest,'claw'],abyss:[...ENV_TAGS.abyss,'sonic'],storm:[...ENV_TAGS.storm,'horn'],moon:['wing','light','camo','eye']};
function envBonus(s,env){const f=ENV_FAV[env]||[];let b=0;f.forEach(t=>{if(s.tags&&s.tags[t])b+=0.06*Math.min(2,s.tags[t]);});if(ENV_HOME[env]===s.base)b+=0.10;return Math.min(0.28,b);}
const ENV_ADJ={volcano:'熔岩',glacier:'氷原',forest:'深緑',abyss:'深海',storm:'雷雲'};
const RARE={pure:{n:'純血種',h1:'ひとつの性質を極めた者',h2:'同じ性質の進化を3回選ぶ'},over:{n:'暴走種',h1:'限界を超えてなお立つ者',h2:'遺伝子負荷を上限の13まで使い切って最終試験に勝つ'},mut:{n:'突然変異種',h1:'金色に輝く候補から生まれる',h2:'まれに出る金枠の「変異」候補を選ぶ'}};
const DEX=[];
Object.keys(BASES).forEach(b=>TAG_IDS.forEach(t=>DEX.push({id:'b:'+b+':'+t,cat:'base',name:TAGS[t].pre+BASES[b].name,base:b,evos:[t],h1:BASES[b].name+'の系統',h2:TAGS[t].n+'の進化を中心に育てる',tags:[t]})));
SPECIALS.forEach(sp=>DEX.push({id:'s:'+sp.id,cat:'special',name:sp.name,base:'slime',evos:sp.req.slice(),h1:sp.req.length+'つの性質が共鳴して生まれるらしい',h2:sp.req.map(t=>TAGS[t].n).join('＋')+' を組み合わせる',tags:sp.req}));
Object.keys(RARE).forEach(k=>Object.keys(BASES).forEach(b=>DEX.push({id:'r:'+k+':'+b,cat:'rare',name:BASES[b].name+'の'+RARE[k].n,base:b,evos:[],h1:RARE[k].h1,h2:BASES[b].name+'で'+RARE[k].h2,tags:[]})));
SPECIALS.forEach(sp=>DEX.push({id:'g:'+sp.id,cat:'god',name:'神・'+sp.name,base:'draco',evos:sp.req.slice(),god:true,h1:'特殊進化の先にある、神の領域',h2:sp.req.map(t=>TAGS[t].n).join('＋')+'の特殊進化で、最終試験を残りHP60%以上で突破する',tags:sp.req}));
Object.keys(ENV_TAGS).forEach(e=>ENV_TAGS[e].forEach(t=>DEX.push({id:'e:'+e+':'+t,cat:'env',name:ENV_ADJ[e]+TAGS[t].pre+'種',base:'beast',evos:[t],h1:ENVS[e].name+'に適応した姿',h2:TAGS[t].n+'を持って'+ENVS[e].name+'の最終試験に勝つ',tags:[t],env:e})));
function dexIds(base,evos,mut,env,win,god){
  const out=[];if(god){const g=findSpecial(evos);if(g)out.push('g:'+g.id);}const d=dominantTag(evos);if(d)out.push('b:'+base+':'+d);
  const sp=findSpecial(evos);if(sp)out.push('s:'+sp.id);
  const c=tagCounts(evos);if(Object.values(c).some(v=>v>=3))out.push('r:pure:'+base);
  if(mut>=0)out.push('r:mut:'+base);
  if(win&&loadOf(evos)>=LOAD_CAP)out.push('r:over:'+base);
  if(win&&env)(ENV_TAGS[env]||[]).forEach(t=>{if(c[t])out.push('e:'+env+':'+t);});
  return out;
}
function isGod(evos,win,hpRatio){return !!(win&&findSpecial(evos)&&hpRatio>=0.6);}
// ===== share codes (ASCII letters/digits only) =====
const BKEYS=Object.keys(BASES),EKEYS=[...ENV5,'moon'],DKEYS=Object.keys(DIRECTIVES);
function hexName(s){return Array.from(new TextEncoder().encode(s||'')).map(b=>b.toString(16).padStart(2,'0')).join('');}
function unhexName(h){try{const a=(h.match(/../g)||[]).map(x=>parseInt(x,16));return new TextDecoder().decode(new Uint8Array(a));}catch(e){return '';}}
function bEnc(b){const i=BKEYS.indexOf(b);return i>=0?String(i):'h'+'abcdefghijklm'[Math.max(0,HKEYS.indexOf(b))];}
function encodeCreature(c){return bEnc(c.base)+c.evos.map(id=>{const i=TAG_IDS.indexOf(id);return i<10?String(i):'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i-10];}).join('')+'k'+DKEYS.indexOf(c.dir||'first')+EKEYS.indexOf(c.env||'forest')+(c.mut>=0?c.mut:'n')+(c.god===2?'G':c.god?'g':'')+(c.awk?'a':'')+(c.bond>0?'b'+Math.min(9,c.bond-1):'')+(c.pers!=null&&c.pers>=0?'q'+c.pers:'')+(c.skin&&SKIN_IDS.includes(c.skin)?'s'+SKIN_IDS.indexOf(c.skin).toString(16):'')+((c.win||c.home)?'w':'')+'x'+hexName((c.name||'').slice(0,12))+(c.player?'p'+hexName(c.player.slice(0,12)):'');}
function decodeCreature(code){
  const m=/^([0-4]|h[a-m])([0-9A-Z]{1,5})k([0-7])([0-5])([0-4n])([gG]?)(a?)(?:b([0-9]))?(?:q([0-5]))?(?:s([0-9a-f]))?(w?)x([0-9a-f]*)(?:p([0-9a-f]*))?$/.exec(code||'');if(!m)return null;
  const evos=m[2].split('').map(ch=>TAG_IDS[/[0-9]/.test(ch)?+ch:10+'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(ch)]);if(evos.some(e=>!e))return null;if(evos.filter(e=>e==='split').length>1)return null;
  return {base:m[1].length>1?HKEYS['abcdefghijklm'.indexOf(m[1][1])]:BKEYS[+m[1]],evos,dir:DKEYS[+m[3]],env:EKEYS[+m[4]],mut:m[5]==='n'?-1:+m[5],god:m[6]==='G'?2:m[6]?1:0,awk:!!m[7],bond:m[8]!=null?+m[8]+1:0,pers:m[9]!=null?+m[9]:-1,skin:m[10]!=null?(SKIN_IDS[parseInt(m[10],16)]||null):null,home:m[11]?EKEYS[+m[4]]:null,name:unhexName(m[12]),player:unhexName(m[13]||'')};
}
if(typeof module!=='undefined')module.exports={envBonus,ENV_FAV,ENV_HOME,PERS,ENV5,powerOf,isGod,mulberry32,TAGS,BASES,EVOS,EVO,SPECIALS,ENVS,DIRECTIVES,LOAD_CAP,buildStats,simulate,reasons,genOpponent,genCandidates,findSpecial,loadOf,DEX,dexIds,encodeCreature,decodeCreature,creatureName,rarityOf,tagCounts,dominantTag,SUG,SUG_TAG};
