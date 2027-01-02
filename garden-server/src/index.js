// 우회로 정원: 함께 걷기
// 같은 초대 링크를 가진 사람들의 위치와 대화, 놀이를 서로 전해 준다. 비밀값은 없다.
// 저장하는 것은 짧은 초대 링크가 가리키는 정원 모습, 방명록, 방문자 수, 주인이 들려주기로 고른 노래, 놀이가 열린 2분 동안의 점수다. 대화와 접속 주소는 저장하지 않는다.
import {DurableObject} from 'cloudflare:workers';
import {rude, linky, personal} from './words.js';

// 주인은 자리를 차지하지 않는다. 손님이 MAX_PEOPLE명을 넘으면 MAX_WAIT명까지 차례를 기다린다
const MAX_PEOPLE = 8, MAX_WAIT = 30, MAX_BOOK = 1000, MAX_NOTE = 120, MAX_TEXT = 300, MAX_GARDEN = 24000, BURST = 40, PER_SECOND = 15, MAX_SAY = 60, STARS = 12, GAME_MS = 90000, KEEP_MS = 180 * 864e5, PIECE = 1048576, MAX_PIECES = 24, MAX_SONGS = 100, MAX_SHELF = 1.5e9;
const HEAD = {'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store'};
const reply = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: HEAD});

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url), room = /^\/room\/([\w-]{22})$/.exec(pathname);
    if (pathname === '/') return reply({app: 'woohoero-garden', v: 4});
    const short = /^\/(i|link)\/([\w-]{10})$/.exec(pathname);
    if (short && request.method === 'GET') {
      const host = new URL(request.url).hostname.replace(/\.workers\.dev$/, '');
      if (short[1] === 'i') return new Response(null, {status: 302, headers: {Location: `${env.ORIGIN}/newstand/garden/#i=${host}/${short[2]}`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'}});
      const code = await linkRoom(env, short[2]).readLink(); return code ? reply({code}) : reply({error: '끝난 초대입니다'}, 404);
    }
    if (pathname === '/link' && request.method === 'POST') return saveLink(request, env);
    const desk = /^\/(book|visit|admin|move|play)\/([\w-]{22})$/.exec(pathname);
    if (desk) return frontDesk(request, env, desk[1], desk[2]);
    const music = /^\/(songs|song)\/([\w-]{22})(?:\/([a-z0-9]{6,24})\/(\d{1,2}))?$/.exec(pathname);
    if (music) return songDesk(request, env, music[1], music[2], music[3], +music[4]);
    if (!room) return reply({error: '없는 주소입니다'}, 404);
    if (request.headers.get('Upgrade') !== 'websocket') return reply({error: '정원에서만 열 수 있습니다'}, 426);
    if (env.ORIGIN && request.headers.get('Origin') !== env.ORIGIN) return reply({error: '허용하지 않은 사이트입니다'}, 403);
    return env.ROOM.get(env.ROOM.idFromName(room[1])).fetch(request);
  },
};

const num = (v, lim) => typeof v === 'number' && Number.isFinite(v) ? Math.max(-lim, Math.min(lim, Math.round(v * 100) / 100)) : 0;
const whole = v => Math.max(0, Math.trunc(num(v, 9))), cleanMe = m => [Math.min(7, whole(m?.[0])), ['straw', 'knit', 'beret', 'crown', 'none'].includes(m?.[1]) ? m[1] : 'none', ...[2, 3, 4, 5, 6, 7, 8].map(i => whole(m?.[i]))];
const cleanName = s => typeof s === 'string' ? [...s.replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, 8).join('') : '';
const cleanText = (s, max) => typeof s === 'string' ? [...s.replace(/[\p{Cc}\p{Cs}\p{Co}\p{Z}\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim()].slice(0, max).join('') : '', cleanSay = s => cleanText(s, MAX_SAY), politeName = s => { const n = cleanName(s); return rude(n) ? '' : n; }, MOVES = ['cheer', 'dance', 'clap'];
const cleanAt = a => Array.isArray(a) ? [Math.max(0, Math.min(2, Math.trunc(num(a[0], 9)))), num(a[1], 12), num(a[2], 12), num(a[3], 1000), a[4] ? 1 : 0] : null;
async function roomOf(key) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  return btoa(String.fromCharCode(...hash)).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 22);
}

const roomFor = (env, id) => env.ROOM.get(env.ROOM.idFromName(id)), KEY = /^[\w-]{22,64}$/;
// 방명록과 방문자 수. 비밀글과 통계는 방의 비밀키를 아는 주인에게만 보낸다
async function frontDesk(request, env, what, id) {
  const room = roomFor(env, id);
  if (what === 'book' && request.method === 'GET') return reply(await room.readBook());
  if (request.method !== 'POST') return reply({error: '없는 주소입니다'}, 404);
  if (env.ORIGIN && request.headers.get('Origin') !== env.ORIGIN) return reply({error: '허용하지 않은 사이트입니다'}, 403);
  const raw = await request.text(); let m = null; if (raw.length > 2000) return reply({error: '너무 큽니다'}, 413);
  try { m = JSON.parse(raw); } catch (e) {}
  if (!m || typeof m !== 'object') return reply({error: '잘못된 요청입니다'}, 400);
  const from = request.headers.get('CF-Connecting-IP') || '';
  if (what === 'admin' || what === 'move') {
    if (typeof m.key !== 'string' || !KEY.test(m.key) || await roomOf(m.key) !== id) return reply({error: '주인만 볼 수 있습니다'}, 403);
    if (what === 'admin') return reply(await room.desk(Number.isInteger(m.del) ? m.del : 0));
    if (typeof m.to !== 'string' || !KEY.test(m.to) || m.to === m.key) return reply({error: '잘못된 요청입니다'}, 400);
    const ok = await roomFor(env, await roomOf(m.to)).takeIn(await room.packUp()); if (ok) await room.clearOut(); return reply({ok});
  }
  if (typeof m.v !== 'string' || !/^[\w-]{16,32}$/.test(m.v)) return reply({error: '잘못된 요청입니다'}, 400);
  if (what === 'play') {
    if (typeof m.game !== 'string' || !/^[a-z0-9-]{1,24}$/.test(m.game)) return reply({error: '잘못된 요청입니다'}, 400);
    if (Number.isInteger(m.del)) { if (typeof m.key !== 'string' || !KEY.test(m.key) || await roomOf(m.key) !== id) return reply({error: '주인만 지울 수 있습니다'}, 403); await room.dropPlay(m.game, m.del); }
    const raw = cleanText(m.name, 60), bare = personal(raw) || linky(raw) ? '' : politeName(m.name), score = Number.isInteger(m.score) && Math.abs(m.score) <= 1e9 ? m.score : null;
    return reply(await room.playBoard({v: m.v, game: m.game, low: m.low ? 1 : 0, score, name: bare}, from));
  }
  if (what === 'visit') return reply(await room.visit(m.v, from, !!m.quiet));
  if (Number.isInteger(m.del)) return reply(await room.takeBack(m.v, m.del));
  const text = cleanText(m.text, MAX_NOTE), name = cleanName(m.name);
  if (!text) return reply({no: 'empty'});
  if (rude(text) || rude(name)) return reply({no: 'rude'}); if (personal(text) || personal(cleanText(m.name, 60))) return reply({no: 'personal'}); if (linky(text) || linky(cleanText(m.name, 60))) return reply({no: 'link'});
  return reply(await room.sign({v: m.v, name, text, secret: m.secret ? 1 : 0}, from));
}

// 노래: 파일을 잘게 나눈 조각으로 두고 정원 화면에만 준다. 조각은 올리는 쪽에서 이미 뒤섞어 보낸다. 올리고 지우는 것은 주인만 한다
const songRoom = (env, home) => env.ROOM.get(env.ROOM.idFromName('song:' + home)), shelf = env => env.ROOM.get(env.ROOM.idFromName('shelf'));
async function songDesk(request, env, what, id, song, i) {
  if (env.ORIGIN && request.headers.get('Origin') !== env.ORIGIN) return reply({error: '정원에서만 들을 수 있습니다'}, 403);
  const room = roomFor(env, id);
  if (request.method === 'GET') {
    if (what === 'songs' && !song) return reply({list: await room.songs()}); if (what !== 'song' || !song) return reply({error: '없는 주소입니다'}, 404);
    const home = await room.songHome(song), part = home && await songRoom(env, home).readPart(i); return part ? new Response(part, {headers: {...HEAD, 'Content-Type': 'application/octet-stream'}}) : reply({error: '없는 노래입니다'}, 404);
  }
  if (request.method !== 'POST' || what !== 'song' || song) return reply({error: '없는 주소입니다'}, 404);
  if (+request.headers.get('Content-Length') > PIECE + 2000) return reply({error: '너무 큽니다'}, 413);
  const raw = new Uint8Array(await request.arrayBuffer()), cut = raw.subarray(0, 2000).indexOf(10); let m = null; if (raw.length > PIECE + 2000 || cut < 0) return reply({error: '잘못된 요청입니다'}, 400);
  try { m = JSON.parse(new TextDecoder().decode(raw.subarray(0, cut))); } catch (e) {}
  if (typeof m?.key !== 'string' || !KEY.test(m.key) || await roomOf(m.key) !== id) return reply({error: '주인만 할 수 있습니다'}, 403);
  if (typeof m.id !== 'string' || !/^[a-z0-9]{6,24}$/.test(m.id)) return reply({error: '잘못된 요청입니다'}, 400);
  if (m.do === 'del') { const q = await room.dropSong(m.id); if (q) { await songRoom(env, q.home).wipe(); await shelf(env).weigh(-q.size); } return reply({ok: true}); }
  const name = cleanText(m.name, 80) || '노래'; if (m.do === 'name') return reply({ok: await room.nameSong(m.id, name)});
  const home = id + ':' + m.id, whole1 = (v, max) => Number.isInteger(v) && v >= 0 && v < max; if (await room.songHome(m.id)) return reply({ok: true, same: true});
  if (m.do === 'part') { if (!whole1(m.i, MAX_PIECES) || raw.length - cut - 1 > PIECE) return reply({error: '잘못된 요청입니다'}, 400); if (await room.songCount() >= MAX_SONGS) return reply({no: 'many'}); await songRoom(env, home).writePart(m.i, raw.slice(cut + 1).buffer); return reply({ok: true}); }
  if (m.do === 'done' && whole1(m.n, MAX_PIECES + 1) && m.n) {
    const size = await songRoom(env, home).seal(m.n); if (!size) return reply({no: 'part'});
    if (!await shelf(env).weigh(size)) { await songRoom(env, home).wipe(); return reply({no: 'full'}); }
    await room.addSong({id: m.id, name, len: Math.max(0, Math.min(36000, +m.len || 0)), n: m.n, size, type: /^audio\/[\w.+-]{1,30}$/.test(m.type) ? m.type : 'audio/mpeg', home}); return reply({ok: true});
  }
  return reply({error: '잘못된 요청입니다'}, 400);
}

const linkRoom = (env, id) => env.ROOM.get(env.ROOM.idFromName('link:' + id));
// 방의 비밀키를 아는 주인만 자기 링크를 만들고 바꾸고 지울 수 있다
async function saveLink(request, env) {
  if (env.ORIGIN && request.headers.get('Origin') !== env.ORIGIN) return reply({error: '허용하지 않은 사이트입니다'}, 403);
  const raw = await request.text(); let m = null; if (raw.length > MAX_GARDEN + 200) return reply({error: '너무 큽니다'}, 413);
  try { m = JSON.parse(raw); } catch (e) {}
  if (typeof m?.key !== 'string' || !/^[\w-]{22,64}$/.test(m.key) || (m.code !== null && !(typeof m.code === 'string' && /^[\w-]{1,24000}$/.test(m.code)))) return reply({error: '잘못된 요청입니다'}, 400);
  const id = (await roomOf('link:' + m.key)).slice(0, 10); await linkRoom(env, id).writeLink(m.code); return reply({id});
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rate = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async readLink() { return await this.ctx.storage.get('link') || null; }
  async writeLink(code) {
    if (code === null) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return; }
    await this.ctx.storage.put('link', code); await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
  }
  /* ── 노래 조각 ── */
  async writePart(i, data) { await this.ctx.storage.put({draft: 1, ['p' + i]: data}); await this.ctx.storage.setAlarm(Date.now() + 864e5); }
  async readPart(i) { return await this.ctx.storage.get('draft') === undefined ? await this.ctx.storage.get('p' + i) || null : null; }
  // 조각이 다 모였으면 크기를 돌려주고 들을 수 있게 한다. 끝내지 못한 조각은 하루 뒤에 지운다
  async seal(n) { let size = 0; for (let i = 0; i < n; i++) { const d = await this.ctx.storage.get('p' + i); if (!d) return 0; size += d.byteLength; } await this.ctx.storage.delete('draft'); await this.ctx.storage.deleteAlarm(); return size; }
  async wipe() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  async weigh(d) { const n = Math.max(0, (await this.ctx.storage.get('used') || 0) + d); if (d > 0 && n > MAX_SHELF) return false; await this.ctx.storage.put('used', n); return true; }
  async alarm() { if (await this.ctx.storage.get('draft') !== undefined) await this.ctx.storage.deleteAll(); else if (await this.ctx.storage.get('link') !== undefined) await this.ctx.storage.deleteAll(); else { this.play = null; await this.ctx.storage.delete('play'); } }

  /* ── 방명록과 방문자 수 ── */
  sql(q, ...a) {
    if (!this.tables) { this.tables = true; for (const t of ['book(id INTEGER PRIMARY KEY AUTOINCREMENT, v TEXT, name TEXT, text TEXT, secret INTEGER, at INTEGER)', 'who(v TEXT PRIMARY KEY, last INTEGER, n INTEGER, q TEXT)', 'day(d TEXT PRIMARY KEY, people INTEGER, visits INTEGER, fresh INTEGER, quiet INTEGER)', 'song(id TEXT PRIMARY KEY, name TEXT, len REAL, n INTEGER, size INTEGER, type TEXT, at INTEGER, home TEXT)', 'play(id INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT, v TEXT, name TEXT, score INTEGER, at INTEGER, UNIQUE(game, v))']) this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS ' + t); }
    return this.ctx.storage.sql.exec(q, ...a).toArray();
  }
  // 접속 주소는 잦은 요청을 막는 데만 쓰고 메모리에서 10분 안에 잊는다
  often(key, max) {
    const now = Date.now(), m = this.seen ||= new Map(); if (m.size > 5000) m.clear(); const q = m.get(key), r = q && now - q.t < 600000 ? q : {t: now, n: 0}; r.n++; m.set(key, r); return r.n > max;
  }
  total() { return this.sql('SELECT COALESCE(SUM(fresh), 0) AS n FROM day')[0].n; }
  readBook() { return {total: this.total(), list: this.sql('SELECT id, name, text, secret, at FROM book ORDER BY id DESC LIMIT 100').map(q => q.secret ? {id: q.id, secret: 1, at: q.at} : {id: q.id, name: q.name, text: q.text, at: q.at})}; }
  sign(q, from) {
    if (this.often('b' + from, 5) || this.often('v' + q.v, 3)) return {no: 'often'};
    if (this.sql('SELECT id FROM book WHERE v = ? AND text = ? LIMIT 1', q.v, q.text).length) return {no: 'same'};
    const at = Date.now(), [{id}] = this.sql('INSERT INTO book (v, name, text, secret, at) VALUES (?, ?, ?, ?, ?) RETURNING id', q.v, q.name, q.text, q.secret, at);
    this.sql('DELETE FROM book WHERE id <= ?', id - MAX_BOOK); this.tellHost({t: 'book'}); return {id, at};
  }
  takeBack(v, id) { this.sql('DELETE FROM book WHERE id = ? AND v = ?', id, v); return {ok: true}; }
  // 조용히 둘러본 사람은 하루에 한 번 따로 센다
  visit(v, from, quiet) {
    const now = Date.now(), day = t => new Date(t + 324e5).toISOString().slice(0, 10), d = day(now), old = this.sql('SELECT last, n FROM who WHERE v = ?', v)[0];
    if (old ? now - old.last > 1800000 : !this.often('w' + from, 40)) {
      const first = !old || day(old.last) !== d; this.sql('INSERT INTO who VALUES (?, ?, 1, 0) ON CONFLICT(v) DO UPDATE SET last = excluded.last, n = n + 1', v, now);
      this.sql('INSERT INTO day VALUES (?, 1, 1, ?, 0) ON CONFLICT(d) DO UPDATE SET people = people + ?, visits = visits + 1, fresh = fresh + excluded.fresh', d, old ? 0 : 1, first ? 1 : 0);
    }
    if (quiet && this.sql('UPDATE who SET q = ? WHERE v = ? AND q <> ? RETURNING v', d, v, d).length) this.sql('UPDATE day SET quiet = quiet + 1 WHERE d = ?', d);
    return {total: this.total()};
  }
  desk(del) {
    if (del) this.sql('DELETE FROM book WHERE id = ?', del);
    return {total: this.total(), again: this.sql('SELECT COUNT(*) AS n FROM who WHERE n > 1')[0].n, days: this.sql('SELECT * FROM day ORDER BY d DESC LIMIT 30'), now: this.seated(), waiting: this.waiters().length, list: this.sql('SELECT id, name, text, secret, at FROM book ORDER BY id DESC LIMIT 300')};
  }
  songs() { return this.sql('SELECT id, name, len, n, type, at FROM song ORDER BY at'); }
  songCount() { return this.sql('SELECT COUNT(*) AS n FROM song')[0].n; }
  songHome(id) { return this.sql('SELECT home FROM song WHERE id = ?', id)[0]?.home || null; }
  addSong(q) { this.sql('INSERT OR REPLACE INTO song VALUES (?, ?, ?, ?, ?, ?, ?, ?)', q.id, q.name, q.len, q.n, q.size, q.type, Date.now(), q.home); }
  nameSong(id, name) { return this.sql('UPDATE song SET name = ? WHERE id = ? RETURNING id', name, id).length > 0; }
  dropSong(id) { return this.sql('DELETE FROM song WHERE id = ? RETURNING home, size', id)[0] || null; }
  /* ── 오락기 기록 ── 한 사람의 가장 좋은 기록만 남긴다 */
  playBoard(q, from) {
    const dir = q.low ? 'ASC' : 'DESC', old = this.sql('SELECT score FROM play WHERE game = ? AND v = ?', q.game, q.v)[0];
    if (q.score !== null && !this.often('p' + from, 120)) {
      if (!old && this.sql('SELECT COUNT(DISTINCT game) AS n FROM play WHERE game <> ?', q.game)[0].n >= 60) return {no: 'full', list: []};
      if (!old || (q.low ? q.score < old.score : q.score > old.score)) this.sql('INSERT INTO play (game, v, name, score, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(game, v) DO UPDATE SET name = excluded.name, score = excluded.score, at = excluded.at', q.game, q.v, q.name, q.score, Date.now());
      this.sql(`DELETE FROM play WHERE game = ? AND id NOT IN (SELECT id FROM play WHERE game = ? ORDER BY score ${dir}, at LIMIT 300)`, q.game, q.game);
    }
    const all = this.sql(`SELECT id, v, name, score, at FROM play WHERE game = ? ORDER BY score ${dir}, at`, q.game);
    return {rank: all.findIndex(x => x.v === q.v) + 1, n: all.length, list: all.slice(0, 20).map(x => ({id: x.id, name: x.name, score: x.score, at: x.at, mine: x.v === q.v ? 1 : 0}))};
  }
  dropPlay(game, id) { this.sql('DELETE FROM play WHERE game = ? AND id = ?', game, id); }
  packUp() { return {play: this.sql('SELECT * FROM play'), song: this.sql('SELECT * FROM song'), book: this.sql('SELECT * FROM book ORDER BY id'), who: this.sql('SELECT * FROM who'), day: this.sql('SELECT * FROM day')}; }
  takeIn(p) {
    if (this.sql('SELECT COUNT(*) AS n FROM day')[0].n || this.sql('SELECT COUNT(*) AS n FROM book')[0].n) return false;
    this.ctx.storage.transactionSync(() => { for (const q of p.play || []) this.sql('INSERT INTO play (game, v, name, score, at) VALUES (?, ?, ?, ?, ?)', q.game, q.v, q.name, q.score, q.at); for (const q of p.song) this.sql('INSERT INTO song VALUES (?, ?, ?, ?, ?, ?, ?, ?)', q.id, q.name, q.len, q.n, q.size, q.type, q.at, q.home); for (const q of p.book) this.sql('INSERT INTO book VALUES (?, ?, ?, ?, ?, ?)', q.id, q.v, q.name, q.text, q.secret, q.at); for (const q of p.who) this.sql('INSERT INTO who VALUES (?, ?, ?, ?)', q.v, q.last, q.n, q.q); for (const q of p.day) this.sql('INSERT INTO day VALUES (?, ?, ?, ?, ?)', q.d, q.people, q.visits, q.fresh, q.quiet); });
    return true;
  }
  clearOut() { for (const t of ['book', 'who', 'day', 'song', 'play']) this.sql('DELETE FROM ' + t); }

  // 별 줍기: 먼저 닿은 사람의 것이 되도록 서버가 정한다
  async game() { if (this.play === undefined) this.play = await this.ctx.storage.get('play') || null; return this.play && this.play.end > Date.now() && this.play.got.some(g => !g) ? this.play : null; }
  async setGame(p) { this.play = p; await this.ctx.storage.put('play', p); await this.ctx.storage.setAlarm(p.end + 5000); }

  fetch(request) {
    const [client, server] = Object.values(new WebSocketPair()), full = this.ctx.getWebSockets().length >= MAX_PEOPLE + MAX_WAIT + 4;
    if (full) { server.accept(); server.close(4001, 'full'); }
    else { this.ctx.acceptWebSocket(server); server.serializeAttachment({room: new URL(request.url).pathname.slice(6)}); }
    return new Response(null, {status: 101, webSocket: client});
  }

  /* ── 자리와 차례 ── */
  all() { return this.ctx.getWebSockets().map(w => [w, w.deserializeAttachment()]); }
  seated() { return this.all().filter(([, a]) => a?.id && !a.host).length; }
  waiters() { return this.all().filter(([, a]) => a?.wait).sort((p, q) => p[1].wait - q[1].wait); }
  tellWaiters() { this.waiters().forEach(([w], i) => { try { w.send(JSON.stringify({t: 'wait', v: 3, n: i + 1, max: MAX_PEOPLE})); } catch (e) {} }); }
  tellHost(message) { const text = JSON.stringify(message); for (const [w, a] of this.all()) if (a?.id && a.host) try { w.send(text); } catch (e) {} }
  async seat(ws, room, me) {
    ws.serializeAttachment({room, ...me}); const g = await this.game();
    try { ws.send(JSON.stringify({t: 'all', v: 3, play: g && {at: g.at, got: g.got, left: g.end - Date.now()}, id: me.id, host: me.host, list: this.others(ws).map(([, {room, ...p}]) => p)})); } catch (e) {}
    this.tell(ws, {t: 'in', ...me});
  }
  async nextIn() { for (const [w, a] of this.waiters()) { if (this.seated() >= MAX_PEOPLE) break; await this.seat(w, a.room, a.next); } this.tellWaiters(); }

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
      const me = {id: crypto.randomUUID().slice(0, 8), host: host ? 1 : 0, me: cleanMe(m.me), name: politeName(m.name), at: null}, was = ws.deserializeAttachment();
      if (was.id || was.wait) return;
      if (host || (this.seated() < MAX_PEOPLE && !this.waiters().length)) return this.seat(ws, a.room, me);
      if (this.waiters().length >= MAX_WAIT) return ws.close(4001, 'full');
      this.turn = Math.max(Date.now(), (this.turn || 0) + 1); ws.serializeAttachment({room: a.room, wait: this.turn, next: me}); this.tellWaiters();
      return;
    }
    if (m.t === 'at') { a.at = cleanAt(m.at); ws.serializeAttachment(a); this.tell(ws, {t: 'at', id: a.id, at: a.at}); }
    else if (m.t === 'me') { a.me = cleanMe(m.me); a.name = politeName(m.name); ws.serializeAttachment(a); this.tell(ws, {t: 'me', id: a.id, me: a.me, name: a.name}); }
    else if (m.t === 'wave') this.tell(ws, {t: 'wave', id: a.id});
    else if (m.t === 'say') { const text = cleanSay(m.text); if (text) { if (rude(text)) ws.send(JSON.stringify({t: 'rude'})); else this.tell(ws, {t: 'say', id: a.id, text}); } }
    else if (m.t === 'move' && MOVES.includes(m.k)) this.tell(ws, {t: 'move', id: a.id, k: m.k});
    else if (m.t === 'lamp' && a.at?.[0] === 0) this.tell(ws, {t: 'lamp', id: a.id, x: a.at[1], z: a.at[2]});
    else if (m.t === 'snap') this.tell(ws, {t: 'snap', id: a.id});
    else if (m.t === 'play' && Array.isArray(m.at) && m.at.length === STARS) {
      if (await this.game()) return;
      const p = {at: m.at.map(q => [num(q?.[0], 12), num(q?.[1], 12)]), got: Array(STARS).fill(0), end: Date.now() + GAME_MS}; await this.setGame(p);
      const out = {t: 'play', id: a.id, at: p.at, got: p.got, left: GAME_MS}; ws.send(JSON.stringify(out)); this.tell(ws, out);
    } else if (m.t === 'got') {
      const g = await this.game(), i = m.i, at = a.at; if (!g || !Number.isInteger(i) || !g.at[i] || g.got[i] || at?.[0] !== 0 || Math.hypot(at[1] - g.at[i][0], at[2] - g.at[i][1]) > 1.5) return;
      g.got[i] = a.id; await this.setGame(g); const out = {t: 'got', id: a.id, i}; ws.send(JSON.stringify(out)); this.tell(ws, out);
    }
    else if (m.t === 'feed') this.tell(ws, {t: 'feed', id: a.id, x: num(m.x, 12), z: num(m.z, 12)});
    else if (m.t === 'garden' && a.host && /^[\w-]+$/.test(m.code)) this.tell(ws, {t: 'garden', code: m.code}, true);
  }

  async gone(ws) {
    const a = ws.deserializeAttachment(); if (!a?.id && !a?.wait) return;
    ws.serializeAttachment({room: a.room}); if (a.id) this.tell(ws, {t: 'out', id: a.id}); await this.nextIn();
  }
  async webSocketClose(ws, code) { await this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} }
  async webSocketError(ws) { await this.gone(ws); }
}
