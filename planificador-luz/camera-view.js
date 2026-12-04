import { AmbientLight, Box3, Color, Float32BufferAttribute, GLTFLoader, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, SpotLight, Vector3, VSMShadowMap, WebGLRenderer } from './vendor/three.min.js';

const HEIGHT = 1.65;

function smoothFlatNormalsPreservingUv(geometry, tolerance = 1e-5) {
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const index = geometry.index;
  if (!positions || !normals || !index) return;
  const keyAt = vertex => {
    const x = positions.getX(vertex), y = positions.getY(vertex), z = positions.getZ(vertex);
    const key = `${Math.round(x / tolerance)},${Math.round(y / tolerance)},${Math.round(z / tolerance)}`;
    return key;
  };
  let flatFaces = 0;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const same = (u, v) => normals.getX(u) * normals.getX(v) + normals.getY(u) * normals.getY(v) + normals.getZ(u) * normals.getZ(v) > .999;
    if (same(a, b) && same(b, c)) flatFaces++;
  }
  if (flatFaces < index.count / 3 * .75) return;

  const accumulated = new Map();
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const ax = positions.getX(ids[0]), ay = positions.getY(ids[0]), az = positions.getZ(ids[0]);
    const abx = positions.getX(ids[1]) - ax, aby = positions.getY(ids[1]) - ay, abz = positions.getZ(ids[1]) - az;
    const acx = positions.getX(ids[2]) - ax, acy = positions.getY(ids[2]) - ay, acz = positions.getZ(ids[2]) - az;
    const face = [aby * acz - abz * acy, abz * acx - abx * acz, abx * acy - aby * acx];
    for (const id of ids) {
      const key = keyAt(id), total = accumulated.get(key) || [0, 0, 0];
      total[0] += face[0]; total[1] += face[1]; total[2] += face[2]; accumulated.set(key, total);
    }
  }
  const smooth = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const n = accumulated.get(keyAt(i)) || [0, 1, 0], length = Math.hypot(...n) || 1;
    smooth.set([n[0] / length, n[1] / length, n[2] / length], i * 3);
  }
  geometry.setAttribute('normal', new Float32BufferAttribute(smooth, 3));
}

function loadMannequin(actor, canvas, redraw) {
  new GLTFLoader().load('./modelos/maniqui.glb', ({ scene: model }) => {
    model.updateMatrixWorld(true);
    const box = new Box3().setFromObject(model);
    const height = box.max.y - box.min.y;
    const scale = HEIGHT / height;
    model.position.set(-((box.min.x + box.max.x) / 2), -box.min.y, -((box.min.z + box.max.z) / 2));
    model.scale.setScalar(scale);
    model.traverse(object => {
      if (!object.isMesh) return;
      smoothFlatNormalsPreservingUv(object.geometry);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!(material instanceof MeshStandardMaterial)) continue;
        if (material.map) material.map.colorSpace = 'srgb';
        if (material.normalMap) material.normalScale.set(.2, .2);
        material.roughnessMap = null;
        material.roughness = .88;
        material.metalnessMap = null;
        material.metalness = 0;
        material.envMapIntensity = .2;
        if ('clearcoat' in material) {
          material.clearcoatMap = null;
          material.clearcoat = 0;
        }
        if ('specularIntensity' in material) material.specularIntensity = .2;
        material.needsUpdate = true;
      }
      object.castShadow = true;
      object.receiveShadow = true;
    });
    actor.add(model);
    canvas.dataset.mannequinLoaded = 'true';
    redraw();
  }, undefined, error => console.error('No se pudo cargar el maniquí', error));
}

function makeMannequin(canvas, redraw) {
  const actor = new Group();
  loadMannequin(actor, canvas, redraw);
  return actor;
}

export function createCameraView(canvas) {
  const scene = new Scene();
  scene.background = new Color('#10100f');
  const camera = new PerspectiveCamera(45, 1, .1, 80);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth <= 760 ? 1.5 : 2));
  renderer.outputColorSpace = 'srgb';
  renderer.toneMapping = 4;
  const baseExposure = .34;
  renderer.toneMappingExposure = baseExposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  const ambient = new AmbientLight(0xffffff, .08);
  scene.add(ambient);

  const floor = new Mesh(new PlaneGeometry(6, 12), new MeshStandardMaterial({ color: '#d3d0c8', roughness: .95 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.01;
  floor.receiveShadow = true;
  scene.add(floor);
  const backWall = new Mesh(new PlaneGeometry(8, 10), new MeshStandardMaterial({ color: '#c8c4b9', roughness: .96 }));
  backWall.position.set(0, 4, -6);
  backWall.receiveShadow = false;
  scene.add(backWall);
  const lights = new Map();
  const actor = makeMannequin(canvas, draw);
  scene.add(actor);

  function sync(data) {
    const subject = data.subject || { x: 3, y: 6.4 };
    actor.position.set(subject.x - 3, 0, subject.y - 6);
    actor.rotation.y = ((subject.rotation || 0) * Math.PI / 180);

    const framing = data.camera?.framing || 'rostro';
    const c = data.camera || { x: 3, y: 10.3, rotation: 0, focal: 50, sensor: 36, height: 1.56 };
    camera.position.set(c.x - 3, c.height ?? 1.5, c.y - 6);
    const distance = Math.hypot(subject.x - c.x, subject.y - c.y);
    const angle = (c.rotation || 0) * Math.PI / 180;
    const targetHeight = framing === 'cuerpo' ? .94 : framing === 'medio' ? 1.22 : 1.48;
    camera.lookAt(new Vector3(camera.position.x + Math.sin(angle) * distance, targetHeight, camera.position.z - Math.cos(angle) * distance));
    const sensorHeight = c.sensorHeight || c.sensor * 2 / 3;
    camera.fov = 2 * Math.atan(sensorHeight / (2 * c.focal)) * 180 / Math.PI;
    const coverage = 2 * Math.max(.1, distance) * Math.tan(camera.fov * Math.PI / 360);
    const desiredHeight = framing === 'cuerpo' ? 2.02 : framing === 'medio' ? 1.15 : .5;
    const crop = Math.max(1, coverage / desiredHeight);
    camera.zoom = crop;
    camera.updateProjectionMatrix();

    const roomColor = data.background || '#c8c4b9';
    scene.background.set('#10100f');
    backWall.material.color.set(roomColor);
    ambient.intensity = data.ambience === 'Noche' ? .02 : .08;
    const live = new Set();
    for (const light of data.lights || []) {
      if (!light.on) continue;
      live.add(light.id);
      let spot = lights.get(light.id);
      if (!spot) {
        spot = new SpotLight(0xffffff, 1, 15, Math.PI / 5, .3, 2);
        spot.castShadow = true;
        spot.shadow.mapSize.set(innerWidth <= 760 ? 1536 : 2048, innerWidth <= 760 ? 1536 : 2048);
        spot.shadow.bias = -.0005;
        spot.shadow.normalBias = .04;
        spot.shadow.focus = 1;
        scene.add(spot, spot.target);
        lights.set(light.id, spot);
      }
      const isBacklight = light.y < subject.y;
      const soft = /octa|softbox/i.test(light.modifier || '');
      spot.shadow.radius = soft ? 16 : .2;
      spot.shadow.blurSamples = soft ? 12 : 2;
      spot.position.set(light.x - 3, light.height ?? 1.9, light.y - 6);
      const beamDistance = Math.hypot(subject.x - light.x, subject.y - light.y);
      const rotation = (light.rotation || 0) * Math.PI / 180;
      const aimHeight = isBacklight ? 1.62 : 1.56;
      spot.target.position.set(spot.position.x + Math.sin(rotation) * beamDistance, aimHeight, spot.position.z - Math.cos(rotation) * beamDistance);
      spot.color.set(light.color || '#fff');
      const sourceDistance = Math.hypot(beamDistance, (light.height ?? 1.9) - aimHeight);
      spot.shadow.camera.near = Math.max(.1, sourceDistance - 2.2);
      spot.shadow.camera.far = Math.min(spot.distance, sourceDistance + 2.2);
      spot.shadow.camera.updateProjectionMatrix();
      spot.intensity = Math.max(0, light.illuminance || 0) * sourceDistance ** 2 / 2000;
      spot.angle = soft ? Math.PI / 4 : light.grid ? Math.PI / 14 : Math.PI / 6;
      spot.penumbra = soft ? .88 : .08;
    }
    for (const [id, spot] of lights) if (!live.has(id)) {
      scene.remove(spot, spot.target);
      lights.delete(id);
    }
    const stops = data.measuredF && data.aperture ? 2 * Math.log2(data.measuredF / data.aperture) : 0;
    renderer.toneMappingExposure = baseExposure * 2 ** stops;
    draw();
    return { crop, stops };
  }

  function draw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const width = canvas.clientWidth || lastWidth, height = canvas.clientHeight || lastHeight;
      lastWidth = width; lastHeight = height;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    });
  }
  let frame = 0, lastWidth = 360, lastHeight = 520;
  new ResizeObserver(draw).observe(canvas);
  return { update: sync, render: draw, dispose: () => { cancelAnimationFrame(frame); renderer.dispose(); } };
}
