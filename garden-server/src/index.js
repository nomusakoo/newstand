// 우회로 정원: 함께 걷기
// 같은 초대 링크를 가진 사람들의 위치를 서로 전해 준다. 아무것도 저장하지 않고, 비밀값도 없다.
import {DurableObject} from 'cloudflare:workers';

const MAX_PEOPLE = 8, MAX_TEXT = 300, MAX_GARDEN = 24000, BURST = 40, PER_SECOND = 15;
const HEAD = {'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store'};
const reply = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: HEAD});

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url), room = /^\/room\/([\w-]{22})$/.exec(pathname);
    if (pathname === '/') return reply({app: 'woohoero-garden', v: 1});
    if (!room) return reply({error: '없는 주소입니다'}, 404);
    if (request.headers.get('Upgrade') !== 'websocket') return reply({error: '정원에서만 열 수 있습니다'}, 426);
    if (env.ORIGIN && request.headers.get('Origin') !== env.ORIGIN) return reply({error: '허용하지 않은 사이트입니다'}, 403);
    return env.ROOM.get(env.ROOM.idFromName(room[1])).fetch(request);
  },
};

const num = (v, lim) => typeof v === 'number' && Number.isFinite(v) ? Math.max(-lim, Math.min(lim, Math.round(v * 100) / 100)) : 0;
const cleanMe = m => [Math.max(0, Math.min(5, Math.trunc(num(m?.[0], 9)))), ['straw', 'knit', 'none'].includes(m?.[1]) ? m[1] : 'none'];
const cleanName = s => typeof s === 'string' ? [...s.replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, 8).join('') : '';
const cleanAt = a => Array.isArray(a) ? [Math.max(0, Math.min(2, Math.trunc(num(a[0], 9)))), num(a[1], 12), num(a[2], 12), num(a[3], 1000), a[4] ? 1 : 0] : null;
async function roomOf(key) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  return btoa(String.fromCharCode(...hash)).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 22);
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rate = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  fetch(request) {
    const [client, server] = Object.values(new WebSocketPair()), full = this.ctx.getWebSockets().length >= MAX_PEOPLE;
    if (full) { server.accept(); server.close(4001, 'full'); }
    else { this.ctx.acceptWebSocket(server); server.serializeAttachment({room: new URL(request.url).pathname.slice(6)}); }
    return new Response(null, {status: 101, webSocket: client});
  }

  tooFast(ws) {
    const now = Date.now(), r = this.rate.get(ws) || {left: BURST, t: now};
    r.left = Math.min(BURST, r.left + (now - r.t) / 1000 * PER_SECOND) - 1; r.t = now; this.rate.set(ws, r);
    return r.left < 0;
  }

  others(ws) { return this.ctx.getWebSockets().filter(w => w !== ws).map(w => [w, w.deserializeAttachment()]).filter(([, a]) => a?.id); }
  tell(ws, message, guestsOnly) {
    const text = JSON.stringify(message);
    for (const [w, a] of this.others(ws)) if (!guestsOnly || !a.host) try { w.send(text); } catch (e) {}
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_GARDEN || this.tooFast(ws)) return ws.close(4008, 'too much');
    const a = ws.deserializeAttachment(); let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!a || !m || (m.t !== 'garden' && raw.length > MAX_TEXT)) return;

    if (!a.id) {
      if (m.t !== 'hi') return;
      const host = typeof m.key === 'string' && m.key.length >= 22 && await roomOf(m.key) === a.room;
      const me = {id: crypto.randomUUID().slice(0, 8), host: host ? 1 : 0, me: cleanMe(m.me), name: cleanName(m.name), at: null};
      if (ws.deserializeAttachment().id) return;
      ws.serializeAttachment({room: a.room, ...me});
      ws.send(JSON.stringify({t: 'all', id: me.id, host: me.host, list: this.others(ws).map(([, {room, ...p}]) => p)}));
      this.tell(ws, {t: 'in', ...me});
      return;
    }
    if (m.t === 'at') { a.at = cleanAt(m.at); ws.serializeAttachment(a); this.tell(ws, {t: 'at', id: a.id, at: a.at}); }
    else if (m.t === 'me') { a.me = cleanMe(m.me); a.name = cleanName(m.name); ws.serializeAttachment(a); this.tell(ws, {t: 'me', id: a.id, me: a.me, name: a.name}); }
    else if (m.t === 'wave') this.tell(ws, {t: 'wave', id: a.id});
    else if (m.t === 'feed') this.tell(ws, {t: 'feed', id: a.id, x: num(m.x, 12), z: num(m.z, 12)});
    else if (m.t === 'garden' && a.host && /^[\w-]+$/.test(m.code)) this.tell(ws, {t: 'garden', code: m.code}, true);
  }

  gone(ws) {
    const a = ws.deserializeAttachment(); if (!a?.id) return;
    ws.serializeAttachment({room: a.room}); this.tell(ws, {t: 'out', id: a.id});
  }
  webSocketClose(ws, code) { this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} }
  webSocketError(ws) { this.gone(ws); }
}
