import * as THREE from 'three';
import { loadModel } from './loader.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x2a453c, 0.012);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 1.85, 6.2);
camera.lookAt(0, 0.8, -10);

// Ánh sáng tự nhiên
scene.add(new THREE.HemisphereLight(0xdff5ec, 0x1d3129, 1.1));
const sun = new THREE.DirectionalLight(0xfff4dd, 1.8);
sun.position.set(12, 24, 10);
scene.add(sun);

const texLoader = new THREE.TextureLoader();

// 1. Nền Panorama rừng núi đá vôi (thay file assets/bg_lake.jpg)
const bgTex = texLoader.load('assets/bg_lake.jpg', () => {
  bgTex.colorSpace = THREE.SRGBColorSpace;
});
const backdrop = new THREE.Mesh(
  new THREE.CylinderGeometry(48, 48, 36, 48, 1, true, Math.PI * 0.65, Math.PI * 0.7),
  new THREE.MeshBasicMaterial({ map: bgTex, color: 0xffffff, side: THREE.BackSide })
);
backdrop.position.set(0, 10, -4);
scene.add(backdrop);

// 2. Mặt nước gợn sóng
const waterNormal = texLoader.load('assets/water_normal.jpg', (t) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 8);
});
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100, 32, 32),
  new THREE.MeshStandardMaterial({
    color: 0x1d4b42,
    roughness: 0.18,
    metalness: 0.35,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45)
  })
);
water.rotation.x = -Math.PI / 2;
scene.add(water);

// 3. Bến gỗ tiền cảnh
const woodTex = texLoader.load('assets/wood_dock.jpg');
const dock = new THREE.Mesh(
  new THREE.BoxGeometry(7, 0.25, 3.2),
  new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6b4e37, roughness: 0.85 })
);
dock.position.set(0, 0.4, 5.2);
scene.add(dock);

// 4. Nạp mô hình 3D cá sấu thật (khi bạn thả file assets/models/crocodile.glb vào)
let crocMixer = null;
let crocModel = null;
loadModel('assets/models/crocodile.glb', { scale: 1.4, position: [0, 0.05, -6.5], rotation: [0, Math.PI * 0.4, 0] }).then((res) => {
  if (!res) return;
  crocModel = res.model;
  scene.add(crocModel);
  if (res.animations.length > 0) {
    crocMixer = new THREE.AnimationMixer(crocModel);
    crocMixer.clipAction(res.animations[0]).play();
  }
});

// 5. Logic nút Thả câu / Nâng
const btn = document.getElementById('action-btn');
const statusText = document.getElementById('status-text');
const tensionMarker = document.getElementById('tension-marker');
const tensionText = document.getElementById('tension-text');
const staminaFill = document.getElementById('stamina-fill');
const staminaText = document.getElementById('stamina-text');

let state = 'idle'; // idle | hooked
let tension = 50;
let stamina = 100;

btn.addEventListener('click', () => {
  if (state === 'idle') {
    state = 'hooked';
    stamina = 100;
    tension = 48;
    statusText.textContent = 'Cá đang mắc câu • Cá đang ghì!';
    btn.textContent = 'NÂNG';
  } else {
    tension = Math.min(95, tension + 12);
    stamina = Math.max(0, stamina - 10);
    if (stamina <= 0) {
      state = 'idle';
      statusText.textContent = 'Kéo thành công Boss Cá Sấu 250kg!';
      btn.textContent = 'THẢ CÂU';
    }
  }
});

// Loop render mượt
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  waterNormal.offset.x += dt * 0.03;
  waterNormal.offset.y += dt * 0.015;

  if (crocMixer) crocMixer.update(dt);
  if (crocModel && state === 'hooked') {
    crocModel.position.y = 0.05 + Math.sin(clock.elapsedTime * 8) * 0.12;
  }

  if (state === 'hooked') {
    tension = Math.max(15, tension - dt * 16 + Math.sin(clock.elapsedTime * 4) * 0.4);
  } else {
    tension = 50;
  }

  tensionMarker.style.left = `${tension}%`;
  tensionText.textContent = `Căng ${Math.round(tension)}% • Cong ${Math.round(tension * 0.9)}%`;
  staminaFill.style.width = `${stamina}%`;
  staminaText.textContent = `${Math.round(stamina)}%`;

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
