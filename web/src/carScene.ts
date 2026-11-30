import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const clamp = (value: number) => THREE.MathUtils.clamp(value, 0, 1);
const phase = (progress: number, from: number, to: number) => clamp((progress - from) / (to - from));
const smooth = (value: number) => value * value * (3 - 2 * value);

export async function mountCarScene(host: HTMLElement, track: HTMLElement, onReady: () => void) {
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
    car = await new FBXLoader(manager).loadAsync('/local-car/ford-gt.fbx');
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const rig = new THREE.Group();
  scene.add(rig);
  const bounds = new THREE.Box3();
  const lamps = new Set<THREE.MeshPhongMaterial>();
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
        material.emissiveIntensity = 0;
        lamps.add(material);
      }
    }
  });
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 4.4 / Math.max(size.x, size.z);
  car.scale.multiplyScalar(scale);
  car.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z).multiplyScalar(scale));
  rig.add(car);

  scene.add(new THREE.HemisphereLight(0xd5edff, 0x38435b, 2.4));
  const key = new THREE.DirectionalLight(0xe4f2ff, 3.2);
  key.position.set(-4, 6, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x639dff, 2.3);
  rim.position.set(5, 2, -4);
  scene.add(rim);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let visible = true;
  function draw() {
    frame = 0;
    const stage = host.parentElement!;
    const stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
    const runway = Math.max(1, track.offsetHeight - stage.offsetHeight);
    const progress = reducedMotion.matches ? .28 : clamp((stickyTop - track.getBoundingClientRect().top) / runway);
    const light = smooth(phase(progress, .04, .26));
    const turn = smooth(phase(progress, .29, .70));
    const drive = phase(progress, .71, 1) ** 2;
    rig.rotation.y = 2.88 + turn * 2.3;
    rig.position.set(drive * 10, 0, -drive * 4);
    for (const material of lamps) material.emissiveIntensity = light * 3.6;
    host.style.setProperty('--beam', String(light * (1 - turn) * (1 - drive)));
    renderer.render(scene, camera);
  }

  function schedule() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.position.set(0, 2.4, camera.aspect < 1 ? 10.1 : 7.7);
    camera.lookAt(0, .66, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    schedule();
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(host);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  visibility.observe(host);
  window.addEventListener('scroll', schedule, { passive: true });
  reducedMotion.addEventListener('change', schedule);
  resize();
  onReady();
  return () => {
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    visibility.disconnect();
    window.removeEventListener('scroll', schedule);
    reducedMotion.removeEventListener('change', schedule);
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
