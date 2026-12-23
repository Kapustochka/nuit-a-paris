// main.js — сцена, камера от третьего лица, движение героини по настоящему Монмартру
import * as THREE from 'three';
import { loadHeroine, TUNING } from './heroine.js';
import { loadMapData, clearMapCache, toXZ } from './osm.js';
import { CITY, isParis } from './city.js';
import { installLanguage } from './i18n.js';
import { buildParis } from './world.js';
import { loadTerrain } from './terrain.js';
import { createControls } from './controls.js';
import { createMinimap } from './minimap.js';
import { loadStreetProps } from './street-props.js';
import { installWordInspector } from './word-inspector.js';
import { createFrenchAudio } from './french-audio.js';
import { createLesson } from './lesson.js';
import { createFallingStars } from './falling-star.js';
import { createCityAudio } from './city-audio.js';
import { loadPasserby, placePasserby, placeCircularPasserby, passerbyBlocksStep } from './passerby.js';
import { createPainter } from './paint/post.js';
import { createPeople } from './people.js';
import { CAST_3D, LONDON_HOMES, loadWalker } from './people-3d.js';
import { createTalk } from './talk.js';
import { createPassport } from './passport.js';
import { createRain } from './rain.js';
import { createAmbient } from './ambient.js';
import { createEvening } from './evening.js';
import { connectCloud, installCloudPanel } from './cloud.js';

const loading = document.getElementById('loading');
// Доля загруженных файлов: на медленной сети начало занимает десятки секунд, и надпись без движения похожа на зависание
let loaded = 0;
const loadingText = (text) => { loading.dataset.text = text; loading.textContent = loaded ? `${text} ${loaded}%` : text; };
THREE.DefaultLoadingManager.onProgress = (_url, done, total) => {
  if (!loading.isConnected || total < 8) return;
  loaded = Math.max(loaded, Math.min(99, Math.round(done / total * 100)));
  loadingText(loading.dataset.text || loading.textContent);
};
const cloudReady = connectCloud();   // прогресс с сервера, если он есть: запрос идёт, пока грузится город
installLanguage();                   // интерфейс на языке города (i18n.js)
if (!isParis) {                      // та же игра, другой город (city.js)
  document.title = CITY.title;
  document.documentElement.lang = 'en';
  const label = document.querySelector('#bigmap span');
  if (label) label.textContent = label.textContent.replace('Montmartre', CITY.mapName);
}
const streetEl = document.getElementById('street');
const fail = (e) => { loading.textContent = String(e.message || e); throw e; };

const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.25 : 1.5));   // дальше его ведёт quality()
renderer.setSize(innerWidth, innerHeight);
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 4000);

// Кадр как нарисованный: мазки (фильтр Кувахары), контуры тушью, зерно бумаги (paint/post.js).
// В том же проходе — воздух (paint/air.js): дымка, лучи фонарей, сияние Сакре-Кёр.
// С ?plain — обычный кадр без живописи, для сравнения и для очень слабых устройств.
const plainView = new URLSearchParams(location.search).has('plain');
const originalHero = new URLSearchParams(location.search).has('original-hero');
let painter = plainView ? null : createPainter(renderer, { radius: phone ? 2 : 3, heroStyle: originalHero ? 0 : 1, shafts: phone ? 4 : 8, shaftSteps: phone ? 5 : 8, bloom: phone ? 1 : 2, reflect: phone ? 6 : 10 });
painter?.setSize();
// Качество под скорость кадра. Если медленнее ~48 кадров/с — по шагу раз в 1,5 с упрощаем лучи, кисть, свечение и
// отражения, и только потом снижаем разрешение (на ПК не ниже 85 %, на телефоне 75 %): меньшее разрешение мылит
// всю картинку. Разрешение возвращается, когда запас появился.
const MAX_PR = Math.min(devicePixelRatio, phone ? 1.25 : 1.5), MIN_PR = Math.min(MAX_PR, phone ? 0.75 : 0.85);
const frameMs = [];
let pr = MAX_PR, windowT = 0, goodWindows = 0, ceilingPr = Infinity, ceilingUntil = 0, warmup = 6;
function setPr(next) {
  next = Math.round(THREE.MathUtils.clamp(next, MIN_PR, MAX_PR) * 100) / 100;
  if (next === pr) return false;
  pr = next; renderer.setPixelRatio(pr); painter?.setSize(); return true;
}
let lastT = 0;
function quality() {
  const t = performance.now(), dt = lastT ? (t - lastT) / 1000 : 0; lastT = t;     // настоящее время кадра, без ограничения 50 мс
  if (!painter || dt > 1) return;                                    // вкладка была скрыта

  if (warmup > 0) { warmup -= dt; return; }                        // первые секунды — загрузка и сборка шейдеров
  frameMs.push(dt * 1000); windowT += dt;
  if (windowT < 1.5 || frameMs.length < 5) return;                   // окно ~1,5 с
  frameMs.sort((a, b) => a - b);
  const keep = Math.max(4, Math.floor(frameMs.length * 0.9));        // без 10 % самых долгих: разовые рывки не в счёт
  const ms = frameMs.slice(0, keep).reduce((a, b) => a + b, 0) / keep;
  frameMs.length = 0; windowT = 0;
  const now = performance.now();
  if (ms > 21) {                                                     // медленнее ~48 кадров/с
    goodWindows = 0;
    // сначала то, что почти не видно глазу, и только потом — разрешение (оно размывает всю картинку)
    if (painter.shafts > 2) painter.setShafts(2, 4);                 // лучи только у двух ближайших фонарей
    else if (painter.radius > 1) painter.setRadius(1);               // мазки мельче (радиус 2 стоит столько же, сколько 3)
    else if (painter.bloom > 1) painter.setBloom(1);                 // свечение только узкое
    else if (painter.reflect > 0) painter.setReflect(0);             // без отражений в мокрой мостовой
    else if (pr > MIN_PR) { ceilingPr = pr; ceilingUntil = now + 60000; setPr(pr * 0.9); }
  } else if (ms < 17.5 && pr < MAX_PR) {                             // идёт с частотой экрана — пробуем вернуть чёткость
    if (++goodWindows >= 4) {
      goodWindows = 0;
      const limit = now < ceilingUntil ? ceilingPr * 0.99 : MAX_PR;   // на разрешение, где уже тормозило, минуту не лезем
      if (pr * 1.1 <= limit + 1e-3) setPr(pr * 1.1);
    }
  } else goodWindows = 0;
}
// ?fps — счётчик в углу: кадры в секунду, время кадра, треугольники и текущее качество (для замеров на телефоне)
let fpsMeter = null;
if (new URLSearchParams(location.search).has('fps')) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:50;padding:4px 8px;font:12px/1.35 monospace;color:#fff;background:rgba(20,16,40,.72);border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(box);
  let acc = 0, n = 0, worst = 0;
  fpsMeter = (dt) => {
    acc += dt; n++; worst = Math.max(worst, dt);
    if (acc < 1) return;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    box.textContent = `${(n / acc).toFixed(0)} fps  ${(acc / n * 1000).toFixed(1)} ms  max ${(worst * 1000).toFixed(0)} ms\n`
      + `${size.x}×${size.y}` + (painter ? `  brush ${painter.radius}  rays ${painter.shafts}  bloom ${painter.bloom}  refl ${painter.reflect}` : '  plain');
    acc = 0; n = 0; worst = 0;
  };
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  painter?.setSize();
});

const streetProps = loadStreetProps();
// Героиня загружается одновременно с картой и реквизитом, а не после сборки всего города.
const heroineLoad = loadHeroine(scene, 1.65, CITY.heroine).then((heroine) => ({ heroine }), (error) => ({ error }));
const terrainLoad = loadTerrain();
const mapData = await loadMapData(loadingText).catch(fail);
const world = buildParis(scene, renderer, mapData, { terrain: await terrainLoad }, await streetProps);
painter?.setAir(world.air);
const controls = createControls(renderer.domElement);
controls.state.camDist = 3.6;
const minimap = createMinimap(document.getElementById('minimap'), mapData);

loadingText(isParis ? 'Bonsoir…' : 'Good evening…');
const loadedHeroine = await heroineLoad;
if (loadedHeroine.error) fail(loadedHeroine.error);
const heroine = loadedHeroine.heroine;
// Dance key hint and phone button only for a heroine that has dances
if (heroine.actions.dance || heroine.actions.rumba) for (const el of document.querySelectorAll('#btn-dance, .dance-hint')) el.hidden = false;
const [sx, sz] = world.freeSpot(0, 6);
heroine.root.position.set(sx, world.heightAt(sx, sz), sz);
const player = heroine.root.position;
const near = (actor, x, z) => actor && Math.hypot(x - actor.position.x, z - actor.position.z) < 0.75;
// Две прохожие гуляют в разных местах: одна у площади Тертр, другая на смотровой площадке перед Сакре-Кёр.
// (Возможно, потом станут альтернативными героинями.)
const [sacreX, sacreZ] = toXZ(CITY.landmark.lat, CITY.landmark.lon);
// where the second Meshy walker circles: the terrace before Sacré-Cœur, or the Parliament Square green
const CIRCLE_SPOT = isParis ? [sacreX, sacreZ + 60] : [-40, 30];
let walkingPasserby = null, circularPasserby = null, distantRequested = false;
const passersby = [];
const PASSERBY_FAR = 50, frustum = new THREE.Frustum(), frustumMatrix = new THREE.Matrix4(), passerbySphere = new THREE.Sphere();
// Героиня чуть реалистичнее мира вокруг: обычный свет вместо живописного и без мазков (только тонкий контур)
heroine.root.traverse((o) => { o.userData.noPaint = true; o.userData.realistic = true; });
world.lightHeroine(heroine.root, { clarity: !originalHero });
world.paint(scene);                 // прохожие и всё остальное — в живописный свет
let people = null;
const blocked = (x, z) => world.blocked(x, z) || passersby.some((actor) => passerbyBlocksStep(actor, player, x, z)) || !!people?.blocksStep(x, z);
await cloudReady();                  // дальше модули читают прогресс из браузера
const cityAudio = createCityAudio(world.soundSpots);
const rain = createRain(renderer, world, { phone, cityAudio });
const audio = createFrenchAudio({ onActivity: (active) => cityAudio.setDucked(active) });
const lesson = createLesson((key) => inspector.show(key));
installCloudPanel(document.getElementById('notebook'));
const talk = createTalk({ audio, lesson, player });   // разговоры с прохожими (talk.js)
const passport = createPassport(mapData, { audio, lesson, minimap, player });   // «Паспорт Монмартра»
const inspector = installWordInspector(renderer.domElement, scene, camera, world.sky.moonDirection, audio, lesson.inspect, lesson.review);
const stars = createFallingStars(scene, camera, world, inspector, lesson.review);
installStarToggle(stars);
// «Ce soir»: четыре дела на вечер, связывают разговоры, паспорт, звёзды, слова и прогулку (evening.js)
const evening = createEvening({ audio, player, sacre: [sacreX, sacreZ], available: new Set([
  ...(passport.found < passport.places.length ? ['place'] : []),
  ...(stars.enabled !== false ? ['star'] : []),
  ...(document.querySelectorAll('#notebook li').length >= 3 ? ['review'] : []),
  // 'cafe' — когда в игре появится заказ в кафе (cafe.js), он добавит сюда 'cafe' и вызовет deed('cafe')
]) });
// Живые улицы: нарисованные прохожие из кода (people.js). ?no-people — без них, для сравнения.
if (!new URLSearchParams(location.search).has('no-people')) people = createPeople(scene, world, mapData, { count: phone ? 10 : 18, far3d: phone ? 45 : 85, inspector, camera, player, onTalk: (p, raining) => talk.start(p, raining) });
// Мелкая жизнь в воздухе: листья, лепестки, светлячки, пар над кофе, дым из труб. ?no-ambient — без неё.
const ambient = new URLSearchParams(location.search).has('no-ambient') ? null : createAmbient(scene, world, { phone });
loading.remove();
performance.mark('paris-ready');

const debug = new URLSearchParams(location.search).has('debug');
if (debug) addDebugPanel();
window.__game = { evening, ambient, rain, talk, passport, heroine, passersby, get people() { return people; }, world, stars, inspector, mapData, camera, controls, renderer, cityAudio, get painted() { return painter !== null; }, get painter() { return painter; } };

// ── Движение ─────────────────────────────────────────────────
const MAX_WALK = 1.45, MAX_RUN = 3.8, MAX_BACK = 0.95; // м/с
let speed = 0, facing = Math.PI, streetTick = 0, lastStreet = '';
// Камера: плавно догоняет поворот мыши/пальца и героиню (сферические координаты, без «срезания» углов)
let viewYaw = controls.state.camYaw, viewPitch = controls.state.camPitch, viewDist = controls.state.camDist, camHit = Infinity;
const look = new THREE.Vector3(sx, world.heightAt(sx, sz) + 1.4, sz);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const moveDir = new THREE.Vector3(), camTarget = new THREE.Vector3(), want = new THREE.Vector3();
const clock = new THREE.Clock(), shadowCasters = [];
camera.position.set(sx, world.heightAt(sx, sz) + 3, sz + 5);

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const c = controls.update();

  // Направление относительно камеры (той, что видна на экране)
  viewYaw += angDiff(c.camYaw, viewYaw) * (1 - Math.exp(-dt * 24));
  viewPitch += (c.camPitch - viewPitch) * (1 - Math.exp(-dt * 20));
  viewDist += (c.camDist - viewDist) * (1 - Math.exp(-dt * 12));
  const yaw = viewYaw;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  moveDir.set(rx * c.move.x + fx * c.move.y, 0, rz * c.move.x + fz * c.move.y);
  const input = Math.min(1, moveDir.length());

  // Прыжок и удар
  if (c.jump) { heroine.play('jump'); c.jump = false; }
  if (c.punch) { heroine.play('punch'); c.punch = false; }
  if (c.dance) { heroine.play(c.dance); c.dance = null; }
  // Walking stops a dance. During any one-shot move she does not walk: a jump carries her by its own motion
  if (input > 0.05 && heroine.busy && heroine.busy !== 'jump' && heroine.busy !== 'punch') heroine.stop();
  const punching = !!heroine.busy;

  // «Назад» без бега — шаг назад, не поворачиваясь спиной
  const backstep = !c.run && c.move.y < -0.5 && Math.abs(c.move.x) < 0.4;
  let target = input < 0.05 ? 0 : (c.run ? MAX_RUN : MAX_WALK * Math.max(input, 0.6));
  if (backstep) target = -MAX_BACK;
  if (punching) target = 0;

  const p = heroine.root.position;
  if (input > 0.05 && !punching) {
    if (backstep) moveDir.set(fx, 0, fz); else moveDir.normalize();
    const d = angDiff(Math.atan2(moveDir.x, moveDir.z), facing);
    facing += d * (1 - Math.exp(-dt * 12));
    // Крутой разворот — сначала притормаживает, а не описывает широкую дугу
    if (!backstep) target *= 0.45 + 0.55 * Math.max(0, Math.cos(d));
  }
  // Разгон мягкий, остановка быстрее — отпустил клавишу и она стоит
  const rate = Math.abs(target) > Math.abs(speed) && Math.sign(target || 1) === Math.sign(speed || 1) ? 7 : 11;
  speed += (target - speed) * (1 - Math.exp(-dt * rate));
  if (target === 0 && Math.abs(speed) < 0.03) speed = 0;
  heroine.root.rotation.y = facing;

  // Шаг со скольжением вдоль стен
  const stepX = Math.sin(facing) * speed * dt, stepZ = Math.cos(facing) * speed * dt;
  if (!blocked(p.x + stepX, p.z + stepZ)) { p.x += stepX; p.z += stepZ; }
  else {
    // Скользим вдоль стены по более длинной составляющей шага; уткнулась прямо — останавливается
    const tryX = Math.abs(stepX) >= Math.abs(stepZ);
    if (tryX && !blocked(p.x + stepX, p.z)) p.x += stepX;
    else if (!blocked(p.x, p.z + stepZ)) p.z += stepZ;
    else if (!tryX && !blocked(p.x + stepX, p.z)) p.x += stepX;
    else speed *= 0.5;
  }

  // Root motion of a one-shot move (the jump goes forward), along her facing
  const fwd = heroine.rootStep();
  if (fwd) {
    const jx = Math.sin(facing) * fwd, jz = Math.cos(facing) * fwd;
    if (!blocked(p.x + jx, p.z + jz)) { p.x += jx; p.z += jz; }
  }

  p.y = world.heightAt(p.x, p.z);
  heroine.setState(speed < -0.2 ? 'back' : speed < 0.25 ? 'idle' : speed > (MAX_WALK + MAX_RUN) / 2 ? 'run' : 'walk');
  heroine.update(dt, speed);

  // Камера сзади-сверху; если между ней и героиней стена — придвигаем
  // Точка взгляда догоняет героиню: по горизонтали быстро, по высоте мягче (ступеньки не трясут кадр)
  camTarget.set(p.x, p.y + 1.4, p.z);
  const kXZ = 1 - Math.exp(-dt * 16), kY = 1 - Math.exp(-dt * 8);
  if (look.distanceToSquared(camTarget) > 25) look.copy(camTarget);   // телепорт — без пролёта через город
  look.x += (camTarget.x - look.x) * kXZ; look.z += (camTarget.z - look.z) * kXZ; look.y += (camTarget.y - look.y) * kY;
  const cp = Math.cos(viewPitch), sp = Math.sin(viewPitch);
  let hit = viewDist;
  for (let i = 1; i <= 10; i++) {
    const t = (i / 10) * viewDist;
    if (world.inside(look.x + Math.sin(yaw) * cp * t, look.z + Math.cos(yaw) * cp * t)) { hit = Math.max(0.6, t - viewDist / 10 - 0.25); break; }
  }
  // К стене придвигаемся сразу, отъезжаем обратно плавно
  camHit = hit < camHit ? hit : camHit + (hit - camHit) * (1 - Math.exp(-dt * 4));
  const dist = Math.min(camHit, viewDist);
  want.set(look.x + Math.sin(yaw) * cp * dist, 0, look.z + Math.cos(yaw) * cp * dist);
  want.y = Math.max(world.heightAt(want.x, want.z) + 0.45, look.y + sp * dist);   // камера не уходит под склон
  camera.position.copy(want);
  camera.lookAt(look);

  world.update(dt, p.x, p.z, camera);
  if (!distantRequested && Math.hypot(p.x - CIRCLE_SPOT[0], p.z - CIRCLE_SPOT[1]) < 100) {
    distantRequested = true;
    afterFrame(() => addPasserby(true));
  }
  // Две большие Meshy-прохожие (до 314 тыс. треугольников со скелетом) рисовались всегда, даже за спиной и за
  // километр. Теперь — только вблизи и в кадре; вне кадра они стоят на месте и не считают анимацию.
  if (passersby.length) camera.updateMatrixWorld(), frustum.setFromProjectionMatrix(frustumMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const actor of passersby) {
    const near = actor.position.distanceToSquared(camera.position) < PASSERBY_FAR ** 2;
    actor.object.visible = near && frustum.intersectsSphere(passerbySphere.set(actor.position, 1.6));
    if (actor.object.visible) actor.update(dt);
  }
  rain.update(dt);
  people?.update(dt, rain.level);
  talk.update();
  passport.update(dt);
  evening.update(dt);
  ambient?.update(dt, camera, world.air.groundY);
  shadowCasters.length = 0; shadowCasters.push(p);
  for (const actor of passersby) if (actor.object.visible) shadowCasters.push(actor.position);
  if (people) for (const one of people.people) if (one.active) shadowCasters.push(one.root.position);
  world.castShadows(shadowCasters, camera);
  stars.update(dt, p.x, p.z, facing);
  cityAudio.update(dt, p.x, p.z, yaw, heroine.busy !== 'jump');

  // Название улицы
  streetTick -= dt;
  if (streetTick <= 0) {
    streetTick = 0.4;
    const s = world.streetAt(p.x, p.z);
    if (s !== lastStreet) { lastStreet = s; streetEl.textContent = s; streetEl.style.opacity = s ? 1 : 0; }
  }

  minimap.update(p.x, p.z, facing, yaw);
  if (minimap.bigOpen) minimap.drawBig(p.x, p.z, facing);

  quality();
  if (painter) { painter.uniforms.uWet.value = world.look.uWet.value; painter.render(scene, camera); } else renderer.render(scene, camera);
  fpsMeter?.(dt);
  rain.render(camera);                // штрихи дождя поверх картины
});

// Второстепенные модели (после сжатия ~2 МБ) не задерживают вход. Дальняя прохожая нужна только у базилики.
function afterFrame(task) {
  requestAnimationFrame(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(task, { timeout: 2000 });
    else setTimeout(task, 0);
  });
}
async function addPasserby(distant) {
  const asset = await loadPasserby(distant ? 'athletic-walk-in-circle.glb' : 'sporty-walking.glb', distant ? 'Walk In Circle' : 'Walking');
  if (!asset) return;
  const actor = distant
    ? placeCircularPasserby(scene, asset, world, player, (x, z) => near(walkingPasserby, x, z), CIRCLE_SPOT)
    : placePasserby(scene, asset, world, player, (x, z) => near(circularPasserby, x, z), [-6, -4]);
  if (!actor) return;
  if (distant) circularPasserby = actor; else walkingPasserby = actor;
  world.paint(asset.model);
  asset.model.traverse((o) => { if (o.userData.word) inspector.addTarget(o); });
  passersby.push(actor);
}
afterFrame(() => addPasserby(false));   // the Meshy walker: Place du Tertre in Paris, Parliament Square in London
// 3D-прохожие со скелетом (people-3d.js) — в дополнение к нарисованным. Грузятся по одному после первого кадра.
// ?no-3d — без них.
if (people && !new URLSearchParams(location.search).has('no-3d')) afterFrame(async () => {
  for (const one of CAST_3D) {
    try {
      const home = !isParis ? LONDON_HOMES[one.file] : one.sacre ? [sacreX + one.sacre[0], sacreZ + one.sacre[1]] : one.home;
      const owner = people.addModel(await loadWalker(one.file), { woman: one.woman, home, range: one.range });
      if (one.dog) people.addModel(await loadWalker(one.dog), { woman: false, scale: 1.5, owner, word: 'dog' });
    } catch (error) { console.warn('3D-прохожий не загрузился:', one.file, error); }
  }
});

// Галочка «Падающие звёзды»: выбор запоминается в браузере
function installStarToggle(stars) {
  const box = document.querySelector('#star-toggle input');
  const KEY = 'nuit-a-paris:stars-on';
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch { /* нет доступа к хранилищу */ }
  box.checked = on; stars.setEnabled(on);
  box.addEventListener('change', () => {
    stars.setEnabled(box.checked);
    try { localStorage.setItem(KEY, box.checked ? '1' : '0'); } catch { /* не страшно */ }
    box.blur();
  });
}

// ── Отладка (открой игру с ?debug) ──────────────────────────────
async function addDebugPanel() {
  const { default: GUI } = await import('https://cdn.jsdelivr.net/npm/lil-gui@0.19.2/+esm');
  const gui = new GUI({ title: 'Отладка' });
  gui.close();
  const atmosphere = gui.addFolder('Ночное небо');
  atmosphere.add(world.sky.uniforms.uCloudOpacity, 'value', 0, 1, 0.01).name('плотность облаков');
  atmosphere.add(world.sky.uniforms.uStarIntensity, 'value', 0, 1, 0.01).name('яркость звёзд');
  atmosphere.add(world.look.uFogDensity, 'value', 0, 0.02, 0.0001).name('дальняя дымка');
  atmosphere.add(world.look.uWindowsOn, 'value', 0, 1, 0.01).name('горящие окна');
  if (painter) {
    const art = gui.addFolder('Живопись');
    art.add(painter.uniforms.uPaint, 'value', 0, 1, 1).name('мазки');
    art.add(painter.uniforms.uEdges, 'value', 0, 1, 0.05).name('контуры');
    art.add(painter.uniforms.uLine, 'value', 0.5, 3, 0.05).name('толщина линии');
    art.add(painter.uniforms.uHeroLine, 'value', 0.3, 1.2, 0.05).name('контур героини');
    art.add(painter.uniforms.uBloom, 'value', 0, 2, 0.05).name('свечение');
    art.add(painter.uniforms.uPaper, 'value', 0, 3, 0.05).name('бумага');
    art.add(painter.uniforms.uVignette, 'value', 0, 2, 0.05).name('виньетка');
    art.add(painter.uniforms.uMist, 'value', 0, 2, 0.05).name('дымка');
    art.add(painter.uniforms.uReflect, 'value', 0, 2, 0.05).name('отражения');
    art.add(painter.uniforms.uShaft, 'value', 0, 3, 0.05).name('лучи фонарей');
  }
  const arms = gui.addFolder('Руки к телу (°)');
  for (const k of ['idle', 'walk', 'run']) arms.add(TUNING.armIn, k, -20, 30, 0.5);
  arms.add(TUNING, 'armSign', [1, -1]).name('направление');
  const legs = gui.addFolder('Ноги врозь (°)');
  for (const k of ['idle', 'walk', 'run']) legs.add(TUNING.legOut, k, -10, 15, 0.5);
  legs.add(TUNING, 'legSign', [1, -1]).name('направление');
  gui.add(TUNING, 'walkSpeed', 0.6, 2.5, 0.05).name('темп шага');
  gui.add(TUNING, 'runSpeed', 2, 6, 0.05).name('темп бега');
  gui.add(TUNING, 'backSpeed', 0.4, 2, 0.05).name('темп шага назад');
  gui.add({ copy: () => navigator.clipboard?.writeText(JSON.stringify(TUNING)) }, 'copy').name('скопировать настройки');
  gui.add({ save: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(mapData)], { type: 'application/json' }));
    a.download = 'montmartre.json'; a.click();
  } }, 'save').name('сохранить карту в файл');
  gui.add({ reload: () => { clearMapCache(); location.reload(); } }, 'reload').name('перекачать карту');
}
