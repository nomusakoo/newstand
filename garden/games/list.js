/* 오락기에 들어 있는 게임 목록. 새 게임은 여기에 한 줄을 더하고 garden/games/<id>.js를 넣는다.
   {id: 'hop', name: ['이름', 'Name', '名前'], say: ['한 줄 설명', 'Short text', '説明'], unit: ['점', ' pts', '点'], low: 0}
   id는 영어 소문자, 숫자, -만 쓴다. low: 1이면 낮은 기록이 더 좋은 게임이다(걸린 시간 등). 목록 그림은 games/<id>.webp에 둔다.

   게임 파일은 window.GAMES[id] = (api) => ({frame(dt, now), resize(), stop()}) 모양이다. frame만 꼭 있으면 된다.
   api.g 그림판(2d), api.w와 api.h 화면 크기, api.pad {x, y, down, hit, px, py} 누름과 방향(글쇠, 손가락 공통)
   api.score(n) 지금 점수 보이기, api.over(n) 끝내고 기록 남기기, api.tone(높이, 길이) 소리, api.lang 0 한국어 1 영어 2 일본어 */
window.GARDEN_GAMES = [
  {id: 'stars', name: ['별똥별 받기', 'Catch the Stars', '流れ星キャッチ'], say: ['바구니를 움직여 별을 받고 돌은 피해요', 'Move the basket, catch stars, dodge rocks', 'かごを動かして星を受け、石はよけます'], unit: ['점', ' pts', '点'], low: 0},
  {id: 'stones', name: ['돌탑 쌓기', 'Stone Tower', '石積みの塔'], say: ['딱 맞는 순간에 눌러 돌을 쌓아요', 'Tap at the right moment to stack', 'ぴったりの瞬間にタップして積みます'], unit: ['층', ' stones', '段'], low: 0},
];
