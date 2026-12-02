import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const restingAngle = 2.4;
const turnDuration = 24_000;

export async function mountCarScene(host: HTMLElement, modelUrl: string) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(url => {
    if (url.startsWith('blob:') || url.startsWith('data:') || url.endsWith('.fbx')) return url;
    const name = url.split(/[\\/]/).pop()?.toLowerCase();
    const file = name === 'rims.png' ? 'Rims.png' : name === 'bezymyanny (1).png' ? 'Bezymyanny_(1).png' : name;
    return '/local-car/' + file;
  });
  let car: THREE.Group;
  try {
    const textures = new Promise<void>(resolve => { manager.onLoad = resolve; });
    [car] = await Promise.all([new FBXLoader(manager).loadAsync(modelUrl), textures]);
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const rig = new THREE.Group();
  scene.add(rig);
  rig.position.set(.2, -.28, 0);
  const bounds = new THREE.Box3();
  car.updateMatrixWorld(true);
  car.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    if (/_col(?:col|shadow)?mesh|_dam/i.test(object.name)) {
      object.visible = false;
      return;
    }
    const box = new THREE.Box3().setFromObject(object);
    bounds.union(box);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!(material instanceof THREE.MeshPhongMaterial)) continue;
      if (/glass/i.test(material.name)) continue;
      material.alphaMap = null;
      material.transparent = false;
      if (/front light/i.test(material.name)) {
        material.emissive.set(0xd9f4ff);
        material.emissiveIntensity = 4;
      }
    }
  });
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 8.6 / Math.max(size.x, size.z);
  car.scale.multiplyScalar(scale);
  car.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z).multiplyScalar(scale));
  rig.add(car);

  scene.add(new THREE.HemisphereLight(0xb6c4ee, 0x7771e5, .42));
  const fill = new THREE.DirectionalLight(0xc5cfff, .34);
  fill.position.set(-4, 5, 4);
  scene.add(fill);
  const underlight = new THREE.DirectionalLight(0x7061ff, 2.6);
  underlight.position.set(-1, -3, 5);
  scene.add(underlight);
  const rim = new THREE.DirectionalLight(0x758aff, .95);
  rim.position.set(4, -1, -4);
  scene.add(rim);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let visible = true;
  let arrived = false;
  let lastFrame: number | undefined;
  let rotation = 0;

  function draw(now: number) {
    frame = 0;
    if (reducedMotion.matches) {
      rotation = 0;
      lastFrame = undefined;
    } else if (arrived) {
      rotation = (rotation + (now - (lastFrame ?? now)) * Math.PI * 2 / turnDuration) % (Math.PI * 2);
      lastFrame = now;
    }
    rig.rotation.y = restingAngle + rotation;
    renderer.render(scene, camera);
    if (arrived && !reducedMotion.matches) schedule();
  }

  function schedule() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.position.set(0, 2.2, Math.max(8.3, 10.4 / camera.aspect));
    camera.lookAt(0, .12, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    schedule();
  }

  function finishArrival() {
    arrived = true;
    schedule();
  }

  function updateMotion() {
    if (!reducedMotion.matches) arrived = true;
    schedule();
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(host);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = undefined;
    } else schedule();
  });
  visibility.observe(host);
  renderer.domElement.addEventListener('animationend', finishArrival, { once: true });
  reducedMotion.addEventListener('change', updateMotion);
  resize();
  return () => {
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    visibility.disconnect();
    renderer.domElement.removeEventListener('animationend', finishArrival);
    reducedMotion.removeEventListener('change', updateMotion);
    const disposed = new Set<THREE.Material | THREE.Texture | THREE.BufferGeometry>();
    car.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      disposed.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        disposed.add(material);
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) disposed.add(value);
        }
      }
    });
    for (const resource of disposed) resource.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
