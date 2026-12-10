'use strict';
const VERSION='2026.12.10.1';   // 版の表記（起動時のタイトルの右下と設定）。main に入れるたびに上げる：日付.その日の何回目か
/* =====================================================================
   DATA  ― 数値・台本・色の定義（将来 data/*.js に切り出す）
   ===================================================================== */
const SAVE_KEY='hikari_save';
const SAVE_VERSION=6;
const ACH_BONUS=0.05;   // 実績1つにつき、すべての生産 +5%（足し算。どの層でリセットしても消えない）
const SECONDS_PER_YEAR=3.156e7;
const SHIP_K=33;              // 現実1秒あたりの船内秒
const GOAL_LY=10000;
const ARRIVE_RATIO=0.99;      // この割合まで来たら「光速の限界へ」が開く

const COLORS=[
  {name:'橙',rgb:[255,150,72], nx:.07,ny:.77,nr:170,ay:.72,lose:'夕焼けの色が、わからなくなった。',back:'夕方の橙。'},
  {name:'緑',rgb:[90,225,160], nx:.93,ny:.80,nr:160,ay:.56,lose:'若葉の色が、わからなくなった。',back:'若葉の緑。'},
  {name:'桃',rgb:[245,120,200],nx:.13,ny:.25,nr:150,ay:.42,lose:'花の色が、わからなくなった。',back:'花の色。'},
  {name:'黄',rgb:[255,220,110],lose:'窓の明かりの色が、わからなくなった。',back:'窓の明かり。'},
  {name:'青',rgb:[100,155,255],nx:.90,ny:.115,nr:190,ay:.275,lose:'空の青が、薄れていく。',back:'空の青。'},
  {name:'白',rgb:[246,247,252],lose:'雪の白さが、思い出せない。',back:'雪の白。'},
  {name:'灰',rgb:[165,168,178],lose:'空の色が、思い出せない。',back:'雨の匂い。'}
];
const LOSE_YEARS=[1,5,25,150,800,2500];
// ③の航海で見つける色（星座の隣に、新しい星座として並ぶ）
const NEW_COLORS=[
  {name:'紫',rgb:[180,140,255],find:'渦の紫。知らない色がある。'},
  {name:'藍',rgb:[90,111,224],find:'深い藍。銀河が、群れになって流れている。'},
  {name:'銀',rgb:[205,210,226],find:'網の銀。銀河をつなぐ糸が、光っている。'},
  {name:'赤',rgb:[255,120,110],find:'はじまりの赤。最初の光が、ここまで届いていた。'}
];
const GREY_STAGE=21;

const DEVICES=[
  {name:'太陽帆',cost:10,prod:0.5,unlock:0,col:0,emb:'sail',trait:'加速するほど効率が上がる（段階ごとに+25%、9の数でさらに上がる）'},
  {name:'核分裂炉',cost:120,prod:5,unlock:2,col:1,emb:'atom',trait:'1台ごとに全装置+0.5%（最大+100%）'},
  {name:'核融合炉',cost:1500,prod:55,unlock:8,col:3,emb:'fusion',trait:'流星群の器が満ちるほど強い（最大×3）'},
  {name:'反物質炉',cost:2.2e4,prod:650,unlock:10,col:4,emb:'anti',trait:'緊急停止後の5分間 ×3'},
  {name:'恒星集光殻',cost:3.4e5,prod:8000,unlock:15,col:2,emb:'shell',trait:'太陽帆10台ごとに+10%',spawn:{to:0,rate:0.5,why:'あふれた光が膜を押し広げ、帆になる'}},
  {name:'パルサー共振器',cost:5.5e6,prod:1e5,unlock:17,col:5,emb:'pulsar',trait:'タップ後10秒間 ×4',spawn:{to:3,rate:0.3,why:'強磁場で生まれた陽電子を閉じ込める'}},
  {name:'ブラックホール抽出炉',cost:9e7,prod:1.25e6,unlock:19,col:0,emb:'hole',trait:'故郷で過ぎた年月が長いほど強い',spawn:{to:2,rate:0.4,why:'降着円盤のプラズマを切り分けて点火する'}},
  {name:'真空エネルギー炉',cost:1.5e9,prod:1.6e7,unlock:21,col:4,emb:'vacuum',trait:'覚えたスキル1つにつき+15%'},
  {name:'時間の錨',cost:5e6,prod:0,unlock:14,col:6,emb:'anchor',trait:'（使わない）',growth:1.5},
  // ③の航海で目的地に着くと加わる装置（find＝見つけた目的地の数。col 7〜10 は NEW_COLORS）
  {name:'銀河核炉',cost:2e10,prod:3e8,unlock:12,find:1,col:7,emb:'galaxy',trait:'航海で進んだ距離が長いほど強い'},
  {name:'暗黒物質炉',cost:5e11,prod:6e9,unlock:12,find:2,col:8,emb:'dark',trait:'見えない重さが、持っている装置1台ごとに+0.2%'},
  {name:'網の糸車',cost:2e13,prod:1.5e11,unlock:12,find:3,col:9,emb:'web',trait:'見つけた色1つにつき ×2'},
  {name:'背景放射の器',cost:1e15,prod:4e12,unlock:12,find:4,col:10,emb:'cmb',trait:'航海に出てからの時間が長いほど強い'}
];
const ANCHOR=8;
const PRODI=DEVICES.map((_,i)=>i).filter(i=>i!==ANCHOR);   // 生産する装置
const DEVICE_GROWTH=1.15;
const MILESTONES=[25,50,100,200];
const SYN=['核分裂炉1台ごとに太陽帆+2%','核融合炉1台ごとに核分裂炉+2%','パルサー共振器1台ごとに核融合炉+3%','太陽帆1台ごとに反物質炉+1%','ブラックホール抽出炉1台ごとに集光殻+3%','1台ごとにタップの獲得+2%','時間の錨1台ごとに抽出炉+5%','持っている装置の種類1つにつき+10%'];
const UPGRADES=[];for(let i=0;i<8;i++){UPGRADES.push({id:'u'+i+'a',dev:i,need:10,cost:DEVICES[i].cost*100,text:'生産×2'});UPGRADES.push({id:'u'+i+'b',dev:i,need:50,cost:DEVICES[i].cost*1e4,text:SYN[i]});}

const REGIONS=[
  {name:'母港の外縁',from:0,m:{}},
  {name:'恒星の近く',from:10,m:{0:2,4:2},line:'恒星の近くに入った。帆がよく膨らむ。'},
  {name:'星雲帯',from:100,m:{0:0.5,2:2},line:'星雲帯に入った。光が鈍く、水素が濃い。'},
  {name:'パルサーの海',from:1000,m:{5:2,3:2},line:'パルサーの海に入った。規則正しい鼓動が聞こえる。'},
  {name:'暗黒領域',from:3000,m:{0:0.25,7:2,6:2},line:'暗黒領域に入った。星の光が、ほとんど届かない。'},
  {name:'故郷の星系',from:7000,m:{all:1.5,0:2},line:'故郷の星系に入った。'}
];

const C_KMS=299792;
const KMS=[0,10,30,100,300,1000,3000];          // 秒速km の段階（3,000km/sで光速の約1%）
const SPEEDS=[0,10/C_KMS,30/C_KMS,100/C_KMS,300/C_KMS,1000/C_KMS,0.01,0.05,0.1,0.3,0.5,0.9]; // 光速比。0.9より上は9が増える
const STAGE_MULT=500;   // 光速の99%より先は、段階ごとに加速コストがこの倍率で上がる
const STAGE_COST=[0,5,12,25,50,100,200,400,800,1500,3000,8000,2e4];   // 段階12（光速の99%）まで。その先は STAGE_MULT 倍ずつ（stageCost）
const MAX_STAGE=22;
const TOP_STAGE=MAX_STAGE+10;
const VOY_CAP=TOP_STAGE+250;   // 2026-11-17：航海には天井がない（9の数を伸ばし続ける）。数の上限（1e308）を越えないための目安
const LIGHT_N=+((typeof process!=='undefined'&&process.env.LIGHT_N)||66);   // ⑤ 光になれる9の数（宇宙を一度畳んだあと）   // 故郷への周回は、はじめから9が22個まで加速できる（2026-11-11）。9が12個より先は1段ごとに STAGE_MULT 倍で、強くなった周ほど先へ届く
const OFF_NOW=+((typeof process!=='undefined'&&process.env.OFF_NOW)||0.8),WIND_X=+((typeof process!=='undefined'&&process.env.WIND_X)||10),WIND_CAP=+((typeof process!=='undefined'&&process.env.WIND_CAP)||86400);   // 追い風の残りの上限（秒、2026-11-19：静かな空域を何度も通ると20日目に130時間たまっていた）
   // 追い風（2026-11-16）：留守の間のエネルギーは OFF_NOW（8割）だけすぐ入り、残りは追い風の時間（S.windT 秒）になって、遊んでいる間に生産 ×WIND_X で吹く（2026-11-16 にエネルギーから時間に変えた）
// 航路の分かれ道（2026-11-16）：航海で遊んでいる間、FORK_INT 秒ごとに分かれ道が出る。選ばなければ FORK_LIFE 秒でまっすぐ進む
const FORK_INT=+((typeof process!=='undefined'&&process.env.FORK_INT)||600),FORK_LIFE=180,NEB_T=600;
// 航路図（2026-11-17）：距離が2倍になるごとの「宙域」で、次に向かう星系を選ぶ。星系の性格（その宙域のあいだ効く）
const FORKS=[{id:'cluster',name:'明るい星団',col:[255,226,190]},{id:'wreck',name:'古い星の残骸',col:[220,200,170]},{id:'neb',name:'星雲',col:[150,170,255]},{id:'calm',name:'静かな空域',col:[200,235,255]},{id:'rough',name:'荒れた宙域',col:[255,150,130]},{id:'unknown',name:'未知の星系',col:[210,190,255]}];
// ③ 光子（2026-11-17 試作）：航海で開く、もう一つの装置の列。いちばん下が光子を作り、上の装置は下の装置を生む。光子は列と「光子の帆」に使う。帆の段ごとに船の時間が掛け算で速くなる
const PH_DEV=[{name:'光子の受け皿',cost:10,g:1.6,rate:1},{name:'光の井戸',cost:1e3,g:2.2,rate:0.2,find:1},{name:'星の炉心',cost:1e5,g:3,rate:0.1,find:2},{name:'銀河の灯',cost:1e8,g:4,rate:0.05,find:3}];
const _E=k=>(typeof process!=='undefined'&&process.env[k]);
const SAIL_COST=+(_E('SAIL_COST')||50),SAIL_G=+(_E('SAIL_G')||15),SAIL_X=+(_E('SAIL_X')||1.15),SAIL_PH=+(_E('SAIL_PH')||0),PF_X=+(_E('PF_X')||1.3),   // 帆：段ごとに生産と航海の距離 ×1.25（光子の生産にはかけない）、値段は段ごとに10倍（2026-11-17 試算で調整。×1.5・6倍・光子にもかけると、宇宙の果てが1日以上早まった）
PH_AUTO_FIND=1,PH_AUTO_R=0.25,   // 光子の列の自動購入：隣の銀河に着くと開く。手元の光子の4分の1までで安い順に買い、残りは引き直すときの帆に（2026-11-17）
PH_TAP=2,PH_TAP_MIN=1,PH_MET=30,PH_MET_MIN=5;   // 窓をタップすると光子の生産2秒分（最低1）、流れ星を捕まえると30秒分（最低5）
const ROUTE_TYPES=['cluster','wreck','neb','calm','rough'],ROUTE_UNKNOWN=0.12,ROUTE_CALM=1200,ROUTE_NEB=3,ROUTE_ROUGH=5,ROUTE_ROUGH_P=0.5,ROUTE_WRECK=0.1;
// 引き直しをすすめる目安：得られる航跡が「今までの合計 × REDRAW_R」以上（以前は合計以上＝1）
const FORK_LINES={cluster:'星団の光が、帆いっぱいに当たる。',neb:'星雲の中を、光が速く流れていく。',wreck:'古い星の残骸に、誰かの航跡が残っていた。',calm:'静かな空域。故郷の光が、少しだけ近い。',rough:'荒れた宙域。船がきしむ。',unknown:'見たことのない星。何かを、思い出しかけた。'};
const LC_A=+((typeof process!=='undefined'&&process.env.LC_A)||5),LC_B=+((typeof process!=='undefined'&&process.env.LC_B)||1.52);   // ④ 光の上限の値段（2026-11-16 に急にした。⑤まで遊び方Cで3〜4週間）
const REDRAW_R=+((typeof process!=='undefined'&&process.env.REDRAW_R)||1);
const TIME_K=0.3;   // 故郷への周回で9が12個より先は、故郷の時間と生産の速まりを γ のこの乗にとどめる（周回が数分に縮まないように）
const FINAL_N=2;   // 9が12個から数えて、この数の段階は FINAL_MULT 倍で上がる
const FINAL_MULT=25;   // 9が11個 → 12個の加速は、ひとつ前の段階の値段のこの倍（ほかは STAGE_MULT 倍）。1周目の後半に届く目標にするため
const BRAKE_STAGE=11;    // 緊急停止が使えるのは光速の90%から
const DILATION_STAGE=11; // ここから表示の主役を「時間の進み」にする

const SKILLS=[
  {id:'p1',br:0,step:0,name:'推力効率 I',desc:'加速コスト −20%',cost:1},
  {id:'p2',br:0,step:1,name:'推力効率 II',desc:'加速コスト さらに −30%',cost:3},
  {id:'p3',br:0,step:2,name:'慣性航法',desc:'船内時間 ×1.5。生産も故郷の時間も速くなる',cost:10},
  {id:'pA',br:0,step:3,fork:-1,name:'瞬発',desc:'加速してから60秒間、生産 ×5',cost:30},
  {id:'pB',br:0,step:3,fork:1,name:'巡航',desc:'9の数1つにつき生産 +20%',cost:30},
  {id:'p5',br:0,step:4,name:'相対論的航法',desc:'外の時間による生産の倍率 ×1.5',cost:100},
  {id:'e1',br:1,step:0,name:'発電効率',desc:'全装置の生産 ×2',cost:1},
  {id:'e2',br:1,step:1,name:'流れ星の道',desc:'窓を横切る流れ星が1.5倍よく現れる',cost:3},
  {id:'e3',br:1,step:2,name:'濃い流星群',desc:'流星群の流れ星 +50%',cost:10},
  {id:'eA',br:1,step:3,fork:-1,name:'連鎖反応',desc:'台数の節目の倍率 ×2→×3',cost:30},
  {id:'eB',br:1,step:3,fork:1,name:'光の手ざわり',desc:'捕まえた流れ星 ×2。連続の倍率の上限 ×3 → ×5',cost:30},
  {id:'e5',br:1,step:4,name:'余剰の循環',desc:'TIER の効果 ×1.5（1段ごとの倍率 ×1.25）',cost:100},
  {id:'c1',br:2,step:0,name:'長い眠り I',desc:'放置の上限 8時間',cost:1},
  {id:'c2',br:2,step:1,name:'受信感度',desc:'タップ ×3',cost:3},
  {id:'c3',br:2,step:2,name:'長い眠り II',desc:'放置の上限 24時間',cost:10},
  {id:'cA',br:2,step:3,fork:-1,name:'能動',desc:'タップ ×5、パルサーの効果時間 2倍',cost:30},
  {id:'cB',br:2,step:3,fork:1,name:'放置',desc:'不在中の生産 ×2',cost:30},
  {id:'c5',br:2,step:4,name:'過去への投資',desc:'停止後、前回の最大生産60秒分を持ち越す',cost:100},
  {id:'pS',br:0,step:5,name:'スリングショット',desc:'航路の区域が変わるたびに、60秒間 生産×3',cost:500},
  {id:'pI',br:0,step:6,name:'惰性',desc:'加速しない時間が長いほど生産が上がる（5分で最大×3、加速でリセット）',cost:2000},
  {id:'pW',br:0,step:7,name:'ワープの残像',desc:'加速するたびに、加速前の生産60秒ぶんを受け取る',cost:8000},
  {id:'eC',br:1,step:5,name:'臨界',desc:'装置の台数が節目に届いた瞬間から30秒間 生産×2',cost:800},
  {id:'eR',br:1,step:6,name:'共鳴炉',desc:'同じTIER（II以上）の装置が3種類以上そろうと全生産×1.5',cost:4000},
  {id:'cS',br:2,step:5,name:'流れ星',desc:'ときどき窓を流れ星が横切る。タップでつかむと生産5分ぶん',cost:500},
  {id:'cL',br:2,step:6,name:'故郷からの便り',desc:'色を一つ失うたびに、生産10分ぶんのエネルギーを受け取る',cost:1500},
  {id:'cC',br:2,step:7,name:'ため撃ち',desc:'10秒間タップしないと、次の1回のタップが×20',cost:6000},
  {id:'cM',br:2,step:8,name:'記憶の欠片',desc:'失った色1つにつき、生産+20%',cost:20000},
  {id:'a0',br:3,step:0,name:'自動化：太陽帆',desc:'太陽帆を、買えるエネルギーが溜まると自動で買う',cost:1},
  {id:'a1',br:3,step:1,name:'自動化：核分裂炉',desc:'核分裂炉を、買えるエネルギーが溜まると自動で買う',cost:2},
  {id:'a2',br:3,step:2,name:'自動化：核融合炉',desc:'核融合炉を、買えるエネルギーが溜まると自動で買う',cost:4},
  {id:'a3',br:3,step:3,name:'自動化：反物質炉',desc:'反物質炉を、買えるエネルギーが溜まると自動で買う',cost:8},
  {id:'a4',br:3,step:4,name:'自動化：恒星集光殻',desc:'恒星集光殻を、買えるエネルギーが溜まると自動で買う',cost:16},
  {id:'a5',br:3,step:5,name:'自動化：パルサー共振器',desc:'パルサー共振器を、買えるエネルギーが溜まると自動で買う',cost:32},
  {id:'a6',br:3,step:6,name:'自動化：ブラックホール抽出炉',desc:'ブラックホール抽出炉を、買えるエネルギーが溜まると自動で買う',cost:64},
  {id:'a7',br:3,step:7,name:'自動化：真空エネルギー炉',desc:'真空エネルギー炉を、買えるエネルギーが溜まると自動で買う',cost:128},
  {id:'aA',br:3,step:8,name:'自動化：加速',desc:'次の加速に必要なエネルギーが溜まると自動で加速する',cost:2000},
  {id:'aT',br:3,step:9,name:'自動化：TIER',desc:'全装置のTIERを、上げられるようになり次第、自動で上げる',cost:8000},
  {id:'aR',br:3,step:10,name:'自動化：流星群',desc:'器が「極大」まで満ちたら、自動で流星群を呼ぶ',cost:20000},
  // 残光で灯す上位の星（glow＝灯すのに要る残光。灯した星は周回の最初から覚えている。歪みでは覚えない）
  {id:'pR',br:0,step:8,name:'余韻',desc:'緊急停止のあと、停止したときの速度の半分の段階から始まる',cost:0,glow:20},
  {id:'pL',br:0,step:9,name:'光の帆',desc:'速度の段階1つにつき、生産 +10%',cost:0,glow:40},
  {id:'eL',br:1,step:7,name:'余熱',desc:'買ったばかりの装置は、60秒間 生産×2',cost:0,glow:20},
  {id:'eM',br:1,step:8,name:'濃い光',desc:'生産の桁が1.02倍になる',cost:0,glow:40},
  {id:'c7',br:2,step:9,name:'長い眠り III',desc:'放置の上限 72時間',cost:0,glow:20},
  {id:'cG',br:2,step:10,name:'帰郷の信号',desc:'色を一つ失うたびに、30秒間 生産×10',cost:0,glow:40},
  {id:'a8',br:3,step:11,name:'出だしの風',desc:'周回の最初の10分は生産×5',cost:0,glow:20},
  {id:'aM',br:3,step:12,name:'連なる船',desc:'上位の装置1台につき、下の装置の生産 +0.2%（最大×3）。スキルも前の順に自動で覚える',cost:0,glow:40}
];
/* 再出発（第二層）：故郷に着いたあと、もう一度遠い宙域から船を出す（強くてニューゲーム） */
// ③ さらに遠くへ：故郷を出発点に、目的地を順に目指す長い航海
const DEST=[{name:'隣の銀河',ly:2.5e6},{name:'銀河群',ly:3e7},{name:'大規模構造',ly:5e8},{name:'宇宙の果て',ly:4.65e10}];
const VOY_BASE=+((typeof process!=='undefined'&&process.env.VOY_BASE)||20);        // 航海の距離の伸びの基準倍率
const TRAIL=[  // 航跡の強化
  {id:'va',name:'航跡の加速',max:0,cost:l=>3*Math.pow(2,l),text:l=>'航海で9を1つ増やす値段の上がり方 ×'+fmtN(vaMultAt(l))},   // 2026-11-17：「航海の速さ（距離 ×2.7）」から作り替え。③でも9の数が伸びるように
  {id:'ls',name:'記憶の源',max:0,cost:l=>5*Math.pow(2,l),text:l=>'航海で入る記憶 ×'+Math.pow(2,l)},
  {id:'pf',name:'光子の灯り',max:0,cost:l=>4*Math.pow(2,l),text:l=>'光子の列の生産 ×'+fmtN(Math.pow(PF_X,l))},   // 2026-11-17：帆が毎回同じ段で止まらないように、航海ごとに光子が育つ
  {id:'em',name:'残り火',max:1,open:()=>S.uni>0,cost:()=>60,text:()=>'引き直した直後、前の航海の最後の生産1分ぶんを持って出る'},   // 2026-12-08：④（宇宙を一度畳んだあと）から。自動の引き直しでも効く。加速の値段は1段ごとに数百倍なので、1分ぶんでほぼ前の速さの1段手前まで一気に戻る（段を増やしても差がほとんど出ないので1段だけ）
  {id:'ps',name:'先回り',max:4,cost:l=>10*Math.pow(3,l),text:l=>'引き直したあと、前の航海の9の数の'+(20*l)+'%から始まる'}   // 2026-11-17：「段階2l から」は光速の90%までで意味がなかった
];
function emSec(l){return l>0?60:0;}   // 残り火：前の航海の最後の生産の60秒ぶん
function trailOpen(a){return !a.open||a.open();}
function fmtN(n){return n<100?String(Math.round(n*100)/100):n<1e4?String(Math.round(n)):n.toExponential(1).replace('+','');}
function colRGB(c){return c<7?COLORS[c].rgb:NEW_COLORS[c-7].rgb;}   // 装置の色（7〜は航海で見つけた色）
const RESTART_BASE=30;   // 1回着くごとの残光。再出発の回数1回につき+10%
const RM_K=+((typeof process!=='undefined'&&process.env.RM_K)||0.85),RM_MIN=+((typeof process!=='undefined'&&process.env.RM_MIN)||100);
const VA_K=+((typeof process!=='undefined'&&process.env.VA_K)||0.9),VA_MIN=+((typeof process!=='undefined'&&process.env.VA_MIN)||20);
function vaMultAt(l){return Math.max(VA_MIN,stageMultAt(glow('rm'))*Math.pow(VA_K,l));}   // 航海の1段ごとの倍率（航跡の加速で下がる）
function stageMultAt(l){return Math.max(RM_MIN,STAGE_MULT*Math.pow(RM_K,l));}
const CHAL_GATE=+((typeof process!=='undefined'&&process.env.CHAL_GATE)||2);
const MW_K=+((typeof process!=='undefined'&&process.env.MW_K)||1);   // 記憶の重み：1段ごとに、持っている記憶1つにつき生産 +1%
function wMultAt(l){return l<=3?[1,2,5,10][l]:10*Math.pow(2,l-3);}
const AFTERGLOW=[  // max:0 は上限なし
  {id:'mw',name:'記憶の重み',max:0,cost:l=>5*Math.pow(2,l),text:l=>'使わずに持っている記憶1つにつき、生産 +'+(MW_K*l)+'%',what:'持っている記憶1つあたりの生産',val:l=>'+'+(MW_K*l)+'%',hint:'灯さずに持っておくほど強い'},   // 2026-11-17：歪みの増幅をやめ、持っている記憶で強くなる（灯すか持つかの選択）
  {id:'sk',name:'船内時間',max:0,cost:l=>5*Math.pow(2,l),text:l=>'船内時間 ×'+(1+0.25*l)+'。生産も故郷の時間も速くなる',what:'船内時間',val:l=>'×'+(1+0.25*l),hint:'生産も故郷の時間も速くなる'},
  {id:'rm',name:'航路の記憶',max:0,cost:l=>5*Math.pow(2,l),text:l=>'光速の99%より先の加速コストの上がり方 ×'+Math.round(stageMultAt(l)),what:'99%より先の加速、1段ごとの値段',val:l=>'×'+Math.round(stageMultAt(l)),hint:'周回が短くなる'},
  {id:'am',name:'自動化の記憶',max:2,cost:l=>[5,10][l],text:l=>['','自動購入（太陽帆〜真空エネルギー炉）を覚えた状態で始まる','加速・TIER・流星群の自動化も覚えた状態で始まる'][l],what:'はじめから覚えている自動化',val:l=>['なし','装置の購入','加速・TIER・流星群も'][l],hint:'手を動かさなくても進む'}
];
const AM_GRANT=[[],['a0','a1','a2','a3','a4','a5','a6','a7'],['aA','aT','aR']];
// ② 上位の星8つは、チャレンジを越えると灯る（Revolution Idle のチャレンジのように、縛り付きで出直して目標に届く）
const CHAL={
  // 3段。段1を越えると星が灯り、段2・3を越えるとその星が強くなる（STAR_P）。p は段ごとの縛りの強さ
  pR:{name:'止まらない',rule:['緊急停止できない','緊急停止できない','緊急停止できない'],goal:[{stage:15},{stage:19},{stage:20}],gtext:['9を5個並べる','9を9個並べる','9を10個並べる']},
  pL:{name:'帆だけ',rule:['太陽帆のほかの装置を買えない','太陽帆のほかの装置を買えない','太陽帆のほかの装置を買えない'],goal:[{stage:14},{stage:15},{stage:15}],gtext:['9を4個並べる','9を5個並べる','9を5個並べる']},
  eL:{name:'冷えていく炉',p:[60,30,15],rule:['装置の生産が、その装置を最後に買ってから60秒ごとに半分になる（買い足すと戻る）','同じく30秒ごとに半分','同じく15秒ごとに半分'],goal:[{home:true},{home:true},{home:true}],gtext:['故郷に着く','故郷に着く','故郷に着く']},
  eM:{name:'薄い光',p:[0.96,0.9,0.85],rule:['生産の桁が0.96倍になる（1e100なら1e96）','生産の桁が0.8倍になる','生産の桁が0.7倍になる'],goal:[{home:true},{home:true},{home:true}],gtext:['故郷に着く','故郷に着く','故郷に着く']},
  c7:{name:'触れない',rule:['窓をタップできず、流星群も呼べない（太陽帆を1枚持って出る。止めても1枚残る）','窓をタップできず、流星群も自動化も使えない','窓をタップできず、流星群も自動化も使えず、TIER も上げられない'],goal:[{home:true},{home:true},{home:true}],gtext:['故郷に着く','故郷に着く','故郷に着く']},
  cG:{name:'速い故郷',p:[100,300,1000],rule:['故郷の時間が100倍の速さで流れ、色を一つ失うたびに生産が3分の1になる（距離はそのまま）','故郷の時間が300倍の速さで流れ、色を失うたびに生産が3分の1','故郷の時間が1000倍の速さで流れ、色を失うたびに生産が3分の1'],goal:[{home:true},{home:true},{home:true}],gtext:['故郷に着く','故郷に着く','故郷に着く']},
  a8:{name:'急ぐ帰り道',p:[1.05,1.5,2],rule:['生産が、周回を始めてからの時間（10秒単位）の1.05乗で割られる','時間の1.5乗で割られる','時間の2乗で割られる'],goal:[{home:true},{home:true},{home:true}],gtext:['故郷に着く','故郷に着く','故郷に着く']},
  aM:{name:'一列の船',rule:['上位の装置を買うと、それより下の装置が0台に戻る','上位の装置を買うと、それより下の装置が0台に戻る','上位の装置を買うと、それより下の装置が0台に戻る'],goal:[{stage:26},{stage:23},{stage:23}],gtext:['9を16個並べる','9を13個並べる','9を13個並べる']}
};
/* ④ 新しい宇宙（法則）。宇宙の果てに着くと、宇宙を畳んで作り直せる */
// 2026-11-24：法則は「物理の式の項を書き換える」形に。式は宇宙を重ねるごとに開き（open：S.uni がこれ以上）、項（LAWS）を公理（S.U）で書き換える。
// 宇宙を畳んだときの小窓でだけ書き換え・戻すができる。fx(l)：[名前, 値, +1得／-1損]。新しい項（Λ・ρ・ΔS・T・ħ・Δx）は航海の間だけ効く
const ENV_=k=>typeof process!=='undefined'&&process.env[k]!=null?+process.env[k]:null;
const LC_MAX=ENV_('LC_MAX')||6,NT_MAX=ENV_('NT_MAX')||5,LAW_GAIN=ENV_('LAW_GAIN')||1;   // 2026-11-24：超えるのが20日目前後になるように（光の上限は6段まで、新しい項は5段まで、畳むと得る公理 ×1.2）
const LAW_EQS=[{id:'sr',name:'特殊相対論',open:1},{id:'ex',name:'宇宙の膨張',open:1},{id:'th',name:'熱力学',open:3},{id:'qu',name:'不確定性原理',open:5}];
const LAWS=[
  {id:'lc',eq:'sr',sym:'c',name:'光の上限',max:LC_MAX,col:[235,238,250],cost:l=>Math.ceil(LC_A*Math.pow(LC_B,l)),fx:l=>[['softcap','9×'+(12+l),1]]},
  {id:'td',eq:'sr',sym:l=>l?(0.5+0.05*l).toFixed(2):'½',name:'時の遅れ',max:8,col:[170,200,255],cost:l=>1+Math.floor(l/2),fx:l=>[['時間の遅れの効き','γ^'+(1+0.1*l).toFixed(1),1]]},
  {id:'L',eq:'ex',sym:'Λ',name:'宇宙項',max:NT_MAX,col:[255,214,170],cost:l=>2+l,fx:l=>[['畳むと得る公理','×'+(1+0.2*l).toFixed(1),1]]},
  {id:'rho',eq:'ex',sym:'ρ',name:'密度',max:NT_MAX,col:[160,225,200],cost:l=>2+l,fx:l=>[['進む距離','×'+Math.pow(2,l),1]]},
  {id:'S',eq:'th',sym:'ΔS',name:'エントロピー',max:NT_MAX,col:[255,190,170],cost:l=>2+l,fx:l=>[['航海で入る記憶','×'+Math.pow(1.5,l).toFixed(2),1]]},
  {id:'T',eq:'th',sym:'T',name:'温度',max:NT_MAX,col:[255,226,150],cost:l=>2+l,fx:l=>[['光子の生産','×'+Math.pow(3,l),1]]},
  {id:'hb',eq:'qu',sym:'ħ',name:'作用量子',max:3,col:[200,180,255],cost:l=>4+2*l,fx:l=>[['分かれ道の候補','+'+l,1],['未知の星系','+'+(4*l)+'%',1]]},
  {id:'dx',eq:'qu',sym:'Δx',name:'位置の幅',max:3,col:[180,230,255],cost:l=>4+2*l,fx:l=>[['宇宙の性格の候補','+'+l,1]]}];
// 法則を超える（2026-11-24）：式の項をすべて最後の段にすると、公理を払ってその式を超えられる。超えた式は宇宙を畳んでも残る。4つ超えると④の終わり
const BEYOND={sr:{name:'相対論',fx:'softcap がなくなる',cost:+(typeof process!=='undefined'&&process.env.BY_SR||60),wall:'光速の壁',from:'−',to:'+'},ex:{name:'宇宙の膨張',fx:'宇宙の果てが、半分の距離になる',cost:+(typeof process!=='undefined'&&process.env.BY_EX||22),wall:'宇宙の果て',from:'Λ',to:'∞'},th:{name:'熱力学',fx:'引き直しで得る航跡が ×2',cost:+(typeof process!=='undefined'&&process.env.BY_TH||30),wall:'時間の矢',from:'≥',to:'≤'},qu:{name:'不確定性原理',fx:'分かれ道と宇宙の性格の候補が、すべて出る',cost:+(typeof process!=='undefined'&&process.env.BY_QU||15),wall:'不確かさ',from:'≥',to:'='}};
function lawSym(L,l){return typeof L.sym==='function'?L.sym(l):L.sym;}
   // 宇宙の色合い（ut）は 2026-11-18 にやめ、宇宙の性格の色にした（使っていた法則は normalize で返す）
const UNI_TINT=[{name:'白',a:[235,238,250],b:[200,210,240]},{name:'青緑',a:[150,230,210],b:[255,214,150]},{name:'朱',a:[255,170,140],b:[255,230,180]},{name:'紫',a:[180,160,255],b:[150,200,255]},{name:'橙',a:[255,200,120],b:[255,140,120]},
  {name:'速い宇宙',a:[255,226,190],b:[255,190,140]},{name:'重い宇宙',a:[190,170,255],b:[140,120,220]},{name:'澄んだ宇宙',a:[175,225,255],b:[220,245,255]},{name:'静かな宇宙',a:[160,225,200],b:[200,240,220]},{name:'明るい宇宙',a:[255,214,170],b:[255,240,210]},{name:'遠い宇宙',a:[170,190,255],b:[210,180,255]}];
/* ④ 宇宙の性格（2026-11-18）：宇宙を畳むと、次の宇宙の「時の流れ」を候補3つから選ぶ。その宇宙を畳むまで続く。fx：time 時間の進み・law 得られる公理・gam γ の指数に足す・cost 加速の値段・ph 光子・prod エネルギーの生産・off 留守の間の時間の進み・live 遊んでいる間の時間の進み */
const UNI_KIND=[
  {id:'fast',name:'速い宇宙',line:'時が、急いで流れる。',tint:5,fx:{time:3,law:0.8},p:['時間の進み','×3'],m:['得られる公理','×0.8']},
  {id:'heavy',name:'重い宇宙',line:'光が、深く沈む。',tint:6,fx:{gam:0.3,cost:10},p:['時の遅れ γ','^1.3'],m:['加速の値段','×10']},
  {id:'clear',name:'澄んだ宇宙',line:'遠くの光まで、よく届く。',tint:7,fx:{ph:10,prod:0.5},p:['光子','×10'],m:['エネルギーの生産','×0.5']},
  {id:'calm',name:'静かな宇宙',line:'眠っている間に、遠くへ。',tint:8,fx:{off:3,live:0.85},p:['留守の間の時間の進み','×3'],m:['遊んでいる間の時間の進み','×0.85']},
  {id:'bright',name:'明るい宇宙',line:'記憶が、よく光る。',tint:9,fx:{mem:2,trail:0.7},p:['航海で入る記憶','×2'],m:['引き直しの航跡','×0.7']},   // 2026-11-19 に足した2つ（かけらの引き直しに意味を持たせるため）
  {id:'far',name:'遠い宇宙',line:'道が、どこまでも伸びる。',tint:10,fx:{dist:2,lawAdd:1,prod:0.7},p:['進む距離','×2'],p2:['畳むと得る公理','+1'],m:['エネルギーの生産','×0.7']}];
const UNI_OFFER=3;
const UNI_LINES=['','星の色が、少し違う。','同じ光、別の空。','時間の流れ方が、変わった。','何度目かの、はじまり。'];
/* 流星群の器（2026-11-06、蓄電池を作り替え）：窓を横切る流れ星を捕まえて器を満たし、流星群を呼ぶ */
// 上位の星の強さ。チャレンジの段（1〜3）を越えるほど強くなる（2026-11-11、Revolution Idle の形）。t は説明文
// 段2・3で足される縛り（2026-11-24）：段1の目標のまま強くなった船では一瞬で越えていたため
const CHAL_EXTRA=['','','記憶の強化（航路の記憶・記憶の重み・船内時間）は効かない','記憶の強化と実績の倍率は効かない'];
const STAR_P={
  pR:{p:[0.5,0.6,0.7],t:v=>'緊急停止のあと、停止したときの速度の'+Math.round(v*100)+'%の段階から始まる'},
  pL:{p:[0.1,0.15,0.2],t:v=>'速度の段階1つにつき、生産 +'+Math.round(v*100)+'%'},
  eL:{p:[2,3,4],t:v=>'買ったばかりの装置は、60秒間 生産×'+v},
  eM:{p:[1.02,1.03,1.04],t:v=>'生産の桁が'+v+'倍になる'},
  c7:{p:[72,96,120],t:v=>'放置の上限 '+v+'時間'},
  cG:{p:[30,60,90],t:v=>'色を一つ失うたびに、'+v+'秒間 生産×10'},
  a8:{p:[5,10,20],t:v=>'周回の最初の10分は生産×'+v},
  aM:{p:[3,4,5],t:v=>'上位の装置1台につき、下の装置の生産 +0.2%（最大×'+v+'）。スキルも前の順に自動で覚える'}
};
const VES=[{n:'小さな流星群',need:5,dur:5,count:40},{n:'流星群',need:15,dur:10,count:120},{n:'大流星群',need:40,dur:15,count:250},{n:'極大',need:100,dur:20,count:400}];   // 2026-12-09：続く時間を半分に（数はそのまま、短く密に降る）
const VOY_LINES={start:'故郷の光が、背中の向こうで小さくなっていく。',redraw:'航路を、もう一度引き直す。'};
const RESTART_LINES={1:'空の色を確かめてから、もう一度出た。',2:'前にも、同じ星を見た。',3:'着いた日の雨の匂いを、まだ覚えている。',4:'夕焼けをもう一度見るために、帆を張る。',5:'故郷の窓の明かりは、前より少し増えていた。',6:'若葉の色は、着くたびに少し違う。',7:'失うと分かっていて、それでも見に帰る。',8:'速さと引き換えに、何を渡してきたのか。',10:'何度でも、帰り道を選ぶ。'};

const BRANCHES=['推進','動力','通信','自動化'];
const BR_COL=[[255,150,72],[255,220,110],[100,155,255],[205,208,222]];

const LINES={bat:'故郷の時間が、流れ星になって降ってくる。',shEnd:'流星群が、通り過ぎた。',
  pro1:'遠い宙域に、ひとり取り残された。',pro2:'帰るには、光の速さに近づくしかない。',start:'帰り道は、まだ覚えている。',
  dev0:'帆が、遠い恒星の光を受けて膨らんだ。',
  s1:'船が、ゆっくりと動き出した。',s3:'止まっていた星が、わずかに流れ始めた。',s6:'光の速さの、百分の一。まだ、遠い。',
  s8:'速さが、少しずつ体に馴染んでくる。',s9:'窓の外の光が、ほんの少し色を変えた。',s10:'窓の外の星が、少しだけ前に寄った。',
  s11:'前の星は青く、後ろの星は赤い。ここから、時間の進みが変わり始める。',s12:'故郷の放送が、早口になった。',
  s13:'星が、前の一点に集まり始めた。',s14:'放送の声が、もう聞き取れない。',s15:'速さに、慣れてしまった。',
  s17:'外の時間が、溶けて流れていく。',s19:'数字が増えるたびに、何かが減っている。',
  dilx:'船の時間がゆっくりになると、外の光が早回しで届く。だから生産が増える。',
  prest1:'一度止まっても、進んだ距離は消えなかった。',
  dev2:'小さな太陽を、船の中で飼っている。',dev3:'何もないところから、何かを取り出している。',dev4:'星をひとつ、まるごと包んだ。',
  dev5:'規則正しい鼓動だけが、話し相手だ。',dev6:'光さえ逃げられない場所から、光を借りた。',dev7:'空っぽの中にも、満ちているものがある。',
  dev8:'時間をつなぎ止める錨を、船に下ろした。',auto:'手を動かさなくても、船は進む。',half:'半分を過ぎた。',
  y100:'向こうでは、百年が過ぎたらしい。',y1000:'千年。数字にすると、軽い。',
  why:'故郷で時間が過ぎるほど、記憶の色が薄れていく。',near:'故郷の光が、もうすぐそこにある。',
  s22:'もう少しだけ。',arrive:'故郷の光が、窓いっぱいに広がった。',hear:'聞こえる。',light:'やっと、追いついた。',all:'全部、ここにあった。',home:'故郷の星が、近づいてくる。',land:'着いた。'
};
const IDLE_LINES=['眠っている間にも、船は進んでいた。','目を覚ますと、時計の針だけが進んでいた。','夢の中で、誰かの声を聞いた気がする。','窓に、知らない星座が映っていた。','船の中は、今日も静かだ。','温かい飲み物の匂いを、思い出しかけた。','故郷では、季節がいくつ巡っただろう。','待っている間に、何かを忘れた気がする。','遠くで、星がひとつ消えた。','誰もいない部屋に、おかえりと言ってみた。','雨の音を、もう一度聞きたい。'];

// 故郷からの便り（2026-11-24、隠し要素）：窓の隅のかすかな光を押すと1通ずつ。12通目は「おかえり」の画面で
const LETTERS=['庭の柿が、今年もたくさん実った。','駅前の本屋が、閉まった。','あなたの部屋は、そのままにしてある。','妹に、子どもが生まれた。','川に、新しい橋が架かった。','冬が、少し短くなった。','あなたの名前を知らない子が、増えた。','古い写真を、きれいに直してもらった。','あの坂の桜は、まだ咲いている。','灯台の明かりが、自動になった。','空の色は、昔のまま。','帰る場所は、ここにある。'];
function uKinds(s){const k=new Set((s.uHist||[]).map(h=>h.kind).filter(Boolean));if(s.uKind)k.add(s.uKind);return k.size;}   // 通った宇宙の性格の種類
const ACHIEVEMENTS=[
  ['tap','初めての光','窓をタップする',s=>s.taps>=1],
  ['d0','帆を張る','太陽帆を買う',s=>s.dev[0]>=1],
  ['d2','小さな太陽','核融合炉を手に入れる',s=>s.dev[2]>=1],
  ['d3','何もないところから','反物質炉を手に入れる',s=>s.dev[3]>=1],
  ['d4','星を包む','恒星集光殻を買う',s=>s.dev[4]>=1],
  ['d5','鼓動','パルサー共振器を買う',s=>s.dev[5]>=1],
  ['d6','光を借りる','ブラックホール抽出炉を買う',s=>s.dev[6]>=1],
  ['d7','空っぽの力','真空エネルギー炉を買う',s=>s.dev[7]>=1],
  ['m50','五十','どれかの装置を50台にする',s=>Math.max(...s.dev)>=50],
  ['m100','百','どれかの装置を100台にする',s=>Math.max(...s.dev)>=100],
  ['up','TIER','装置のTIERを上げる',s=>s.tier.some(t=>t>=2)],
  ['syn','相乗','装置をTIER IIIにする',s=>s.tier.some(t=>t>=3)],
  ['ws','自動化','自動購入で装置を買う',s=>s.autoBought>=1],
  ['s1','光速の半分','光速の50%に達する',s=>s.maxStage>=10],
  ['s3','九九','光速の99%に達する',s=>s.maxStage>=12],
  ['s7','九が六つ','9を6個並べる',s=>s.maxStage>=16],
  ['s10','九が九つ','9を9個並べる',s=>s.maxStage>=19],
  ['s13','光の手前で','9を12個並べる',s=>s.maxStage>=22],
  ['e12','兆','エネルギー1兆を持つ',s=>s.maxE>=1e12],
  ['e20','垓','エネルギー1垓を持つ',s=>s.maxE>=1e20],
  ['r1','初めての停止','緊急停止する',s=>s.prestiges>=1],
  ['r5','五度目の停止','緊急停止を5回する',s=>s.prestiges>=5],
  ['w100','歪みを集める','歪みを合計100集める',s=>s.wTotal>=100],
  ['rs1','もう一度、最初から','再出発する',s=>s.restarts>=1],
  ['rs3','繰り返す','再出発を3回する',s=>s.restarts>=3],
  ['home','空の色','故郷に初めて着く',s=>s.cleared||s.restarts>=1],
  ['rs5','五度目の帰り道','再出発を5回する',s=>s.restarts>=5],
  ['rs10','何度でも','再出発を10回する',s=>s.restarts>=10],
  ['fast','帰り道を覚えた','出発から1日以内に故郷に着く',s=>s.cleared&&s.loopTime<86400],
  ['lit1','灯す','記憶で上位の星を灯す',s=>s.lit.length>=1],
  ['lit8','星座','上位の星を8つすべて灯す',s=>s.lit.length>=8],
  ['l100','記憶を集める','記憶を合計100集める',s=>s.lTotal>=100],
  ['rm3','見知った道','航路の記憶を3段にする',s=>(s.ag.rm||0)>=3],
  ['voy','旅立ち','さらに遠くへ出る',s=>s.voy],
  ['g1','知らない色','隣の銀河に着く',s=>s.found>=1],
  ['g2','銀河の群れ','銀河群に着く',s=>s.found>=2],
  ['g3','宇宙の網','大規模構造に着く',s=>s.found>=3],
  ['g4','はじまりの光','宇宙の果てに着く',s=>s.found>=4],
  ['rd1','引き直す','航路を引き直す',s=>s.tTotal>=1],
  ['t100','航跡を集める','航跡を合計100集める',s=>s.tTotal>=100],
  ['vs5','速い船','航跡の加速を5段にする',s=>(s.tg.va||0)>=5],
  ['u1','畳む','宇宙を畳む',s=>s.uni>=1],
  ['lt','光の向こう','すべての法則を超える',s=>s.lightDone||Object.keys(s.beyond||{}).length>=4],
  ['u3','三つめの空','宇宙 III に入る',s=>s.uni>=2],
  ['u5','五つめの空','宇宙 V に入る',s=>s.uni>=4],
  ['lw1','書き換える','法則を書き換える',s=>Object.keys(s.law).some(k=>s.law[k]>0)],
  ['lc5','もっと速く','光の上限を5段にする',s=>(s.law.lc||0)>=5],
  ['td4','遅れる時間','時の遅れを4段にする',s=>(s.law.td||0)>=4],
  ['ar1','覚えている航路','航路の引き直しが自動になる（宇宙を一度畳む）',s=>(s.uni||0)>=1],
  ['ut4','空を選ぶ','4種類の宇宙を通る',s=>uKinds(s)>=4],
  // 後半の実績（2026-11-24）
  ['ph1','光を受ける','光子の受け皿を買う',s=>((s.phBuy||[])[0]||0)>0],
  ['sl5','帆を広げる','光子の帆を5段にする',s=>(s.sail||0)>=5],
  ['sl12','満帆','光子の帆を12段にする',s=>(s.sail||0)>=12],
  ['pick','自分で選んだ道','分かれ道で道を選ぶ',s=>(s.st&&s.st.forks||0)>0],
  ['unk','未知の星系','未知の星系を通る',s=>!!(s.route&&s.route.path&&s.route.path.includes('unknown'))||(s.shard||0)>0||!!s.flags.rr],
  ['rd50','何度でも、また','航路を50回引き直す',s=>(s.st&&s.st.redraws||0)>=50],
  ['s20','九が二十','9を20個並べる',s=>s.maxStage>=30],
  ['s30','九が三十','9を30個並べる',s=>s.maxStage>=40],
  ['s50','九が五十','9を50個並べる',s=>s.maxStage>=60],
  ['ch2','もう一段','チャレンジの段2を越える',s=>Object.values(s.chalTier||{}).some(v=>v>=2)],
  ['ch3','極める','8つのチャレンジの段3をすべて越える',s=>Object.values(s.chalTier||{}).filter(v=>v>=3).length>=8],
  ['rr','かけらを使う','記憶のかけらで候補を引き直す',s=>!!s.flags.rr],
  ['by1','法則を超える','式を1つ超える',s=>Object.keys(s.beyond||{}).length>=1],
  ['k6','六つの空','6種類すべての宇宙を通る',s=>uKinds(s)>=6],
  // 隠し実績（2026-11-24）：取るまで名前も条件も「？？？」
  ['h_still','静けさ','リングを押したまま、しばらく待つ',s=>!!s.flags.hStill,1],
  ['h_one','九の向こう','速さを9回続けて押す',s=>!!s.flags.hOne,1],
  ['h_mail','便りの束','故郷からの便りを12通受け取る',s=>(s.letters||0)>=12,1],
  ['h_away','長い眠り','3日以上離れて戻る',s=>!!s.flags.hAway,1],
  ['h_99','九十九','9を99個並べる',s=>s.maxStage>=109,1],
  ['fork','道を選ぶ','分岐のスキルを覚える',s=>s.skills.some(id=>/[ABab]$/.test(id))],
  ['k5','節目の星','枝の最後のスキルを覚える',s=>s.skills.some(id=>['p5','e5','c5'].includes(id))],
  ['reg2','星雲帯','星雲帯に入る',s=>s.dist>=100],
  ['reg4','暗黒領域','暗黒領域に入る',s=>s.dist>=3000],
  ['bat','流れ星','流れ星を捕まえる',s=>s.deposited],
  ['rel','流星群','流星群を呼ぶ',s=>s.released],
  ['sh20','二十連','流星群で20個続けて捕まえる',s=>(s.st&&s.st.bestCombo||0)>=20],
  ['idle','おかえり','10分以上離れて戻る',s=>s.idleBack]
];
