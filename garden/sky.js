/* 하늘: 서울의 해와 달, 실제 별자리, 은하수, 별똥별, 오로라. yard.js가 부른다. 정원에서는 창밖(+z)이 남쪽, +x가 동쪽이다 */
(function () {
const RAD = Math.PI / 180, LAT = 37.57 * RAD, LON = 126.98, sin = Math.sin, cos = Math.cos;
const days = (t) => t / 864e5 - 10957.5, star = (ra, dec) => [cos(dec) * cos(ra), cos(dec) * sin(ra), sin(dec)];
const sidereal = (d) => ((280.46062 + 360.98564737 * d + LON) % 360) * RAD;
// 적도 좌표를 정원 좌표로. 동쪽 +x, 위 +y, 남쪽 +z
const turn = (d) => { const s = sidereal(d), a = sin(LAT), b = cos(LAT), c = cos(s), e = sin(s); return [[-e, c, 0], [b * c, b * e, a], [a * c, a * e, -b]]; }, put = (M, v) => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const tilt = (d) => (23.439 - 3.6e-7 * d) * RAD, ecl = (lon, lat, e) => { const x = cos(lat) * cos(lon), y = cos(lat) * sin(lon), z = sin(lat); return [x, y * cos(e) - z * sin(e), y * sin(e) + z * cos(e)]; };
function sunAt(d) { const g = (357.529 + 0.98560028 * d) * RAD; return ecl((280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g)) * RAD, 0, tilt(d)); }
function moonAt(d) {
  const L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD, E = (297.85 + 12.190749 * d) * RAD, S = (357.529 + 0.98560028 * d) * RAD;
  return ecl((L + 6.289 * sin(M) + 1.274 * sin(2 * E - M) + 0.658 * sin(2 * E) + 0.214 * sin(2 * M) - 0.186 * sin(S) - 0.114 * sin(2 * F)) * RAD, (5.128 * sin(F) + 0.281 * sin(M + F) + 0.278 * sin(M - F) + 0.173 * sin(2 * E - F)) * RAD, tilt(d));
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// 그 시각 서울의 하늘: 해와 달의 방향, 높이(도), 달이 찬 정도
function at(t) {
  const d = days(t), M = turn(d), sEq = sunAt(d), mEq = moonAt(d), sun = put(M, sEq), moon = put(M, mEq); moon[1] -= 0.0166 * cos(Math.asin(moon[1])); const k = Math.hypot(...moon); for (let i = 0; i < 3; i++) moon[i] /= k;
  const lit = (1 - dot(sEq, mEq)) / 2, later = (1 - dot(sunAt(d + 0.2), moonAt(d + 0.2))) / 2; return { turn: M, sun, moon, lit, wax: later > lit, sunH: Math.asin(sun[1]) / RAD, moonH: Math.asin(moon[1]) / RAD };
}
const phase = (q) => q.lit < 0.03 ? "그믐 무렵의 달" : q.lit > 0.97 ? "보름달" : q.lit < 0.4 ? (q.wax ? "초승달" : "그믐달") : q.lit < 0.62 ? (q.wax ? "상현달" : "하현달") : q.wax ? "차오르는 달" : "기우는 달";
// 유성우가 많은 날 [월, 일, 앞뒤 며칠, 복사점 적경(도), 적위]
const SHOWERS = [[1, 3.8, 1.2, 230, 49], [4, 22.5, 1.5, 272, 34], [5, 6, 3, 338, -1], [8, 12.8, 3, 48, 58], [10, 21.5, 3, 95, 16], [11, 17.5, 1.5, 153, 22], [12, 14, 2, 112, 33]];
function shower(t) { const q = new Date(t + 324e5), y = q.getUTCFullYear(); for (const [m, d, w, ra, dec] of SHOWERS) { const off = Math.abs(t + 324e5 - Date.UTC(y, m - 1, 1) - (d - 1) * 864e5) / 864e5; if (off < w) return { k: 1 - off / w, at: star(ra * RAD, dec * RAD) }; } return null; }
// 오로라가 뜨는 밤은 날짜로 정한다. 네댓새에 하루쯤, 봄가을에 조금 더 잦다. 몇 시부터 얼마나 머물지도 날마다 다르다
const luck = (n, k) => { const x = sin(n * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
function aurora(t) {
  const l = t + 324e5 - 432e5, n = Math.floor(l / 864e5), h = l / 36e5 % 24 + 12, m = new Date(l).getUTCMonth(), p = [2, 3, 8, 9].includes(m) ? 0.34 : 0.22; if (luck(n, 1) > p) return 0;
  const from = 20.5 + luck(n, 2) * 3, len = 1.4 + luck(n, 3) * 1.8, x = (h - from) / len; return x <= 0 || x >= 1 ? 0 : Math.min(1, x * 6, (1 - x) * 5) * (0.65 + 0.35 * luck(n, 4));
}
// 밝은 별 [적경(시), 적위(도), 등급, 색온도 느낌(-1 푸름 ~ 1 붉음)]
const BRIGHT = [[6.752, -16.72, -1.46, -0.5], [6.399, -52.7, -0.74, 0], [14.261, 19.18, -0.05, 0.7], [18.616, 38.78, 0.03, -0.5], [5.278, 46, 0.08, 0.3], [5.242, -8.2, 0.13, -0.8], [7.655, 5.22, 0.34, 0.1], [5.919, 7.41, 0.5, 1], [19.846, 8.87, 0.77, -0.2], [4.599, 16.51, 0.85, 0.9], [16.49, -26.43, 1, 1], [13.42, -11.16, 1, -0.8], [7.755, 28.03, 1.14, 0.6], [22.961, -29.62, 1.16, -0.3], [20.69, 45.28, 1.25, -0.4], [10.139, 11.97, 1.35, -0.6], [6.977, -28.97, 1.5, -0.8], [7.577, 31.89, 1.58, -0.3], [17.56, -37.1, 1.62, -0.8], [5.418, 6.35, 1.64, -0.8], [5.438, 28.61, 1.65, -0.6], [5.604, -1.2, 1.69, -0.9], [5.679, -1.94, 1.77, -0.9], [5.533, -0.3, 2.23, -0.9], [5.796, -9.67, 2.09, -0.8], [5.585, 9.93, 3.3, -0.8], [12.9, 55.96, 1.77, -0.2], [11.062, 61.75, 1.79, 0.6], [13.792, 49.31, 1.86, -0.7], [13.399, 54.93, 2.23, -0.1], [11.031, 56.38, 2.37, -0.1], [11.897, 53.69, 2.44, 0], [12.257, 57.03, 3.31, 0], [2.53, 89.26, 1.98, 0.2], [14.845, 74.16, 2.08, 0.8], [0.675, 56.54, 2.23, 0.6], [0.153, 59.15, 2.27, 0.1], [0.945, 60.72, 2.47, -0.8], [1.43, 60.24, 2.68, 0], [1.907, 63.67, 3.38, -0.7], [3.405, 49.86, 1.8, 0.2], [3.136, 40.96, 2.12, -0.6], [0.14, 29.09, 2.06, -0.7], [1.162, 35.62, 2.05, 0.9], [2.065, 42.33, 2.17, 0.6], [23.079, 15.21, 2.49, -0.6], [23.063, 28.08, 2.42, 0.9], [0.22, 15.18, 2.83, -0.8], [21.736, 9.88, 2.39, 0.8], [2.12, 23.46, 2, 0.6], [0.726, -17.99, 2.04, 0.5], [3.791, 24.1, 2.87, -0.7], [3.764, 24.3, 3.7, -0.7], [3.772, 24.37, 3.87, -0.7], [3.753, 24.11, 3.7, -0.7], [3.82, 24.05, 3.62, -0.7], [4.477, 15.87, 3.4, 0], [4.329, 15.63, 3.65, 0.5], [4.476, 19.18, 3.53, 0.5], [5.627, 21.14, 3, -0.7], [5.992, 44.95, 1.9, -0.1], [5.995, 37.21, 2.62, -0.2], [4.95, 33.17, 2.69, 0.6], [6.378, -17.96, 1.98, -0.9], [7.14, -26.39, 1.84, 0.2], [7.402, -29.3, 2.45, -0.8], [7.453, 8.29, 2.9, -0.7], [6.629, 16.4, 1.93, 0], [6.732, 25.13, 2.98, 0.4], [6.383, 22.51, 2.87, 0.9], [7.068, 20.57, 3.8, 0.2], [5.545, -17.82, 2.58, 0.1], [5.471, -20.76, 2.84, 0.3], [9.46, -8.66, 1.98, 0.7], [11.818, 14.57, 2.14, -0.2], [10.333, 19.84, 2, 0.6], [11.235, 20.52, 2.56, -0.2], [9.764, 23.77, 2.98, 0.3], [12.264, -17.54, 2.59, -0.5], [12.573, -23.4, 2.65, 0.3], [12.498, -16.52, 2.95, -0.4], [14.75, 27.07, 2.4, 0.5], [15.578, 26.71, 2.23, -0.3], [16.006, -22.62, 2.32, -0.8], [16.091, -19.81, 2.62, -0.8], [17.622, -43, 1.87, 0.1], [16.836, -34.29, 2.29, 0.6], [17.708, -39.03, 2.4, -0.8], [17.582, 12.56, 2.07, -0.2], [18.403, -34.38, 1.85, -0.5], [18.921, -26.3, 2.05, -0.7], [18.35, -29.83, 2.7, 0.7], [18.466, -25.42, 2.81, 0.6], [19.043, -29.88, 2.59, -0.2], [20.371, 40.26, 2.2, 0.2], [19.75, 45.13, 2.87, -0.5], [20.77, 33.97, 2.48, 0.5], [19.512, 27.96, 3.1, 0.5], [19.771, 10.61, 2.72, 0.7], [18.746, 37.6, 4, 0], [18.983, 32.69, 3.24, -0.5], [18.835, 33.36, 3.45, -0.5], [21.31, 62.59, 2.51, 0], [17.943, 51.49, 2.24, 0.8], [21.526, -5.57, 2.91, 0.3], [20.35, -14.78, 3.05, 0.5], [21.784, -16.13, 2.81, 0]];

const FRAG = `uniform vec3 top, low, glow, sunV, sunC, moonV, mx, my, mA, mB; uniform vec4 disc; uniform float star, now, gray, lin, veil, mT, slow; uniform mat3 eq; varying vec3 d;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float stars(vec2 p, float some, float r) { vec2 i = floor(p), f = fract(p); vec3 k = h3(i + 57.0), m = h3(i + 211.0); return step(k.z, some) * smoothstep(r, r * 0.25, length(f - 0.2 - 0.6 * k.xy)) * (0.25 + 0.75 * m.x * m.x) * (0.8 + 0.2 * sin(now * (0.7 + 1.6 * m.y) + m.z * 6.28)); }
float spot(vec2 p, float x, float y, float r) { p -= vec2(x, y); return exp(-dot(p, p) / (r * r)); }
vec3 curtain(vec2 a, float y, float id) { float q = 0.022 * sin(y * 6.0 + slow * 0.07 + id * 2.0) + 0.008 * sin(y * 15.0 - slow * 0.11); a = vec2(a.x * cos(q) - a.y * sin(q), a.x * sin(q) + a.y * cos(q)); float w = n(a * 1.7 + id * 7.0 + slow * 0.013), b = 0.13 + 0.15 * id + 0.24 * w + 0.05 * sin(atan(a.y, a.x) * 5.0 + slow * 0.05 + id * 2.0), e = y - b; if (e < -0.06) return vec3(0.0); float f = n(a * 5.0 + w * 3.0 - slow * 0.03 + id * 13.0), r = 0.5 + 0.5 * n(vec2(atan(a.y, a.x) * 42.0 + f * 9.0, slow * 0.16 + id * 5.0)), t = 0.13 + 0.16 * f; float v = smoothstep(-0.06, 0.05, e) * exp(-max(e, 0.0) / t) * smoothstep(0.18, 0.8, f) * r; return v * mix(mix(vec3(0.16, 1.0, 0.52), vec3(0.14, 0.72, 0.86), smoothstep(0.03, 0.17, e)), vec3(0.62, 0.28, 0.9), smoothstep(0.12, 0.42, e)) + vec3(0.9, 0.25, 0.5) * v * 0.3 * smoothstep(0.03, 0.0, abs(e)); }
void main() {
  vec3 v = normalize(d); float y = max(v.y, 0.0), clear = 1.0 - gray; vec3 c = mix(low, top, pow(smoothstep(0.0, 0.62, y), 0.72));
  vec2 p = v.xz / (v.y + 0.25) * 2.2 + now * 0.006; float cl = n(p) * 0.55 + n(p * 2.1) * 0.3 + n(p * 4.3) * 0.15, cloud = smoothstep(0.52 - 0.3 * gray, 0.8 - 0.15 * gray, cl) * smoothstep(0.03, 0.2, y), s = max(dot(v, sunV), 0.0);
  c += glow * clear * (0.55 * pow(s, 5.0) * (1.0 - 0.6 * y) + 0.3 * pow(s, 40.0)) * (1.0 - 0.5 * c);
  c = mix(c, mix(mix(low, vec3(1.0), 0.5), sunC * 1.05, 0.55 * pow(s, 6.0)), cloud * (1.0 - star) * 0.75);
  if (disc.x > 0.0) { float k = clear * (1.0 - 0.72 * cloud) * disc.x; c += (1.0 - clamp(c, 0.0, 1.0)) * mix(sunC, vec3(1.0, 0.95, 0.84), 0.35) * k * (0.62 * pow(s, 1500.0) + 0.4 * pow(s, 260.0) + 0.24 * pow(s, 34.0)); c = mix(c, sunC * 1.12, smoothstep(0.99974, 0.99984, s) * k); }
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.95, 0.99, 1.03), gray * 0.85) * (1.0 - 0.1 * gray);
  float m = dot(v, moonV), hide = 1.0;
  if (star > 0.01) {
    vec3 e = eq * v, a = abs(e); vec2 q = a.x > a.y && a.x > a.z ? e.yz / e.x + 3.0 : a.y > a.z ? e.xz / e.y + 9.0 : e.xy / e.z + 15.0; hide = smoothstep(0.99968, 0.99972, m); hide = 1.0 - hide * step(0.0, disc.y);
    float b = dot(e, vec3(-0.8676, -0.1981, 0.4560)), band = exp(-b * b * 26.0), k = star * clear * hide * smoothstep(0.02, 0.26, y);
    if (band > 0.03) { float u = n(q * 5.0), w = n(q * 13.0 + 4.0); c += k * band * (1.0 - 0.55 * disc.w) * vec3(0.115, 0.125, 0.17) * (0.35 + 1.1 * u) * (1.0 - 0.75 * smoothstep(0.45, 0.8, w) * smoothstep(0.34, 0.0, abs(b) * 2.2)) * (0.75 + 0.5 * dot(e, vec3(-0.055, -0.873, -0.484))); }
    c += k * (stars(q * 27.0, 0.17, 0.05) * vec3(1.0, 0.97, 0.9) + stars(q * 58.0 + 31.0, 0.16 + 0.34 * band, 0.07) * vec3(0.5, 0.56, 0.68) * (1.0 - 0.5 * disc.w));
    c += star * clear * cloud * disc.w * vec3(0.05, 0.06, 0.075) * (1.0 + 5.0 * pow(max(m, 0.0), 30.0));
  }
  if (disc.y > 0.0 && m > 0.0) {
    float fade = clear * (1.0 - 0.6 * cloud); c += vec3(0.66, 0.74, 0.92) * disc.z * fade * (0.26 * pow(m, 1100.0) + 0.15 * pow(m, 150.0) + 0.06 * pow(m, 14.0));
    vec2 o = vec2(dot(v, mx), dot(v, my)) / 0.0245; float r = dot(o, o);
    if (r < 1.2) { float z = sqrt(max(0.0, 1.0 - r)), lit = smoothstep(-0.05, 0.16, dot(mx * o.x + my * o.y - moonV * z, sunV)), edge = smoothstep(1.06, 0.92, r);
      float sea = spot(o, -0.3, 0.42, 0.33) + spot(o, 0.18, 0.4, 0.2) + spot(o, 0.36, 0.13, 0.24) + 0.8 * spot(o, 0.72, 0.28, 0.12) + 0.9 * spot(o, -0.62, 0.08, 0.32) + 0.7 * spot(o, -0.2, -0.3, 0.24) + 0.7 * spot(o, -0.5, -0.38, 0.14) + 0.7 * spot(o, 0.62, -0.08, 0.17) + 0.6 * spot(o, 0.47, -0.22, 0.13) + 0.4 * spot(o, 0.0, 0.72, 0.16);
      float face = 0.98 - 0.42 * min(sea, 1.0) + 0.13 * (n(o * 9.0 + 3.0) - 0.5) + 0.2 * spot(o, -0.12, -0.72, 0.1) + 0.08 * spot(o, -0.34, 0.16, 0.07); vec3 full = mix(vec3(1.0, 0.97, 0.9), vec3(1.0, 0.76, 0.5), smoothstep(0.3, 0.02, moonV.y)) * face * (0.8 + 0.2 * z);
      c = mix(c, mix(c + full * lit * disc.y * 0.6, mix(low, top, 0.7) + vec3(0.05, 0.06, 0.08) * face * (1.0 - lit) + full * lit * 0.9, star), edge * fade); }
  }
  if (veil > 0.003) { vec2 a = normalize(v.xz + 1e-5); c += veil * clear * hide * 0.82 * (curtain(a, v.y, 0.0) + 0.75 * curtain(a, v.y, 1.0) + 0.5 * curtain(a, v.y, 2.0)) + veil * clear * vec3(0.01, 0.075, 0.05) * smoothstep(0.0, 0.2, y) * (1.0 - y); }
  if (mT >= 0.0) { vec3 o = normalize(cross(mA, mB)), t = cross(o, mA); float g = atan(dot(v, t), dot(v, mA)), len = acos(clamp(dot(mA, mB), -1.0, 1.0)), head = len * mT * 1.15, tail = (head - g) / (len * 0.62), w = 0.0009 + 0.0011 * (1.0 - clamp(tail, 0.0, 1.0)); if (tail > -0.01 && tail < 1.0) c += clear * (1.0 - 0.7 * cloud) * exp(-dot(v, o) * dot(v, o) / (w * w)) * pow(1.0 - max(tail, 0.0), 2.2) * smoothstep(1.0, 0.72, mT) * smoothstep(0.0, 0.12, mT) * mix(vec3(0.62, 0.9, 1.0), vec3(1.25, 1.2, 1.1), exp(-max(tail, 0.0) * 9.0)) * 1.25; }
  c += (h(gl_FragCoord.xy * 0.37) - 0.5) / 255.0; gl_FragColor = vec4(mix(c, pow(max(c, 0.0), vec3(2.2)) * 1.1, lin), 1.0);
}`;

function make({ T3, V, U, lin, dot: dotTex }) {
  const u = { top: { value: V(0, 0, 0) }, low: { value: V(0, 0, 0) }, glow: { value: V(0, 0, 0) }, star: { value: 0 }, gray: { value: 0 }, lin, now: U.now, slow: { value: 0 }, sunV: { value: V(0, 1, 0) }, sunC: { value: V(1, 1, 1) }, moonV: { value: V(0, -1, 0) }, mx: { value: V(1, 0, 0) }, my: { value: V(0, 1, 0) }, disc: { value: new T3.Vector4(0, 0, 0, 0) }, veil: { value: 0 }, eq: { value: new T3.Matrix3() }, mA: { value: V(0, 1, 0) }, mB: { value: V(1, 0, 0) }, mT: { value: -1 } };
  const VERT = "gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);", dome = new T3.Mesh(new T3.SphereGeometry(100, 32, 16), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: u, vertexShader: "varying vec3 d; void main() { d = position; " + VERT + " gl_Position.z = gl_Position.w * 0.99999; }", fragmentShader: FRAG })); dome.frustumCulled = false; dome.renderOrder = 10;
  // 밝은 별은 실제 자리에 점으로 찍는다
  const P = [], K = []; for (const [ra, dec, mag, hue] of BRIGHT) { const q = star(ra * 15 * RAD, dec * RAD); P.push(q[0] * 90, q[1] * 90, q[2] * 90); K.push(Math.pow(10, -0.2 * mag), hue); } const geo = new T3.BufferGeometry(); geo.setAttribute("position", new T3.Float32BufferAttribute(P, 3)); geo.setAttribute("aK", new T3.Float32BufferAttribute(K, 2));
  const px = { value: 1 }, known = new T3.Points(geo, new T3.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: T3.AdditiveBlending, uniforms: { star: u.star, gray: u.gray, now: U.now, moonV: u.moonV, lin, px }, vertexShader: "attribute vec2 aK; uniform float star, gray, now, px; uniform vec3 moonV; varying vec4 c; void main() { vec3 w = mat3(modelMatrix) * position / 90.0; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * w * 90.0, 1.0); gl_Position.z = gl_Position.w * 0.99998; float low = smoothstep(0.0, 0.22, w.y), t = 1.0 - (0.28 - 0.18 * low) * (0.5 + 0.5 * sin(now * (2.2 + fract(aK.x * 91.0) * 2.5) + aK.x * 400.0)); c = vec4(aK.y > 0.0 ? mix(vec3(1.0, 0.97, 0.92), vec3(1.0, 0.72, 0.46), aK.y) : mix(vec3(1.0, 0.97, 0.92), vec3(0.68, 0.82, 1.0), -aK.y), min(1.0, 0.42 + aK.x) * t * star * (1.0 - gray) * low * step(dot(w, moonV), 0.99968)); gl_PointSize = px * (3.6 + 6.4 * min(1.5, aK.x)); }", fragmentShader: "uniform float lin; varying vec4 c; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p), a = (exp(-r * 9.0) + 0.16 * exp(-r * 2.4)) * smoothstep(1.0, 0.5, r) * c.a; vec3 q = c.rgb; gl_FragColor = vec4(mix(q, q * q, lin) * a, a); }" })); known.frustumCulled = false; known.renderOrder = -21; known.visible = false;
  const group = new T3.Group(); group.add(dome, known); const m4 = new T3.Matrix4(); let Q = null, next = 0, meteor = null, wait = 14, T = 0;
  const S = { group, u, dome, known, px, get now() { return Q; }, get meteor() { return !!meteor; }, get aurora() { return u.veil.value; },
    // 시각이 바뀔 때마다 해와 달, 별자리를 옮긴다
    place(t) {
      Q = at(T = t); const M = Q.turn, a = u.moonV.value.set(...Q.moon); u.sunV.value.set(...Q.sun); u.eq.value.set(M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]);
      known.matrixAutoUpdate = false; known.matrix.copy(m4.set(M[0][0], M[0][1], M[0][2], 0, M[1][0], M[1][1], M[1][2], 0, M[2][0], M[2][1], M[2][2], 0, 0, 0, 0, 1)); known.matrixWorldNeedsUpdate = true;
      const pole = V(...put(M, [0, 0, 1])); u.mx.value.crossVectors(a, pole).normalize(); u.my.value.crossVectors(u.mx.value, a).normalize(); return Q;
    },
    // 밝기: 낮에는 해, 밤에는 달빛과 별
    tone(star, sunC) { u.star.value = star; known.visible = star > 0.02; u.sunC.value.copy(sunC); const h = Q.sunH, up = Math.max(0, Math.min(1, (Q.moonH + 1.5) / 4)), dark = Math.max(0, Math.min(1, (-h - 1) / 8)); u.disc.value.set(h > -1.5 ? 1 : 0, up * (0.3 + 0.7 * dark), up * dark * Q.lit, up * Q.lit * star); },
    // 별똥별: 카메라가 보는 쪽 하늘을 가끔 스친다. 유성우가 내리는 밤에는 훨씬 잦다
    frame(now, dt, calm, look, o) {
      u.slow.value = calm ? 40 : now % 7200; const clear = u.star.value > 0.6 && u.gray.value < 0.45; const want = clear ? Math.max(0, 1 - u.gray.value * 2.2) * (o.always ? 1 : aurora(T) * (1 - 0.55 * u.disc.value.w)) : 0; u.veil.value += (want - u.veil.value) * (calm || next === 0 ? 1 : 1 - Math.exp(-dt * 0.35)); next = 1; if (u.veil.value < 0.003 && !want) u.veil.value = 0;
      if (meteor) { meteor.t += dt / meteor.len; if (meteor.t >= 1) { meteor = null; u.mT.value = -1; } else u.mT.value = meteor.t; return; } if (calm || !clear) return; wait -= dt; if (wait > 0) return; S.shoot(look);
    },
    shoot(look) {
      const sh = shower(T), rush = sh && put(Q.turn, sh.at)[1] > -0.1 ? sh.k : 0; wait = (38 + Math.random() * 75) / (1 + 4 * rush); const az = Math.atan2(look.x, look.z) + (Math.random() - 0.5) * 1.1, el = 0.36 + Math.random() * 0.42, A = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), side = V(Math.cos(az), 0, -Math.sin(az)); let to = side.multiplyScalar(Math.random() < 0.5 ? -1 : 1).add(V(0, -0.25 - Math.random() * 0.6, 0));
      if (rush && Math.random() < 0.8) { const q = V(...put(Q.turn, sh.at)); to = A.clone().sub(q); to.addScaledVector(A, -to.dot(A)); if (to.length() < 0.15) to = side; } u.mA.value.copy(A); u.mB.value.copy(A).addScaledVector(to.normalize(), 0.24 + Math.random() * 0.3).normalize(); meteor = { t: 0, len: 0.75 + Math.random() * 0.6 }; u.mT.value = 0;
    } };
  return S;
}
window.SKYLORE = { at, phase, aurora, shower, make };
})();
