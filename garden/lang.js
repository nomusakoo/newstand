/* 정원의 영어와 일본어. 한국어로 그려진 글자를 화면에 나타나기 전에 바꾼다. 한국어로 쓸 때는 불러오지 않는다
   한 줄에 한국어|영어|일본어. #은 숫자, *은 이름 같은 글자, @는 이/가/을/를 자리 */
(() => {
const LANG = window.GARDEN_LANG, N = LANG === 'ja' ? 2 : 1, TABLE = `
정원|Garden|庭
연못|Pond|池
내 방|Room|部屋
방|room|部屋
식물원|Greenhouse|温室
나만의 정원|My Little Garden|わたしだけの庭
나의 정원|My garden|わたしの庭
초대받은 정원|A garden you're invited to|招待された庭
정원 주인|Garden owner|庭のあるじ
올리브나무|Olive tree|オリーブの木
스킨답서스|Pothos|ポトス
몬스테라|Monstera|モンステラ
산세베리아|Snake plant|サンスベリア
고무나무|Rubber plant|ゴムの木
다육이|Succulent|多肉植物
이끼 테라리움|Moss terrarium|苔テラリウム
고사리 온실|Fern house|シダの温室
사막 테라리움|Desert terrarium|砂漠テラリウム
네온테트라 수조|Neon tetra tank|ネオンテトラの水槽
구피 수조|Guppy tank|グッピーの水槽
베타 어항|Betta bowl|ベタの水槽
이끼|Moss|苔
사막|Desert|砂漠
네온테트라|Neon tetra|ネオンテトラ
구피|Guppy|グッピー
숲속 이끼와 버섯|Forest moss and mushrooms|森の苔ときのこ
작은 유리집|A tiny glass house|小さなガラスの家
선인장과 모래|Cactus and sand|サボテンと砂
떼 지어 헤엄쳐요|Swims in a school|群れで泳ぎます
새끼를 낳아요|Has little ones|赤ちゃんが生まれます
한 마리의 주인공|A solo star|一匹だけの主役
사과나무|Apple tree|りんごの木
귤나무|Mandarin tree|みかんの木
감나무|Persimmon tree|柿の木
복숭아나무|Peach tree|桃の木
벚나무|Cherry blossom|桜
단풍나무|Maple|もみじ
은행나무|Ginkgo|いちょう
소나무|Pine|松
사과|Apples|りんご
귤|Mandarins|みかん
감|Persimmons|柿
복숭아|Peaches|桃
홍백잉어|Kohaku koi|紅白の鯉
삼색잉어|Sanke koi|三色の鯉
황금잉어|Golden koi|黄金の鯉
청잉어|Asagi koi|浅葱の鯉
단정잉어|Tancho koi|丹頂の鯉
백금잉어|Platinum koi|プラチナの鯉
먹빛잉어|Black koi|烏鯉
나비잉어|Butterfly koi|ヒレナガ鯉
얼룩 금붕어|Shubunkin|朱文金
검은 툭눈금붕어|Black moor|黒出目金
홍송사리|Red medaka|ヒメダカ
남생이|Reeves' turtle|クサガメ
노란배거북|Yellow-bellied slider|キバラガメ
흔들의자에 앉기|Sit in the rocker|ロッキングチェアに座る
커피 마시기|Have a coffee|コーヒーを飲む
차 마시기|Have some tea|お茶を飲む
잔 내려놓기|Put the cup down|カップを置く
고르기|Choose|選ぶ
반려동물 부르기|Call your pets|ペットを呼ぶ
같이 놀기|Play together|いっしょに遊ぶ
이제 곁에서 함께 다녀요|They'll stay by your side now|これからはそばについて歩きます
근처에서 놀다가 마음껏 돌아다닐 거예요|They'll play nearby, then roam freely|近くで遊んでから、自由に歩き回ります
*@ 달려오고 있어요|$1 is running over|$1が走ってきます
모두 달려오고 있어요|They're all running over|みんな走ってきます
오락기|Arcade|ゲーム機
오락기 하기|Play the arcade|ゲーム機で遊ぶ
첫 게임을 준비하고 있어요|The first game is on its way|最初のゲームを準備しています
게임이 들어오면 여기에서 골라 바로 할 수 있어요. 다녀간 사람들의 기록도 게임마다 함께 남아요.|Once games arrive, pick one here and play right away. Every visitor's score is kept for each game.|ゲームが入ったら、ここで選んですぐに遊べます。訪れた人の記録もゲームごとに残ります。
오락기를 켜지 못했어요. 잠시 뒤 다시 눌러 주세요|Couldn't turn on the arcade. Please try again shortly|ゲーム機を起動できませんでした。しばらくしてからもう一度押してください
게임 그만하기|Stop playing|ゲームをやめる
이번 기록|This round|今回の記録
다시 하기|Play again|もう一度
목록으로|Back to list|一覧へ
아직 기록이 없어요. 첫 기록을 남겨 보세요.|No scores yet. Set the first one.|まだ記録がありません。最初の記録を残してみましょう。
지금은 이 기기의 내 기록만 보여요.|Only your scores on this device are shown for now.|今はこの端末の自分の記録だけが表示されます。
게임을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.|Couldn't load the game. Please try again shortly.|ゲームを読み込めませんでした。しばらくしてからもう一度押してください。
내 가장 좋은 기록이에요|Your best score yet|自己ベストです
내 가장 좋은 기록이에요. 지금 #등|Your best score yet. Now ranked $1|自己ベストです。現在$1位
내 순위는 #등이에요|You're ranked $1|順位は$1位です
연못에는 #마리까지 키울 수 있어요|The pond can hold up to $1 animals|池では$1匹まで育てられます
금붕어|Goldfish|金魚
송사리|Medaka|メダカ
아침|Morning|朝
낮|Day|昼
저녁|Evening|夕方
밤|Night|夜
자동|Auto|自動
오늘|Today|今日
다음 물 주기 오늘|Next watering today|次の水やりは今日
다음 밥 주기 오늘|Next feeding today|次のごはんは今日
내 모습 바꾸기|Change my look|見た目を変える
#일 뒤|in $1 days|$1日後
#시 #분|$1:$2|$1時$2分
되돌리기|Undo|元に戻す
밥 주기|Feed|ごはんをあげる
걸어서 둘러보기|Walk around|歩いて見てまわる
둘러보기|Walk around|歩いてみる
걷기|Walk|歩く
물고기 데려오기|Add a fish|魚をむかえる
옮기지 않기|Keep it here|移動しない
* 따기|Pick $1|$1を収穫
물 주기|Water|水やり
다음 물 주기 *|Next watering $1|次の水やり $1
다음 밥 주기 *|Next feeding $1|次のごはん $1
#그루 물 주기|Water $1 trees|$1本に水やり
열매 따기|Pick fruit|実を収穫
나무 심기|Plant a tree|木を植える
* #개|$1 ×$2|$1 $2個
지금까지 *@ 땄어요|Picked so far: $1|これまでの収穫: $1
함께한 지 #일|$1 days together|いっしょに$1日
많이 배고파요|Very hungry|とてもおなかがすいています
배고파요|Hungry|おなかがすきました
배부르고 기분 좋아요|Full and happy|おなかいっぱいでごきげん
느긋하게 헤엄쳐요|Swimming gently|のんびり泳いでいます
#일 전에 밥을 줬어요|Fed $1 days ago|$1日前にごはんをあげました
오늘 밥을 줬어요|Fed today|今日ごはんをあげました
아직 첫 밥을 기다려요|Waiting for the first meal|はじめてのごはんを待っています
성장 #%|$1% grown|成長 $1%
많이 목말라요|Very thirsty|とてものどがかわいています
목말라요|Thirsty|のどがかわきました
슬슬 물 줄 때예요|Almost time to water|そろそろ水やりの時間です
*@ 다 익었어요|$1 are ripe|$1が熟しました
꽃이 피었어요|In bloom|花が咲きました
*@ 익어 가요|$1 are ripening|$1が熟してきています
늠름하게 다 자랐어요|Fully grown|りっぱに育ちました
잘 자라고 있어요|Growing well|すくすく育っています
#일 전에 물을 줬어요|Watered $1 days ago|$1日前に水をあげました
오늘 물을 줬어요|Watered today|今日水をあげました
아직 첫 물을 기다려요|Waiting for the first watering|はじめての水を待っています
#일마다|every $1 days|$1日ごと
아직 물고기가 없어요|No fish yet|まだ魚がいません
물고기를 기다려요|Waiting for fish|魚を待っています
#마리가 배고파요|$1 fish are hungry|$1匹がおなかをすかせています
*@ 배고파요|$1 is hungry|$1がおなかをすかせています
모두 배불러요|Everyone is full|みんなおなかいっぱい
물 위를 누르면 그 자리에 밥을 줘요|Tap the water to feed them there|水面を押すとそこにごはんをあげます
다른 곳도 둘러보세요|Have a look around elsewhere|ほかの場所も見てみてください
키우고 싶은 물고기를 데려오세요|Bring home a fish you like|育てたい魚をむかえましょう
물고기 #마리와 함께 지내요|Living with $1 fish|$1匹の魚と暮らしています
어디로 옮길까요?|Where should it go?|どこに移しますか？
아직 나무가 없어요|No trees yet|まだ木がありません
첫 나무를 심어 보세요|Plant your first tree|はじめての木を植えてみましょう
나무 #그루가 목말라요|$1 trees are thirsty|$1本の木がのどをかわかしています
*@ 목말라요|$1 is thirsty|$1がのどをかわかしています
열매가 다 익었어요|The fruit is ripe|実が熟しました
물고기가 배고파요|The fish are hungry|魚がおなかをすかせています
빈자리나 바꿀 나무를 누르세요|Tap an empty spot or a tree to swap with|空いた場所か入れかえる木を押してください
빈자리를 누르면 나무를 고를 수 있어요|Tap an empty spot to choose a tree|空いた場所を押すと木を選べます
나무 #그루, 물고기 #마리|$1 trees, $2 fish|木$1本、魚$2匹
물고기 돌보기|Care for fish|魚のお世話
나무 돌보기|Care for the tree|木のお世話
식물 돌보기|Care for the plant|植物のお世話
함께 걷기 대기 #번째|In line to walk together: no. $1|いっしょに歩く順番待ち $1番目
아직 비어 있는 식물원이에요|This greenhouse is still empty|まだからっぽの温室です
아직 비어 있는 방이에요|This room is still empty|まだからっぽの部屋です
새 식구를 기다려요|Waiting for a new friend|新しい仲間を待っています
화분에서 100%까지 키운 식물을|Plants grown to 100% in a pot|鉢で100%まで育てた植物を
마음에 드는 식물을|Choose a plant you like|気に入った植物を
이곳에 옮겨 심을 수 있어요|can be replanted here|ここに植えかえられます
골라 들여 보세요|and bring it home|選んでむかえましょう
비어 있는 식물원|Empty greenhouse|からっぽの温室
비어 있는 방|Empty room|からっぽの部屋
화분이 작아졌어요|Needs a bigger pot|鉢が小さくなりました
식물원에 온 지 #일|$1 days in the greenhouse|温室に来て$1日
물 #번|watered $1×|水やり$1回
밥 #번|fed $1×|ごはん$1回
한 번 더 누르기|Tap once more|もう一度押す
식물원에 옮겨 심기|To greenhouse|温室に植えかえる
슬슬 밥 줄 때예요|Almost time to feed|そろそろごはんの時間です
배불리 먹고 헤엄쳐요|Full and swimming|おなかいっぱいで泳いでいます
물속 숲이 가득 찼어요|The underwater forest is lush|水の中の森がいっぱいです
작은 세상이 가득 찼어요|A tiny world, fully grown|小さな世界がいっぱいになりました
촉촉하고 기분 좋아요|Fresh and happy|うるおってごきげんです
밥 줄 때|time to feed|ごはんの時間
물 줄 때|time to water|水やりの時間
열매 딸 때|ready to pick|収穫の時間
심기|Plant|植える
데려오기|Add|むかえる
들이기|Add|むかえる
새 식구 들이기|Add plants|新しい仲間
옮겨 심기|Replant|植えかえる
관찰 끝내기|Done looking|観察を終える
관찰하기|Look closer|観察する
끌어서 돌리고, 휠로 확대해 보세요|Drag to turn, scroll to zoom|ドラッグで回して、ホイールで拡大できます
밀어서 돌리고, 두 손가락으로 확대해 보세요|Swipe to turn, pinch to zoom|スワイプで回して、二本の指で拡大できます
서울 날씨|Seoul weather|ソウルの天気
맑음|Clear|晴れ
흐림|Cloudy|くもり
비|Rain|雨
눈|Snow|雪
바람|Wind|風
이슬비|Drizzle|霧雨
안개|Fog|霧
구름 조금|Partly cloudy|晴れ時々くもり
서울 * #°|Seoul, $1 $2°|ソウル $1 $2°
서울 * -#°|Seoul, $1 -$2°|ソウル $1 -$2°
비가 나무 #그루에 물을 줬어요|The rain watered $1 trees|雨が$1本の木に水をあげました
비가 나무에 물을 줬어요|The rain watered a tree|雨が木に水をあげました
눈이 내리고 있어요|Snow is falling|雪が降っています
비가 나무에 물을 주고 있어요|The rain is watering the trees|雨が木に水をあげています
비가 내리고 있어요|Rain is falling|雨が降っています
바람이 불어와요|A breeze is blowing|風が吹いています
눈이 소복해요|Blanketed in snow|雪が積もっています
오늘도 평화로워요|A peaceful day|今日もおだやかです
아직 배가 불러요. 남은 밥은 물을 흐리게 해요.|Still full. Leftover food clouds the water.|まだおなかいっぱいです。残ったごはんは水をにごらせます。
흙이 아직 촉촉해요. 너무 자주 주면 뿌리가 상해요.|The soil is still moist. Too much water harms the roots.|土はまだしめっています。水をあげすぎると根がいたみます。
밥통 가져오는 중|Fetching the food|ごはんを取ってきています
물뿌리개 가져오는 중|Fetching the watering can|じょうろを取ってきています
정원을 여는 중이에요|The garden is opening|庭を開いています
*@ 땄어요|Picked $1|$1を収穫しました
아직 물고기가 없어요. 먼저 데려와 주세요.|No fish yet. Add one first.|まだ魚がいません。先にむかえてください。
두 나무의 자리를 바꿨어요|The two trees swapped places|二本の木の場所を入れかえました
*@ 옮겨 심었어요|Moved $1|$1を植えかえました
원래대로|Reset view|元の向き
전체 보기|See all|全体を見る
식물원이 가득 찼어요|The greenhouse is full|温室がいっぱいです
*@ 식물원에 옮겨 심었어요|$1 moved to the greenhouse|$1を温室に植えかえました
유리를 살며시 두드렸어요|You gently tapped the glass|ガラスをそっとたたきました
잎을 쓰다듬었어요|You stroked the leaves|葉っぱをなでました
꽃잎이 날려요|Petals drift by|花びらが舞います
붉게 물들어요|Turns red in autumn|赤く色づきます
노랗게 물들어요|Turns golden in autumn|黄色く色づきます
늘 푸르러요|Evergreen|いつも緑です
물고기는 #마리까지 키울 수 있어요|You can keep up to $1 fish|魚は$1匹まで育てられます
나무는 #그루까지 심을 수 있어요|You can plant up to $1 trees|木は$1本まで植えられます
식물원에는 #그루까지 심을 수 있어요|The greenhouse holds up to $1 plants|温室には$1株まで植えられます
테라리움과 수족관은 #개까지 둘 수 있어요|You can keep up to $1 terrariums and tanks|テラリウムと水槽は$1個まで置けます
화분은 #개까지 둘 수 있어요|You can keep up to $1 pots|鉢は$1個まで置けます
하나를 보관함에 넣어 주세요|Put one into storage first|ひとつを保管箱に入れてください
하나를 보관함에 넣으면 자리가 나요|Put one into storage to make room|ひとつを保管箱に入れると場所が空きます
* 돌보기|Care for $1|$1のお世話
밥 주는 간격|Feed every|ごはんの間隔
물 주는 간격|Water every|水やりの間隔
#개 중 #번째|$2 of $1|$1個中$2番目
*@ 화분에 옮겨 내 방에 뒀어요|$1 is potted and in your room|$1を鉢に移して部屋に置きました
*@ 보관함에 넣었어요|$1 is in storage|$1を保管箱に入れました
화분 #/#|Pots $1/$2|鉢 $1/$2
유리 #/#|Glass $1/$2|ガラス $1/$2
고른 자리에 심을 나무를 누르세요|Tap a tree to plant in this spot|選んだ場所に植える木を押してください
화분에서 100%까지 키운 식물을 땅에 심어요. 빈 화분에는 새 모종이 들어와요|Plants grown to 100% go into the ground. A new seedling takes the empty pot|鉢で100%まで育てた植物を地面に植えます。空いた鉢には新しい苗が入ります
여러 개를 이어서 고를 수 있어요|You can pick several in a row|続けていくつも選べます
그만 비우기|Stop emptying|空にするのをやめる
비우기|Empty|空にする
누르면 정원에서 영영 떠나보내요|Tap to let it go for good|押すと庭から永遠に旅立ちます
넣어 둔 동안에는 목마르지 않아요. 누르면 자란 그대로 돌아와요|Nothing gets thirsty in storage. Tap to bring it back just as it was|入れている間はのどがかわきません。押すと育ったまま戻ります
떠나보내기|Let go|旅立たせる
식물원 식물|Greenhouse plant|温室の植物
#% 자람|$1% grown|$1% 成長
#% 자라는 중|Growing, $1%|成長中 $1%
테라리움과 수족관|Terrariums and aquariums|テラリウムと水槽
열매가 열려요|Bears fruit|実がなります
* 외 #마리가 연못에 왔어요|$1 and $2 more came to the pond|$1と、あと$2匹が池に来ました
* 외 #개가 정원에 왔어요|$1 and $2 more came to the garden|$1と、あと$2本が庭に来ました
* 외 #개가 내 방에 왔어요|$1 and $2 more came to your room|$1と、あと$2個が部屋に来ました
* 외 #개가 식물원에 자리 잡았어요|$1 and $2 more settled in the greenhouse|$1と、あと$2株が温室に根づきました
*@ 정원에 왔어요|$1 came to the garden|$1が庭に来ました
*@ 연못에 왔어요|$1 came to the pond|$1が池に来ました
*@ 내 방에 왔어요|$1 came to your room|$1が部屋に来ました
*@ 식물원에 자리 잡았어요|$1 settled in the greenhouse|$1が温室に根づきました
손님@ 놀러 왔어요|A guest came to visit|お客さんが遊びに来ました
*님@ 놀러 왔어요|$1 came to visit|$1さんが遊びに来ました
*@ 떠나보냈어요|You let $1 go|$1を旅立たせました
*@ 보관함에 돌아왔어요|$1 is back in storage|$1が保管箱に戻りました
*@ 돌아왔어요|$1 is back|$1が戻ってきました
정원 기록 지키기|Keep your garden safe|庭の記録を守る
정원은 이 기기의 브라우저에만 저장돼요. 방문 기록을 지우거나 오래 들르지 않으면 사라질 수 있으니 가끔 파일로 보관해 주세요. 불러오면 지금 정원이 그 기록으로 바뀝니다.|Your garden is saved only in this browser. It can disappear if you clear your history or stay away for long, so save a file now and then. Loading a file replaces your current garden.|庭はこの端末のブラウザにだけ保存されます。履歴を消したり長く来なかったりすると消えることがあるので、ときどきファイルに保存してください。読み込むと、今の庭がその記録に入れかわります。
기록 보관하기|Save to a file|ファイルに保存
기록 파일 불러오기|Load a file|ファイルを読み込む
정원 기록을 파일로 저장했어요|Your garden was saved to a file|庭の記録をファイルに保存しました
정원 기록이 들어 있지 않은 파일이에요|This file has no garden in it|庭の記録が入っていないファイルです
#개의 기록을 불러왔어요|Loaded $1 plants and fish|$1件の記録を読み込みました
이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.|Could not save on this device. Please check your storage.|この端末に保存できませんでした。空き容量をご確認ください。
아이폰 정원 기록|iPhone garden record|iPhoneの庭の記録
Scriptable에서 ExportState를 실행해 저장한 my-garden-state.json을 고르세요. 지금 정원을 그 기록으로 바꿉니다.|Choose the my-garden-state.json file saved by ExportState in Scriptable. It replaces your current garden.|ScriptableのExportStateで保存した my-garden-state.json を選んでください。今の庭がその記録に入れかわります。
끄기|Off|オフ
켜기|Turn on|オンにする
자연 그대로|Natural|自然のまま
빗소리|Rain|雨の音
거센 비|Heavy rain|強い雨
숲과 새|Forest birds|森と鳥
시냇물|Stream|小川
풀벌레|Crickets|虫の声
파도|Waves|波
모닥불|Campfire|たき火
소리를 받지 못했어요. 인터넷 연결을 확인해 주세요|Could not load the sound. Please check your connection|音を読み込めませんでした。インターネット接続をご確認ください
음악을 받지 못했어요. 인터넷 연결을 확인해 주세요|Could not load the music. Please check your connection|音楽を読み込めませんでした。インターネット接続をご確認ください
짐노페디 1번|Gymnopédie No. 1|ジムノペディ 第1番
사티 짐노페디 1번|Satie, Gymnopédie No. 1|サティ ジムノペディ 第1番
달빛|Clair de lune|月の光
드뷔시 달빛|Debussy, Clair de lune|ドビュッシー 月の光
전주곡 C장조|Prelude in C|前奏曲 ハ長調
반려동물|Pets|ペット
시바견|Shiba|柴犬
진돗개|Jindo|珍島犬
웰시코기|Corgi|コーギー
골든 리트리버|Golden|ゴールデン
비글|Beagle|ビーグル
닥스훈트|Dachshund|ダックス
푸들|Poodle|プードル
말티즈|Maltese|マルチーズ
치즈냥이|Ginger cat|茶トラ
고등어냥이|Tabby cat|サバトラ
삼색냥이|Calico cat|三毛猫
턱시도냥이|Tuxedo cat|ハチワレ
하얀 고양이|White cat|白猫
샴|Siamese|シャム
러시안블루|Russian Blue|ロシアンブルー
페르시안|Persian|ペルシャ
아기|Baby|赤ちゃん
청소년|Young|若い子
어른|Adult|おとな
노년|Senior|シニア
강아지|Dogs|犬
고양이|Cats|猫
종류|Type|種類
나이|Age|年齢
데려올 나이|Age to bring home|迎える年齢
지내는 방식|How they spend time|過ごし方
함께 산책하기|Walk with me|いっしょに散歩
따로 놀기|Play freely|自由に遊ぶ
간식 주기|Give a treat|おやつをあげる
오늘 간식을 먹었어요|Had a treat today|今日のおやつは済み
잠시 맡기기|Board for a while|しばらく預ける
맡겨 둔 친구|Boarded friends|預けている子
다시 데려오기|Bring back|迎えに行く
새 친구 데려오기|Bring home a new friend|新しい友だちを迎える
함께 살 친구를 골라 주세요|Choose a friend to live with|いっしょに暮らす子を選んでください
반려동물은 #마리까지 함께 살 수 있어요|You can live with up to $1 pets|ペットは$1匹までいっしょに暮らせます
한 친구를 잠시 맡기면 자리가 나요|Board one friend to make room|ひとり預けると場所が空きます
걸어서 둘러볼 때 정원, 내 방, 식물원 어디든 곁을 따라와요|On walks they follow you through the garden, room and greenhouse|歩いて回るとき、庭も部屋も温室もそばについてきます
정원에서 걷고 뛰고 낮잠도 자요. 비가 오면 내 방으로 들어가요|They walk, run and nap in the garden, and go to your room when it rains|庭で歩いたり走ったり昼寝もします。雨が降ると部屋に入ります
비를 피해 내 방에 있어요|Staying in the room out of the rain|雨を避けて部屋にいます
새근새근 자고 있어요|Sleeping softly|すやすや眠っています
곁에 함께 있어요|By your side|そばにいます
간식을 기다리고 있어요|Waiting for a treat|おやつを待っています
킁킁 냄새를 맡고 있어요|Sniffing around|くんくんにおいをかいでいます
편하게 누워 쉬고 있어요|Lying down for a rest|ゆったり寝そべっています
친구 곁에서 쉬고 있어요|Resting beside a friend|友だちのそばで休んでいます
친구와 인사하고 있어요|Saying hello to a friend|友だちにあいさつしています
친구와 장난치고 있어요|Playing with a friend|友だちとじゃれています
얌전히 앉아 있어요|Sitting nicely|おとなしく座っています
정원에서 놀고 있어요|Playing in the garden|庭で遊んでいます
쓰다듬기|Pet|なでる
*@ 기분 좋아해요|$1 is happy|$1@喜んでいます
*@ 잠시 맡겼어요|$1 is being boarded|$1@しばらく預けました
간식 #번|$1 treats|おやつ$1回
구피 #마리|$1 guppies|グッピー$1匹
구피 #마리 (새끼 #)|$1 guppies ($2 fry)|グッピー$1匹(稚魚$2)
새끼가 태어났어요|New fry were born|稚魚が生まれました
수조 크기|Tank size|水槽の大きさ
#cm|$1 cm|$1cm
#마리|$1 fish|$1匹
밥을 기다리는 동안에는 새끼를 낳지 않아요|They won't breed while they wait for food|ごはんを待っている間は稚魚が生まれません
지금 #마리로 수조가 가득 찼어요. 더 큰 수조로 바꾸면 다시 늘어나요|The tank is full with $1 fish. Move to a bigger tank and they will grow again|今$1匹で水槽がいっぱいです。大きな水槽に替えるとまた増えます
지금 #마리. 밥을 거르지 않으면 #일쯤 뒤에 새끼가 태어나요|$1 fish now. If you keep feeding them, fry will be born in about $2 days|今$1匹。ごはんを欠かさなければ、約$2日後に稚魚が生まれます
지금 #마리|$1 fish now|今$1匹
트로이메라이|Träumerei|トロイメライ
슈만 트로이메라이|Schumann, Träumerei|シューマン トロイメライ
위안 3번|Consolation No. 3|コンソレーション第3番
리스트 위안 3번|Liszt, Consolation No. 3|リスト コンソレーション第3番
짐노페디 2번|Gymnopédie No. 2|ジムノペディ第2番
사티 짐노페디 2번|Satie, Gymnopédie No. 2|サティ ジムノペディ第2番
빗방울 전주곡|Raindrop Prelude|雨だれの前奏曲
쇼팽 빗방울 전주곡|Chopin, Raindrop Prelude|ショパン 雨だれの前奏曲
아라베스크 1번|Arabesque No. 1|アラベスク第1番
드뷔시 아라베스크 1번|Debussy, Arabesque No. 1|ドビュッシー アラベスク第1番
왈츠 15번|Waltz No. 15|ワルツ第15番
브람스 왈츠 15번|Brahms, Waltz No. 15|ブラームス ワルツ第15番
간주곡 작품 118-2|Intermezzo Op. 118 No. 2|間奏曲 作品118-2
브람스 간주곡 작품 118-2|Brahms, Intermezzo Op. 118 No. 2|ブラームス 間奏曲 作品118-2
엘리제를 위하여|Für Elise|エリーゼのために
베토벤 엘리제를 위하여|Beethoven, Für Elise|ベートーヴェン エリーゼのために
소나타 11번 주제|Sonata No. 11, Theme|ソナタ第11番 主題
모차르트 소나타 11번 주제|Mozart, Sonata No. 11, Theme|モーツァルト ソナタ第11番 主題
왈츠 작품 69-2|Waltz Op. 69 No. 2|ワルツ 作品69-2
쇼팽 왈츠 작품 69-2|Chopin, Waltz Op. 69 No. 2|ショパン ワルツ 作品69-2
바흐 전주곡 C장조|Bach, Prelude in C|バッハ 前奏曲 ハ長調
일시정지|Pause|一時停止
재생|Play|再生
이전 곡|Previous song|前の曲
음악 화면 열기|Open the music player|音楽画面を開く
음악 고르기|Choose music|音楽を選ぶ
음악 크기|Music volume|音楽の音量
음악 끄기|Turn music off|音楽を消す
재생 위치|Playback position|再生位置
내 노래|My songs|マイソング
사티|Satie|サティ
드뷔시|Debussy|ドビュッシー
바흐|Bach|バッハ
슈만|Schumann|シューマン
리스트|Liszt|リスト
쇼팽|Chopin|ショパン
브람스|Brahms|ブラームス
베토벤|Beethoven|ベートーヴェン
모차르트|Mozart|モーツァルト
노래 모음|Song collections|曲のリスト
내 노래 #|My songs $1|マイソング $1
주인의 노래 #|Host's songs $1|主人の曲 $1
주인의 노래|Host's songs|主人の曲
피아노 #|Piano $1|ピアノ $1
제목으로 찾기|Search by title|タイトルで探す
최근순|Newest|新しい順
이름순|By name|名前順
섞어 듣기|Shuffle|シャッフル
정리하기|Organize|整理する
정리 끝내기|Done|整理を終える
제목|Title|タイトル
손님에게 들려주기|Let guests listen|ゲストに聴かせる
그만 들려주기|Stop sharing|共有をやめる
손님도 들을 수 있어요|Guests can listen too|ゲストも聴けます
#곡 지우기|Delete ($1)|$1曲を削除
한 번 더 누르면 지워요|Tap again to delete|もう一度押すと削除します
손님은 듣기만 할 수 있고 내려받기 단추가 없어요. 다만 소리를 녹음하거나 기술로 빼내는 것까지는 막지 못해요.|Guests can only listen, and there is no download button. Recording or technical extraction cannot be fully prevented.|ゲストは聴くだけで、ダウンロードボタンはありません。ただし、録音や技術的な抜き取りまでは防げません。
올린 노래는 이 기기에만 저장돼요. 정리하기에서 고른 노래만 손님도 들을 수 있어요.|Songs you add stay on this device. Guests can hear only the ones you choose in Organize.|追加した曲はこの端末にだけ保存されます。「整理する」で選んだ曲だけゲストも聴けます。
찾는 노래가 없어요.|No songs found.|曲が見つかりません。
노래를 불러오고 있어요|Loading the song|曲を読み込んでいます
노래를 받지 못했어요. 인터넷 연결을 확인해 주세요|Could not load the song. Check your connection|曲を受信できませんでした。接続を確認してください
제목을 바꿨어요|Title changed|タイトルを変更しました
제목을 바꾸지 못했어요|Could not change the title|タイトルを変更できませんでした
먼저 초대하기 화면에서 정원 서버를 연결해 주세요.|First connect your garden server on the Invite screen.|先に招待画面で庭サーバーを接続してください。
정원 서버를 확인하고 있어요|Checking the garden server|庭サーバーを確認しています
정원 서버를 새 버전으로 바꾸면 손님에게 들려줄 수 있어요.|Update the garden server to let guests listen.|庭サーバーを新しい版にするとゲストに聴かせられます。
정원 서버에 닿지 않아요. 잠시 뒤 다시 눌러 주세요.|Cannot reach the garden server. Try again shortly.|庭サーバーにつながりません。少しあとでもう一度押してください。
24MB가 넘는 노래는 MP3로 줄여서 올려 주세요.|Songs over 24MB need to be converted to MP3 first.|24MBを超える曲はMP3にしてから追加してください。
#곡 중 #번째 노래를 보내고 있어요 #%|Sending songs (total $1, now $2) $3%|$1曲中$2曲目を送っています $3%
정원 서버에 노래를 더 둘 자리가 없어요.|The garden server has no room for more songs.|庭サーバーにこれ以上曲を置けません。
보내다가 끊겼어요. 잠시 뒤 다시 눌러 주세요.|The upload was interrupted. Try again shortly.|送信が途切れました。少しあとでもう一度押してください。
이제 손님도 #곡을 들을 수 있어요|Guests can now hear $1 songs|ゲストも$1曲を聴けるようになりました
이제 손님에게는 들리지 않아요|Guests can no longer hear them|ゲストには聴こえなくなりました
노래는 100곡까지 담을 수 있어요|You can keep up to 100 songs|曲は100曲まで保存できます
노래와 피아노 열세 곡을 골라 들을 수 있어요.|Choose from songs and thirteen piano pieces.|曲とピアノ13曲から選んで聴けます。
노래 올리기|Add songs|曲を追加
피아노|Piano|ピアノ
내가 만든 노래 파일(MP3, M4A, WAV)을 올리면 여기에 모여요.|Song files you add (MP3, M4A, WAV) appear here.|自分の曲ファイル(MP3、M4A、WAV)を追加すると、ここに並びます。
노래를 담는 중이에요|Adding songs|曲を追加しています
#곡을 담았어요|Added $1 songs|$1曲を追加しました
100MB가 넘는 파일은 담을 수 없어요|Files over 100 MB cannot be added|100MBを超えるファイルは追加できません
재생할 수 없는 파일이 있어요. MP3나 M4A 파일로 올려 주세요|Some files cannot be played. Please use MP3 or M4A|再生できないファイルがあります。MP3かM4Aにしてください
기기에 남은 공간이 모자라요|Not enough space left on this device|端末の空き容量が足りません
이 브라우저에서는 노래를 저장할 수 없어요|This browser cannot store songs|このブラウザでは曲を保存できません
이 노래를 재생하지 못했어요|Could not play this song|この曲を再生できませんでした
노래를 지우지 못했어요|Could not delete the song|曲を削除できませんでした
음악 듣기|Play music|音楽を聴く
다음 곡|Next song|次の曲
지금 날씨를 받지 못해 맑은 날로 보여요|Could not get the weather, so it shows a clear day|今の天気を受け取れないので、晴れの日で表示しています
오늘 서울은 #시 #분에 해가 뜨고 오후 #시 #분에 져요. 자동은 이 시각에 맞춰 아침, 낮, 저녁, 밤으로 바뀝니다.|In Seoul today, the sun rises at $1:$2 and sets at $3:$4 pm. Auto follows these times through morning, day, evening and night.|今日のソウルは$1時$2分に日が昇り、午後$3時$4分に沈みます。自動はこの時刻に合わせて朝、昼、夕方、夜と変わります。
편하게 앉아 보세요|Sit comfortably|楽に座ってみましょう
곧 시작해요|Starting soon|まもなく始まります
수고했어요. 천천히 돌아오세요.|Well done. Take your time coming back.|おつかれさまでした。ゆっくり戻ってきてください。
들이마셔요|Breathe in|吸って
내쉬어요|Breathe out|吐いて
#분 #초 남음|$1 min $2 sec left|残り$1分$2秒
#분 남음|$1 min left|残り$1分
#초 남음|$1 sec left|残り$1秒
#분|$1 min|$1分
밀짚모자|Straw hat|麦わら帽子
털모자|Knit hat|ニット帽
베레모|Beret|ベレー帽
화관|Flower crown|花かんむり
모자 없이|No hat|帽子なし
이 기기에서는 걸어 다닐 수 없어요|You can't walk around on this device|この端末では歩きまわれません
걸을 준비를 하고 있어요|Getting ready to walk|歩く準備をしています
걷기를 열지 못했어요. 잠시 뒤 다시 눌러 주세요.|Could not start walking. Please try again in a moment.|歩く画面を開けませんでした。少ししてからもう一度押してください。
W A S D로 걷고, 끌어서 둘러보세요. 바닥이나 문을 누르면 그리로 가요|Walk with W A S D and drag to look around. Click the ground or a door to go there|W A S Dで歩き、ドラッグで見まわせます。地面やドアを押すとそこへ行きます
왼쪽 아래를 밀어 걷고, 화면을 밀어 둘러보세요. 바닥이나 문을 누르면 그리로 가요|Slide the lower left to walk and swipe to look around. Tap the ground or a door to go there|左下をすべらせて歩き、画面をスワイプして見まわせます。地面やドアを押すとそこへ行きます
반가워요. 천천히 둘러보세요|Welcome. Take your time|ようこそ。ゆっくり見ていってください
정원으로 나가는 중|Stepping out to the garden|庭に出ています
방으로 들어가는 중|Going into the room|部屋に入っています
식물원으로 들어가는 중|Going into the greenhouse|温室に入っています
초대받은 정원으로 가는 중|On the way to the garden|招待された庭へ向かっています
동그란 얼굴|Round|まるい顔
갸름한 얼굴|Slim|ほっそりした顔
통통한 얼굴|Chubby|ふっくらした顔
작은 얼굴|Small|小さな顔
또렷한 눈|Bright|ぱっちりした目
웃는 눈|Smiling|笑った目
졸린 눈|Sleepy|ねむそうな目
큰 눈|Big|大きな目
짧은 머리|Short|ショート
단발|Bob|ボブ
긴 머리|Long|ロング
양갈래|Pigtails|ツインテール
묶은 머리|Ponytail|ポニーテール
멜빵바지|Overalls|オーバーオール
스웨터|Sweater|セーター
원피스|Dress|ワンピース
후드티|Hoodie|パーカー
안경 없이|No glasses|めがねなし
동그란 안경|Round glasses|まるめがね
옷 색 #|Outfit color $1|服の色 $1
피부색 #|Skin tone $1|肌の色 $1
머리 색 #|Hair color $1|髪の色 $1
링크를 만들고 있어요|Making the link|リンクを作っています
정원 서버를 새 버전으로 바꾸면 링크가 짧아지고 대화와 놀이도 할 수 있어요.|Update the garden server for shorter links, chat and games.|庭のサーバーを新しくすると、リンクが短くなり、会話や遊びもできます。
정원 서버에 닿지 않아 긴 링크로 보내요.|Could not reach the garden server, so a long link is used.|庭のサーバーにつながらないため、長いリンクで送ります。
나무 #그루, 물고기 #마리, 내 방 화분 #개, 식물원 식물 #그루가 담겨요.|It holds $1 trees, $2 fish, $3 pots in your room and $4 greenhouse plants.|木$1本、魚$2匹、部屋の鉢$3個、温室の植物$4株が入ります。
*에 놀러 오세요|Come and visit $1|$1に遊びに来てください
제 정원에 놀러 오세요|Come and visit my garden|わたしの庭に遊びに来てください
초대 링크를 복사했어요. 메신저에 붙여 넣으세요|Invite link copied. Paste it into a message|招待リンクをコピーしました。メッセージに貼り付けてください
자동으로 복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요.|Could not copy it. Press and hold the address below to copy.|自動でコピーできませんでした。下のアドレスを長押ししてコピーしてください。
꺼져 있어요. 링크를 받은 사람은 정원을 혼자 둘러봅니다.|It is off. People with the link look around on their own.|オフです。リンクを受け取った人は一人で庭を見てまわります。
켜져 있어요. 링크를 받은 사람과 같은 시간에 정원을 열면 서로 보입니다.|It is on. You see each other when you open the garden at the same time.|オンです。リンクを受け取った人と同じ時間に庭を開くと、おたがいが見えます。
지난 링크 막기|Block old links|前のリンクを止める
조용히 둘러보세요. 아무에게도 보이지 않아요|Look around quietly. Nobody can see you|静かに見ていってください。だれにも見えません
주소는 이름.workers.dev로 끝나야 해요.|The address must end with name.workers.dev.|アドレスは 名前.workers.dev で終わる必要があります。
연결해 보고 있어요|Connecting|接続しています
함께 걷기를 켰어요. 이제 링크를 보내세요|Walking together is on. Now send the link|いっしょに歩く機能をオンにしました。リンクを送ってください
정원 서버가 대답하지 않아요. 주소를 다시 확인하고, 방금 만들었다면 1분 뒤에 다시 눌러 주세요.|The garden server is not answering. Check the address, or try again in a minute if you just made it.|庭のサーバーが応答しません。アドレスを確かめ、作ったばかりなら1分後にもう一度押してください。
한 번 더 누르면 막아요|Tap again to block|もう一度押すと止めます
방명록을 옮기지 못해 그대로 두었어요. 잠시 뒤 다시 해 주세요|The guestbook could not be moved, so nothing changed. Please try again later|ゲストブックを移せなかったので、そのままにしました。少ししてからもう一度お試しください
전에 보낸 링크를 막았어요. 새 링크를 보내 주세요|Old links are blocked. Please send the new one|前のリンクを止めました。新しいリンクを送ってください
함께 걷기는 막았지만, 서버에 닿지 않아 예전 모습은 아직 보여요|Walking together is blocked, but the server could not be reached, so the old view still shows|いっしょに歩くのは止めましたが、サーバーにつながらず前の姿はまだ見えます
지금까지 #명이 다녀갔어요|$1 people have visited so far|これまでに$1人が訪れました
방금|just now|たった今
#분 전|$1 minutes ago|$1分前
#시간 전|$1 hours ago|$1時間前
비밀글|Private|非公開
손님|Guest|お客さん
주인|Owner|あるじ
나|Me|わたし
주인만 볼 수 있는 글이에요|Only the owner can read this|あるじだけが読めるメッセージです
지우기|Delete|消す
한 번 더|Tap again|もう一度
지우지 못했어요. 잠시 뒤 다시 눌러 주세요|Could not delete it. Please try again in a moment|消せませんでした。少ししてからもう一度押してください
아직 글이 없어요. 첫 글을 남겨 주세요.|No messages yet. Be the first to write.|まだメッセージがありません。最初のひとことをどうぞ。
아직 글이 없어요. 초대 링크를 보내 보세요.|No messages yet. Try sending an invite link.|まだメッセージがありません。招待リンクを送ってみましょう。
어제|Yesterday|昨日
조용히 온 사람|Quiet visitors|静かに来た人
지금 손님|Here now|今のお客さん
#월 #일|$1/$2|$1月$2日
* #명, 처음 온 사람 #명, 조용히 온 사람 #명|$1: $2 visitors, $3 new, $4 quiet|$1 $2人、はじめて$3人、静かに$4人
최근 30일 동안 #번 방문했고, 처음 온 사람은 #명, 두 번 넘게 온 사람은 #명이에요|In the last 30 days: $1 visits, $2 new visitors, $3 came back|この30日間の訪問は$1回、はじめての人は$2人、くり返し来た人は$3人です
가장 많았던 날은 *, #명이에요|Busiest day: $1, $2 visitors|いちばん多かった日は$1、$2人です
지금 #명이 차례를 기다려요|$1 people are waiting now|今$1人が順番を待っています
불러오고 있어요|Loading|読み込んでいます
방명록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.|Could not load the guestbook. Please open it again in a moment.|ゲストブックを読み込めませんでした。少ししてからもう一度開いてください。
남길 말을 적어 주세요.|Please write a message.|メッセージを書いてください。
거친 말이 들어 있어 남기지 못했어요. 고운 말로 바꿔 주세요.|This message has rude words and was not posted. Please use kinder ones.|乱暴な言葉が入っているため残せませんでした。やさしい言葉に変えてください。
전화번호, 이메일, 주민등록번호 같은 개인정보는 비밀글에도 남길 수 없어요.|Phone numbers, emails and other personal details can't be posted, even in private messages.|電話番号やメールアドレスなどの個人情報は、非公開でも残せません。
인터넷 주소는 남길 수 없어요.|Web addresses can't be posted.|ウェブアドレスは残せません。
잠시 쉬었다가 10분쯤 뒤에 다시 남겨 주세요.|Please take a short break and write again in about 10 minutes.|少し休んで、10分ほどしてからまた書いてください。
방금 남긴 글과 같아요.|This is the same as your last message.|さきほどのメッセージと同じです。
남기지 못했어요.|Could not post it.|残せませんでした。
주인에게만 보이게 남겼어요. 고마워요|Posted for the owner's eyes only. Thank you|あるじだけに見えるように残しました。ありがとうございます
방명록에 남겼어요. 고마워요|Posted in the guestbook. Thank you|ゲストブックに残しました。ありがとうございます
남기지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.|Could not post it. Check your connection and try again.|残せませんでした。接続を確かめてもう一度押してください。
방명록에 새 글이 올라왔어요|New message in the guestbook|ゲストブックに新しいメッセージが届きました
내 정원 가꾸기|Grow my garden|わたしの庭を育てる
초대받은 정원 가기|Back to the garden I visited|招待された庭へ
방금 찍은 사진|The photo you just took|今撮った写真
저장하기를 누르고 공유 창에서 '비디오 저장'을 고르면 사진 앱에 들어가요|Tap Save, then choose Save Video to keep it in Photos|保存を押して、共有画面で「ビデオを保存」を選ぶと写真アプリに入ります
저장하기를 누르고 공유 창에서 '이미지 저장'을 고르면 사진 앱에 들어가요|Tap Save, then choose Save Image to keep it in Photos|保存を押して、共有画面で「画像を保存」を選ぶと写真アプリに入ります
저장하기를 누르면 다운로드 폴더에 들어가요|Tap Save to put it in your Downloads folder|保存を押すとダウンロードフォルダに入ります
지금은 찍을 수 없어요|Can't take a photo right now|今は撮れません
사진을 만들지 못했어요. 다시 찍어 주세요|The photo didn't work. Please try again|写真を作れませんでした。もう一度撮ってください
동영상을 만들지 못했어요. 다시 찍어 주세요|The video didn't work. Please try again|動画を作れませんでした。もう一度撮ってください
이 기기에서는 동영상을 찍을 수 없어요|This device can't record video|この端末では動画を撮れません
동영상 그만 찍기|Stop recording|動画を止める
사진과 동영상 찍기|Take a photo or video|写真と動画を撮る
그만 찍기 #:#|Stop $1:$2|止める $1:$2
정원을 불러온 뒤에 찍을 수 있어요|You can take photos once the garden has loaded|庭を読み込んだあとに撮れます
저장했어요|Saved|保存しました
초대장을 찾지 못했어요. 새 링크를 부탁해 보세요|The invitation was not found. Please ask for a new link|招待状が見つかりません。新しいリンクをお願いしてみてください
초대장을 읽지 못했어요. 링크를 끝까지 복사했는지 확인해 주세요|The invitation could not be read. Please check that the whole link was copied|招待状を読めませんでした。リンクが最後までコピーされているかご確認ください
*에 오신 걸 환영해요|Welcome to $1|$1へようこそ
여기는 나만의 정원이에요. 나무를 심고 물고기를 데려와 보세요. 이 브라우저에 저장돼요|This is your own garden. Plant trees and add fish. It is saved in this browser|ここはあなただけの庭です。木を植えて、魚をむかえてみましょう。このブラウザに保存されます
나무, 연못, 집, 온실을 눌러 보세요|Try tapping the trees, pond, house and greenhouse|木、池、家、温室を押してみてください
좌우로 끌면 다른 화분으로 넘어가요|Drag sideways to see the next pot|左右にドラッグすると次の鉢に移ります
좌우로 밀면 다른 화분으로 넘어가요|Swipe sideways to see the next pot|左右にスワイプすると次の鉢に移ります
이 기기에서는 3D를 쓸 수 없어 그림으로 보여 드려요|This device can't show 3D, so here are pictures instead|この端末では3Dが使えないため、絵で表示します
피아노에 앉기|Sit at the piano|ピアノに座る
마시멜로 굽기|Roast a marshmallow|マシュマロを焼く
꺼내 먹기|Take it out and eat|取り出して食べる
마시멜로|Marshmallow|マシュマロ
아직 하얘요|Still white|まだ白いです
노릇노릇해지고 있어요|Turning golden|こんがりしてきました
지금이 딱 좋아요|Just right now|今がちょうどいいです
조금 진하게 구워졌어요|A little dark|少し濃く焼けました
불이 붙었어요|It caught fire|火がつきました
아직 말랑하고 달콤해요. 조금 더 구워도 좋아요|Still soft and sweet. You could roast it a bit longer|まだふわふわで甘いです。もう少し焼いてもいいですね
살짝 노릇해요. 부드럽고 달콤해요|Lightly golden, soft and sweet|ほんのりきつね色。やわらかくて甘いです
겉은 바삭, 속은 사르르. 딱 좋게 구웠어요|Crisp outside, melting inside. Perfectly roasted|外はカリッ、中はとろり。ちょうどよく焼けました
진한 캐러멜 맛이 나요|It tastes of deep caramel|濃いキャラメルの味がします
새까맣게 탔어요. 다음에는 조금 일찍 꺼내 보세요|Burnt black. Take it out a little earlier next time|真っ黒に焦げました。次は少し早めに取り出してみてください
옷 갈아입기|Change clothes|着替える
옷장|Wardrobe|クローゼット
커튼 치기|Close the curtains|カーテンを閉める
커튼 열기|Open the curtains|カーテンを開ける
불 끄기|Turn off the lights|明かりを消す
불 켜기|Turn on the lights|明かりをつける
LP 틀기|Play a record|レコードをかける
LP 멈추기|Stop the record|レコードを止める
LP 고르기|Choose a record|レコードを選ぶ
커피 내리기|Brew coffee|コーヒーを淹れる
오로라 조명 켜기|Turn on the aurora lamp|オーロラライトをつける
오로라 조명 끄기|Turn off the aurora lamp|オーロラライトを消す
안락의자에 앉기|Sit in the armchair|安楽椅子に座る
커피가 다 됐어요. 잔을 들고 소파나 안락의자에 앉아 보세요|Coffee is ready. Take your cup to the sofa or the armchair|コーヒーができました。カップを持ってソファか安楽椅子に座ってみてください
오로라|Aurora|オーロラ
가끔|Sometimes|ときどき
밤마다|Every night|毎晩
하늘에 오로라가 떴어요|An aurora has appeared in the sky|空にオーロラが現れました
하늘에 오로라가 번지고 있어요|An aurora is spreading across the sky|空にオーロラが広がっています
밤이 되면 오로라가 떠요. 빛에서 밤을 고르면 바로 볼 수 있어요|The aurora appears at night. Choose Night under Light to see it now|夜になるとオーロラが出ます。光で夜を選ぶとすぐに見られます
지금은 구름이 많아요. 맑은 밤에 오로라가 떠요|It is cloudy now. The aurora appears on clear nights|今は雲が多いです。晴れた夜にオーロラが出ます
해와 달, 별자리는 지금 서울 하늘의 실제 자리에 떠요. 창밖이 남쪽이에요. 오로라는 서울에서 볼 수 없어 상상으로 그렸고, 맑고 어두운 밤에 가끔 떠요.|The sun, moon and constellations sit where they really are over Seoul right now. The window faces south. Auroras cannot be seen from Seoul, so this one is imagined; it appears now and then on clear, dark nights.|太陽と月、星座は今のソウルの空の実際の位置に出ます。窓の外は南です。オーロラはソウルでは見られないので想像で描いており、晴れた暗い夜にときどき出ます。
지금 달은 그믐 무렵의 달이에요. 하늘에 떠 있어요.|The moon is now close to new. It is up in the sky.|今の月は新月のころの月です。空に出ています。
지금 달은 그믐 무렵의 달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now close to new. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は新月のころの月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 그믐 무렵의 달이에요. 지평선 아래에 있어요.|The moon is now close to new. It is below the horizon.|今の月は新月のころの月です。地平線の下にあります。
지금 달은 그믐 무렵의 달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now close to new. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は新月のころの月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
지금 달은 보름달이에요. 하늘에 떠 있어요.|The moon is now full. It is up in the sky.|今の月は満月です。空に出ています。
지금 달은 보름달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now full. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は満月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 보름달이에요. 지평선 아래에 있어요.|The moon is now full. It is below the horizon.|今の月は満月です。地平線の下にあります。
지금 달은 보름달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now full. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は満月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
지금 달은 초승달이에요. 하늘에 떠 있어요.|The moon is now a waxing crescent. It is up in the sky.|今の月は三日月です。空に出ています。
지금 달은 초승달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now a waxing crescent. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は三日月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 초승달이에요. 지평선 아래에 있어요.|The moon is now a waxing crescent. It is below the horizon.|今の月は三日月です。地平線の下にあります。
지금 달은 초승달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now a waxing crescent. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は三日月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
지금 달은 그믐달이에요. 하늘에 떠 있어요.|The moon is now a waning crescent. It is up in the sky.|今の月は有明の月です。空に出ています。
지금 달은 그믐달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now a waning crescent. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は有明の月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 그믐달이에요. 지평선 아래에 있어요.|The moon is now a waning crescent. It is below the horizon.|今の月は有明の月です。地平線の下にあります。
지금 달은 그믐달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now a waning crescent. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は有明の月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
지금 달은 상현달이에요. 하늘에 떠 있어요.|The moon is now at first quarter. It is up in the sky.|今の月は上弦の月です。空に出ています。
지금 달은 상현달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now at first quarter. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は上弦の月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 상현달이에요. 지평선 아래에 있어요.|The moon is now at first quarter. It is below the horizon.|今の月は上弦の月です。地平線の下にあります。
지금 달은 상현달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now at first quarter. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は上弦の月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
지금 달은 하현달이에요. 하늘에 떠 있어요.|The moon is now at last quarter. It is up in the sky.|今の月は下弦の月です。空に出ています。
지금 달은 하현달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now at last quarter. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は下弦の月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 하현달이에요. 지평선 아래에 있어요.|The moon is now at last quarter. It is below the horizon.|今の月は下弦の月です。地平線の下にあります。
지금 달은 하현달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now at last quarter. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は下弦の月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
지금 달은 차오르는 달이에요. 하늘에 떠 있어요.|The moon is now waxing. It is up in the sky.|今の月は満ちていく月です。空に出ています。
지금 달은 차오르는 달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now waxing. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は満ちていく月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 차오르는 달이에요. 지평선 아래에 있어요.|The moon is now waxing. It is below the horizon.|今の月は満ちていく月です。地平線の下にあります。
지금 달은 차오르는 달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now waxing. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は満ちていく月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
지금 달은 기우는 달이에요. 하늘에 떠 있어요.|The moon is now waning. It is up in the sky.|今の月は欠けていく月です。空に出ています。
지금 달은 기우는 달이에요. 하늘에 떠 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now waning. It is up in the sky. It is meteor shower season, so shooting stars are frequent.|今の月は欠けていく月です。空に出ています。流星群の時期なので、流れ星がよく落ちます。
지금 달은 기우는 달이에요. 지평선 아래에 있어요.|The moon is now waning. It is below the horizon.|今の月は欠けていく月です。地平線の下にあります。
지금 달은 기우는 달이에요. 지평선 아래에 있어요. 요즘은 유성우 철이라 별똥별이 자주 떨어져요.|The moon is now waning. It is below the horizon. It is meteor shower season, so shooting stars are frequent.|今の月は欠けていく月です。地平線の下にあります。流星群の時期なので、流れ星がよく落ちます。
벽난로 켜기|Light the fireplace|暖炉をつける
소파에 앉기|Sit on the sofa|ソファに座る
침대에 눕기|Lie on the bed|ベッドに横になる
일어나기|Get up|立ち上がる
정원으로 나가기|Go out to the garden|庭に出る
우회로 들어가기|Open Woohoero|Woohoeroを開く
앉기|Sit|座る
내 방 들어가기|Go into the room|部屋に入る
식물원 들어가기|Go into the greenhouse|温室に入る
물고기 밥 주기|Feed the fish|魚にごはんをあげる
안녕하세요|Hello|こんにちは
반가워요|Nice to meet you|はじめまして
정원이 예뻐요|Lovely garden|すてきな庭ですね
이리 와 보세요|Come over here|こっちに来てください
같이 앉아요|Let's sit together|いっしょに座りましょう
잠깐만요|One moment|ちょっと待ってください
고마워요|Thank you|ありがとう
또 만나요|See you again|また会いましょう
연결이 끊겨 보내지 못했어요|Disconnected, so it was not sent|接続が切れて送れませんでした
별 #/#|Stars $1/$2|星 $1/$2
별을 모두 모았어요! *|All the stars are collected! $1|星を全部集めました！ $1
별을 모두 모았어요!|All the stars are collected!|星を全部集めました！
별 #개를 모았어요. *|Collected $1 stars. $2|星を$1個集めました。$2
별 #개를 모았어요|Collected $1 stars|星を$1個集めました
다음에는 꼭 모아 봐요|Let's catch them next time|次はきっと集めましょう
소원 등불은 정원으로 나가서 날려요|Go out to the garden to release a wish lantern|願いのランタンは庭に出て飛ばしましょう
별 줍기는 정원으로 나가서 해요|Go out to the garden to collect stars|星ひろいは庭に出て遊びましょう
지금 별을 줍고 있어요|Already collecting stars|今、星をひろっています
별을 놓을 자리가 모자라요|Not enough room for the stars|星を置く場所が足りません
대기 #번째|No. $1 in line|順番待ち $1番目
함께 #명|$1 here|$1人いっしょ
자리가 났어요. 이제 함께 걸어요|A place opened up. Let's walk together|場所が空きました。いっしょに歩きましょう
지금 #명이 함께 있어 자리가 없어요. #번째로 기다리는 중이고, 그동안 혼자 둘러볼 수 있어요|It is full with $1 people. You are no. $2 in line and can look around on your own meanwhile|今$1人がいて満員です。$2番目に待っています。その間、一人で見てまわれます
이제 #번째예요|You are now no. $1|今$1番目です
거친 말은 전해지지 않아요|Rude words are not delivered|乱暴な言葉は届きません
*@ 다 같이 사진을 찍재요|$1 wants a photo together|$1がみんなで写真を撮ろうと言っています
*@ 별을 뿌렸어요. 정원에 흩어진 별 12개를 모아 보세요|$1 scattered stars. Find all 12 in the garden|$1が星をまきました。庭に散らばった12個の星を集めてみましょう
정원에 흩어진 별 12개를 모아 보세요|Find the 12 stars scattered in the garden|庭に散らばった12個の星を集めてみましょう
*@ 왔어요|$1 is here|$1が来ました
정원도 대기 줄도 가득 찼어요. 혼자 둘러볼 수 있고, 잠시 뒤 다시 열면 들어올 수 있어요|The garden and the line are both full. You can look around on your own, or open it again later|庭も順番待ちもいっぱいです。一人で見てまわるか、少ししてからもう一度開いてください
정원에 초대하기|Invite to the garden|庭に招待する
방명록|Guestbook|ゲストブック
시점|View|視点
3인칭|3rd person|三人称
1인칭|1st person|一人称
대화|Chat|会話
대화 닫기|Close chat|会話を閉じる
대화하기|Chat|会話する
하고 싶은 말|Say something|話したいこと
보내기|Send|送る
함께 놀기|Play together|いっしょに遊ぶ
놀이 닫기|Close games|遊びを閉じる
손 흔들기|Wave|手をふる
만세|Cheer|ばんざい
춤추기|Dance|おどる
박수|Clap|拍手
별 줍기|Star hunt|星ひろい
90초 동안 별 12개 모으기|Find 12 stars in 90 seconds|90秒で星を12個集める
소원 등불|Wish lantern|願いのランタン
하늘로 날려 보내기|Let it float into the sky|空へ飛ばす
다 같이 사진|Group photo|みんなで写真
셋 세고 함께 찰칵|Count to three and snap|三つ数えてパシャリ
음악|Music|音楽
내 캐릭터 꾸미기|Dress up my character|キャラクターを着せかえる
정원 닫기|Close the garden|庭を閉じる
장소|Places|場所
정원 설정: 소리, 빛, 날씨|Settings: sound, light, weather|設定: 音、光、天気
숨 고르기|Breathe|深呼吸
식물 고르기|Choose a plant|植物を選ぶ
시간|Time|時間
그만하기|Stop|やめる
사진과 동영상|Photo and video|写真と動画
닫기|Close|閉じる
사진 찍기|Take a photo|写真を撮る
동영상 찍기|Record a video|動画を撮る
버튼과 글자는 빼고 풍경만 담아요. 동영상은 1분까지 찍고, 켜 둔 소리와 음악도 함께 담겨요.|Only the scenery is captured, without buttons or text. Videos run up to 1 minute and include any sound or music that is on.|ボタンや文字を除いて、景色だけを残します。動画は1分まで撮れ、オンにした音や音楽も入ります。
저장하기|Save|保存
다시 찍기|Try again|撮りなおす
정원 설정|Garden settings|庭の設定
언어|Language|言語
둘러보는 방법|How to visit|見てまわる方法
함께|Together|いっしょに
조용히|Quietly|静かに
이곳은 nomusakoo의 온라인 별장이에요. 계속 업데이트하고 있어요. 조용히 둘러보면 내 모습과 이름이 아무에게도 보이지 않아요.|This is nomusakoo's online getaway, and it keeps growing. If you visit quietly, nobody sees you or your name.|ここはnomusakooのオンライン別荘です。これからも更新していきます。静かに見てまわると、姿も名前もだれにも見えません。
소리|Sound|音
지금 있는 곳과 시간, 날씨에 맞는 소리가 저절로 섞여요.|Sounds blend to match where you are, the time and the weather.|今いる場所や時間、天気に合った音が自然に混ざります。
크기|Volume|音量
빛|Light|光
날씨|Weather|天気
서울 날씨는 15분마다 새로 받습니다. 서울에 비가 충분히 오면 정원 나무에는 물을 준 것이 됩니다. 나비와 벌은 3월 중순부터 11월 초 사이, 따뜻하고 비바람이 없는 낮에 찾아옵니다. 자료:|Seoul weather refreshes every 15 minutes. Enough rain in Seoul waters the garden trees. Butterflies and bees visit on warm, calm days from mid-March to early November. Data:|ソウルの天気は15分ごとに更新します。ソウルに十分な雨が降ると、庭の木に水をあげたことになります。蝶と蜂は3月中旬から11月初めの、暖かく雨風のない昼に訪れます。データ:
출처|Credits|出典
음악은|Music: open scores from|音楽は
의 공개 악보를 Alexander Holm이 녹음한|, played on the| の公開楽譜を、Alexander Holm録音の
Salamander 그랜드 피아노|Salamander Grand Piano|Salamander グランドピアノ
(CC BY 3.0) 소리로 연주했습니다. 리스트 악보는 Ryan Prince(CC BY 4.0)가 옮겼습니다. 알프스는|recorded by Alexander Holm (CC BY 3.0). The Liszt score is by Ryan Prince (CC BY 4.0). The Alps are drawn from|(CC BY 3.0) の音で演奏しました。リストの楽譜は Ryan Prince(CC BY 4.0)によるものです。アルプスは
의 실제 고도 자료로 그렸습니다. 소리는 모두 실제로 녹음한 것입니다. 비|elevation data. All sounds are real recordings: rain| の実際の標高データで描きました。音はすべて実際の録音です。雨
, 거센 비|, heavy rain|、強い雨
, 파도|, waves|、波
, 길이와 음량을 다듬음), 새 kvgarlic, 시냇물 gluckose, 바람 felix.blume (CC0), 풀벌레 Lisa Redfern, 모닥불 ezwa (공개 도메인). 빛은|, trimmed and leveled), birds kvgarlic, stream gluckose, wind felix.blume (CC0), crickets Lisa Redfern, campfire ezwa (public domain). Light comes from real sky photos by|、長さと音量を調整)、鳥 kvgarlic、小川 gluckose、風 felix.blume (CC0)、虫の声 Lisa Redfern、たき火 ezwa (パブリックドメイン)。光は
의 실제 하늘 사진(CC0)에서 가져왔습니다.|(CC0).| の実際の空の写真(CC0)から取りました。
이름|Name|名前
하루 줄이기|One day less|1日減らす
하루 늘리기|One day more|1日増やす
자리|Position|場所
왼쪽으로 옮기기|Move left|左へ移す
오른쪽으로 옮기기|Move right|右へ移す
자리 옮기기|Move|場所を移す
화분에 담아 내 방으로|Pot it for my room|鉢に移して部屋へ
보관함에 넣기|Put in storage|保管箱に入れる
보관함에 넣으면 정원에서 잠시 빠지고, 자란 그대로 언제든 다시 꺼낼 수 있어요.|In storage it leaves the garden for a while, and you can bring it back any time just as it was.|保管箱に入れると庭からしばらく離れ、育ったままいつでも取り出せます。
보관함|Storage|保管箱
다 됐어요|Done|できました
내 캐릭터|My character|わたしのキャラクター
내 캐릭터 미리보기. 좌우로 끌면 돌아봅니다|Preview of my character. Drag sideways to turn|キャラクターのプレビュー。左右にドラッグすると回ります
마음대로|Surprise me|おまかせ
함께 걸을 때 보여요|Shown when walking together|いっしょに歩くとき見えます
얼굴|Face|顔
눈 모양|Eyes|目
피부색|Skin tone|肌の色
머리 모양|Hairstyle|髪型
머리 색|Hair color|髪の色
옷|Outfit|服
옷 색|Outfit color|服の色
모자|Hat|帽子
안경|Glasses|めがね
이곳은|This is|ここは
nomusakoo의 온라인 별장|nomusakoo's online getaway|nomusakooのオンライン別荘
이에요. 나무와 물고기를 키우며 쉬어 가는 곳이고, 앞으로도 계속 업데이트해 나갈 거예요. 천천히 쉬다 가세요.|, a place to rest while growing trees and fish. It will keep being updated. Stay as long as you like.|です。木や魚を育てながらひと休みする場所で、これからも更新していきます。ゆっくりしていってください。
함께 둘러보기|Visit together|いっしょに見る
조용히 둘러보기|Visit quietly|静かに見る
조용히 둘러보면 내 모습과 이름이 아무에게도 보이지 않아요. 대신 대화와 놀이는 할 수 없어요.|If you visit quietly, nobody sees you or your name, but you can't chat or play.|静かに見てまわると、姿も名前もだれにも見えません。そのかわり会話と遊びはできません。
누구인지는 남지 않고 방문자 수에만 더해져요.|Only the visitor count goes up; who you are is not kept.|だれかは残らず、訪問者数にだけ加わります。
정원에 다녀간 이야기를 남겨 주세요|Leave a few words about your visit|庭に来た感想を残してください
남길 말|Your message|メッセージ
주인만 보기|Owner only|あるじだけに見せる
남기기|Post|残す
다녀간 사람|Visitors|訪れた人
남긴 글|Messages|メッセージ
링크를 받은 사람은 로그인 없이 정원, 연못, 식물원, 내 방을 걸어 다니며 볼 수 있어요.|Anyone with the link can walk through the garden, pond, greenhouse and your room without signing in.|リンクを受け取った人は、ログインなしで庭、池、温室、部屋を歩いて見られます。
정원 이름|Garden name|庭の名前
링크 보내기|Send link|リンクを送る
링크 복사|Copy link|リンクをコピー
초대 링크|Invite link|招待リンク
동시에 함께 걷기|Walk together live|同時にいっしょに歩く
작은 정원 서버를 한 번 만들어 두면, 초대한 사람과 서로 보면서 걸을 수 있어요. 무료이고, 만드는 방법은|Set up a small garden server once and you can see each other as you walk. It is free; the steps are|小さな庭のサーバーを一度作っておくと、招待した人とおたがいを見ながら歩けます。無料で、作り方は
여기|here|ここ
에 있어요.|.|にあります。
서버 주소|Server address|サーバーのアドレス
이름.workers.dev|name.workers.dev|名前.workers.dev
연결하기|Connect|接続する
알아 두세요|Good to know|知っておいてください
링크를 가진 사람은 누구나 정원을 볼 수 있어요. 정원 서버를 연결해 두면 링크가 짧아지고, 같은 링크에서 늘 새 모습이 보이며, 지난 링크 막기로 거둘 수 있어요. 긴 링크에는 보낸 순간의 정원이 담기고 거둘 수 없어요. 손님은 이 정원을 바꿀 수 없지만, 내 정원 가꾸기를 눌러 자기 기기에서 자기 식물과 물고기를 따로 키울 수 있어요.|Anyone with the link can see the garden. With a garden server, links are short, always show the latest garden, and can be taken back with Block old links. Long links hold the garden as it was when sent and can't be taken back. Guests can't change this garden, but they can tap Grow my garden to raise their own plants and fish on their device.|リンクを持っている人はだれでも庭を見られます。庭のサーバーをつなぐとリンクが短くなり、いつも最新の庭が見え、「前のリンクを止める」で取り消せます。長いリンクには送った時点の庭が入り、取り消せません。お客さんはこの庭を変えられませんが、「わたしの庭を育てる」から自分の端末で植物や魚を育てられます。
우회로|Woohoero|Woohoero
뉴스|News|ニュース
부동산|Homes|不動産
주식|Stocks|株
인사이트|Insights|分析
* 연못|$1 pond|$1の池
* 방|$1 room|$1の部屋
* 식물원|$1 greenhouse|$1の温室
`;
const KO = /[가-힣]/, WORD = new Map(), RULE = [];
for (const row of TABLE.trim().split('\n')) {
  const q = row.split('|'), k = q[0], to = q[N];
  if (!/[#*@]/.test(k)) { WORD.set(k, to); continue; }
  const re = k.replace(/[.?+()[\]{}|^$/\\]/g, '\\$&').replace(/[#*@]/g, c => c === '#' ? '(\\d[\\d,]*)' : c === '*' ? '(.+)' : '[이가을를]');
  RULE.push([new RegExp('^' + re + '$'), to]);
}
const one = s => LANG === 'en' ? s.replace(/\b1 (day|tree|star|visit|visitor|minute|hour|time|pot|plant)s\b/g, '1 $1').replace(/\b1 people (have|are)/g, (_, v) => '1 person ' + (v === 'have' ? 'has' : 'is')).replace(/^Pick ([A-Z])/, (_, c) => 'Pick ' + c.toLowerCase()).replace(/(×1|\b1 (?:trees?)) are\b/g, '$1 is') : s;
function look(s) {
  const w = WORD.get(s); if (w !== undefined) return w;
  if (/[.]$/.test(s)) { const v = WORD.get(s.slice(0, -1)); if (v !== undefined) return v + (N === 2 ? '。' : '.'); }
  if (s.includes(' · ')) return s.split(' · ').map(tr).join(' · ');
  for (const end of ['', '.']) { if (end && !s.endsWith(end)) break; const q = end ? s.slice(0, -1) : s; for (const [re, to] of RULE) { const m = re.exec(q); if (m) return one(to.replace(/\$(\d)/g, (_, i) => tr(m[i]))) + (end && N === 2 ? '。' : end); } }
  for (const [p, glue] of [[s.replace(/([.!?]) /g, '$1\n').split('\n'), N === 2 ? '' : ' '], [s.split(', '), N === 2 ? '、' : ', ']]) if (p.length > 1) return p.map(tr).join(glue);
  return s;
}
function tr(s) { if (typeof s !== 'string' || !KO.test(s)) return s; const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), t = look(m[2].replace(/\s+/g, ' ')); return m[1] + t + m[3]; }
window.GARDEN_TR = tr;

const ATTR = ['aria-label', 'placeholder', 'title', 'alt'];
const raw = n => (n.nodeType === 1 ? n : n.parentElement)?.closest('[data-raw],script,style');
const text = n => { if (!KO.test(n.data) || raw(n)) return; const t = tr(n.data); if (t !== n.data) n.data = t; };
const attrs = e => { for (const a of ATTR) { const v = e.getAttribute(a); if (v && KO.test(v)) { const t = tr(v); if (t !== v) e.setAttribute(a, t); } } };
function walk(n) { if (n.nodeType === 3) { text(n); return; } if (n.nodeType !== 1 || raw(n)) return; attrs(n); for (const c of n.childNodes) walk(c); }
document.documentElement.lang = LANG; document.title = tr('나만의 정원'); walk(document.body);
new MutationObserver(list => { for (const m of list) if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'attributes') attrs(m.target); else text(m.target); }).observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR});
})();
