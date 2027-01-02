# 정원 함께 걷기 서버

초대한 사람과 같은 시간에 정원을 걸을 때, 서로의 위치와 대화, 놀이를 전해 주고 초대 링크를 짧게 만들어 주는 작은 서버입니다. 한 번만 만들면 됩니다.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/nomusakoo/newstand/tree/main/garden-server)

## 만드는 방법
1. 위의 **Deploy to Cloudflare** 단추를 누르고, 지금 쓰는 Cloudflare 계정으로 로그인합니다.
2. GitHub 연결을 물으면 본인 계정을 연결합니다. 이 서버 코드의 복사본이 본인 GitHub에 새 저장소로 만들어집니다.
3. 나머지 칸은 그대로 두고 맨 아래 **Deploy**를 누릅니다.
4. 끝나면 `woohoero-garden.이름.workers.dev` 모양의 주소가 나옵니다. 브라우저에서 열어 `{"app":"woohoero-garden","v":2}`이 보이면 잘 된 것입니다.
5. 우회로 정원에서 **사람 더하기 단추 > 동시에 함께 걷기**에 그 주소를 넣고 **연결하기**를 누릅니다. Supabase를 연결해 두었다면 다른 기기에도 저절로 적용됩니다.
6. 초대 링크를 **새로** 보냅니다. 전에 보낸 링크에는 서버 주소가 없어 혼자 둘러보기만 됩니다.

단추가 되지 않으면 맥의 터미널에서도 만들 수 있습니다([Node.js](https://nodejs.org)가 필요합니다).

```
git clone https://github.com/nomusakoo/newstand
cd newstand/garden-server
npx wrangler deploy
```

## 새 버전으로 바꾸기
주소에서 `"v":1`이 보이면 예전 버전입니다. 대화, 놀이, 짧은 링크는 `"v":2`부터 됩니다. 주소는 그대로라 정원 설정은 바꿀 필요가 없습니다. 맥의 터미널에서 아래를 붙여 넣습니다.

```
rm -rf /tmp/woohoero && git clone --depth 1 https://github.com/nomusakoo/newstand /tmp/woohoero && cd /tmp/woohoero/garden-server && npx wrangler deploy
```

## 알아 두기
- 뉴스와 알림에 쓰는 Worker와 **따로** 만듭니다. 그 Worker에는 개인 키가 들어 있어 손님에게 주소를 알려 주면 안 됩니다. 이 서버에는 키가 없습니다.
- 위치, 이름, 캐릭터 모습, 대화는 전하기만 하고 저장하지 않습니다.
- 짧은 초대 링크를 쓰려고 정원 모습(식물과 물고기의 종류, 이름, 자란 정도)은 이 서버에 저장합니다. 180일 동안 바뀌지 않으면 저절로 지워집니다. 보유종목이나 키는 보내지 않습니다.
- 한 정원에 8명까지 들어옵니다. 초대 링크를 아는 사람만 들어올 수 있고, 정원을 바꿀 수 있는 사람은 주인뿐입니다.
- 초대 창의 **지난 링크 막기**를 누르면 전에 보낸 짧은 링크가 지워지고 함께 걸을 수도 없습니다. 예전에 보낸 긴 링크(`#visit=`)에 담긴 정원 모습은 계속 보입니다.
- 정원 주소를 바꾸면 `wrangler.jsonc`의 `ORIGIN`도 바꿔야 합니다.
