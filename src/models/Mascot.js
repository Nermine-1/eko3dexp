import * as THREE from 'three';

export function createMascot() {
  // ── SINGLE ROOT — everything is a connected hierarchy ──
  const root = new THREE.Group();

  // Materials
  const matPurple = new THREE.MeshStandardMaterial({
    color: '#6b3fc9', roughness: 0.6, metalness: 0.15,
    emissive: '#3b1f7a', emissiveIntensity: 0.25
  });
  const matBlue = new THREE.MeshStandardMaterial({ color: '#0099ff', roughness: 0.7 });
  const matWhite = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 });
  const matGrey = new THREE.MeshStandardMaterial({ color: '#aaaaaa', roughness: 0.4, metalness: 0.5 });
  const matScreen = new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.05, metalness: 0.9 });
  const matCyan = new THREE.MeshBasicMaterial({ color: '#00d4ff' });
  const matGlow = new THREE.MeshBasicMaterial({ color: '#00d4ff', transparent: true, opacity: 0.5 });

  const sphere = (r, s = 32) => new THREE.SphereGeometry(r, s, s);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);

  // ═══════════════════════════════════════════
  // BODY ROOT — everything hangs off this
  // ═══════════════════════════════════════════
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0;
  root.add(bodyRoot);

  // ── TORSO (Purple Hoodie) ──
  const torso = new THREE.Mesh(sphere(0.3, 32), matPurple);
  torso.scale.set(1.0, 1.15, 0.85);
  bodyRoot.add(torso);

  const zipper = new THREE.Mesh(box(0.018, 0.55, 0.04), matGrey);
  zipper.position.set(0, 0, 0.25);
  bodyRoot.add(zipper);

  // ── HEAD — child of bodyRoot ──
  const headRoot = new THREE.Group();
  headRoot.position.set(0, 0.48, 0);
  bodyRoot.add(headRoot);

  const helmetShape = new THREE.Mesh(sphere(0.32, 32), matWhite);
  helmetShape.scale.set(1.05, 0.88, 0.88);
  headRoot.add(helmetShape);

  const screen = new THREE.Mesh(box(0.44, 0.34, 0.08), matScreen);
  screen.position.set(0, -0.02, 0.26);
  headRoot.add(screen);

  const screenGlow = new THREE.Mesh(box(0.47, 0.37, 0.06), matGlow);
  screenGlow.position.set(0, -0.02, 0.255);
  headRoot.add(screenGlow);

  [-0.1, 0.1].forEach(x => {
    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.013, 16, 32), matCyan);
    eyeRing.position.set(x, 0, 0.31);
    headRoot.add(eyeRing);
    const eyeCenter = new THREE.Mesh(sphere(0.015), matCyan);
    eyeCenter.position.set(x, 0, 0.31);
    headRoot.add(eyeCenter);
  });

  [-1, 1].forEach(side => {
    const ear = new THREE.Mesh(cyl(0.09, 0.09, 0.09), matWhite);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.32, 0, 0);
    headRoot.add(ear);
    const earInner = new THREE.Mesh(cyl(0.055, 0.055, 0.1), matPurple);
    earInner.rotation.z = Math.PI / 2;
    earInner.position.set(side * 0.33, 0, 0);
    headRoot.add(earInner);
  });

  // ── LEFT ARM — pivots at shoulder, child of bodyRoot ──
  const lArmPivot = new THREE.Group();
  lArmPivot.position.set(-0.3, 0.12, 0);
  bodyRoot.add(lArmPivot);

  lArmPivot.add(new THREE.Mesh(sphere(0.09), matPurple));
  const lArm = new THREE.Mesh(cyl(0.045, 0.035, 0.22), matGrey);
  lArm.position.y = -0.15;
  lArmPivot.add(lArm);
  const lHand = new THREE.Mesh(sphere(0.05), matGrey);
  lHand.position.set(0, -0.28, 0);
  lArmPivot.add(lHand);

  // ── RIGHT ARM — pivots at shoulder, child of bodyRoot ──
  const rArmPivot = new THREE.Group();
  rArmPivot.position.set(0.3, 0.12, 0);
  bodyRoot.add(rArmPivot);

  rArmPivot.add(new THREE.Mesh(sphere(0.09), matPurple));
  const rArmMesh = new THREE.Mesh(cyl(0.045, 0.035, 0.22), matGrey);
  rArmMesh.position.y = -0.15;
  rArmPivot.add(rArmMesh);
  const rHand = new THREE.Mesh(sphere(0.05), matGrey);
  rHand.position.set(0, -0.28, 0);
  rArmPivot.add(rHand);

  // ── LEFT LEG — pivots at hip, child of bodyRoot ──
  const lLegPivot = new THREE.Group();
  lLegPivot.position.set(-0.1, -0.3, 0);
  bodyRoot.add(lLegPivot);

  const lLeg = new THREE.Mesh(cyl(0.065, 0.055, 0.2), matBlue);
  lLeg.position.y = -0.1;
  lLegPivot.add(lLeg);
  const lBoot = new THREE.Mesh(box(0.1, 0.055, 0.15), matWhite);
  lBoot.position.set(0, -0.22, 0.03);
  lLegPivot.add(lBoot);

  // ── RIGHT LEG — pivots at hip, child of bodyRoot ──
  const rLegPivot = new THREE.Group();
  rLegPivot.position.set(0.1, -0.3, 0);
  bodyRoot.add(rLegPivot);

  const rLeg = new THREE.Mesh(cyl(0.065, 0.055, 0.2), matBlue);
  rLeg.position.y = -0.1;
  rLegPivot.add(rLeg);
  const rBoot = new THREE.Mesh(box(0.1, 0.055, 0.15), matWhite);
  rBoot.position.set(0, -0.22, 0.03);
  rLegPivot.add(rBoot);

  // ── JETPACK — child of bodyRoot ──
  const jetpack = new THREE.Group();
  jetpack.position.set(0, 0, -0.28);
  bodyRoot.add(jetpack);

  jetpack.add(new THREE.Mesh(box(0.26, 0.3, 0.12), matGrey));

  [-1, 1].forEach(side => {
    const thruster = new THREE.Mesh(cyl(0.035, 0.05, 0.12), matGrey);
    thruster.position.set(side * 0.08, -0.18, 0);
    jetpack.add(thruster);
    const fire = new THREE.Mesh(sphere(0.04), new THREE.MeshBasicMaterial({
      color: '#00d4ff', transparent: true, opacity: 0.55
    }));
    fire.position.set(side * 0.08, -0.26, 0);
    fire.scale.y = 1.8;
    jetpack.add(fire);
  });

  // ═══════════════════════════════════════════
  // All pivots are children of bodyRoot — no detachment possible
  // ═══════════════════════════════════════════
  root.userData.parts = {
    body: bodyRoot,
    head: headRoot,
    lArm: lArmPivot,
    rArm: rArmPivot,
    lLeg: lLegPivot,
    rLeg: rLegPivot,
    jetpack
  };

  return root;
}
