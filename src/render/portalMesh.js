import * as THREE from 'three';

function threeColor(lin) {
  return new THREE.Color().setRGB(lin[0], lin[1], lin[2]);
}

function buildPortalObject(p, palette) {
  const isA = p.linkId == null || p.id < p.linkId;
  const color = threeColor(isA ? palette.portalA.lin : palette.portalB.lin);
  const rimColor = threeColor(palette.portalRim.lin);
  const group = new THREE.Group();

  const disk = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.015, 8, 128),
    new THREE.MeshBasicMaterial({ color: rimColor })
  );
  const arrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(),
    0.5,
    color.getHex(),
    0.12,
    0.08
  );
  group.add(disk, rim, arrow);

  group.scale.setScalar(p.radius);
  group.position.set(p.center.x, p.center.y, p.center.z);
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(p.right.x, p.right.y, p.right.z),
    new THREE.Vector3(p.up.x, p.up.y, p.up.z),
    new THREE.Vector3(p.normal.x, p.normal.y, p.normal.z)
  );
  group.quaternion.setFromRotationMatrix(m);
  return group;
}

export class PortalMeshes {
  constructor(scene, palette) {
    this.group = new THREE.Group();
    this.palette = palette;
    scene.add(this.group);
  }

  setPalette(palette) {
    this.palette = palette;
  }

  sync(portals, palette = this.palette) {
    if (palette) this.palette = palette;
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      child.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
    }
    if (!this.palette) return;
    for (const p of portals) this.group.add(buildPortalObject(p, this.palette));
  }
}
