import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();

/**
 * Tải mô hình .glb có sẵn texture & animation từ assets/models/
 * Nếu chưa có file .glb, trả về null để game không bị lỗi.
 */
export function loadModel(url, { scale = 1, position = [0, 0, 0], rotation = [0, 0, 0] } = {}) {
  return new Promise((resolve) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const model = gltf.scene;
        model.scale.setScalar(scale);
        model.position.set(...position);
        model.rotation.set(...rotation);
        resolve({ model, animations: gltf.animations || [] });
      },
      undefined,
      () => {
        console.warn(`Chưa tìm thấy mô hình: ${url} — đang dùng chế độ chờ.`);
        resolve(null);
      }
    );
  });
}
