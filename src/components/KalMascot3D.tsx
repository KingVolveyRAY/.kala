import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { KalMascot } from './KalMascot';

interface KalMascot3DProps {
  /** Size in CSS pixels (rendered crisp with capped DPR <= 2) */
  size?: number;
  isDark?: boolean;
  /** Increment to trigger a cheerful spin + golden sand rush */
  celebrateKey?: number;
  /** Optional click callback */
  onInteract?: () => void;
  className?: string;
}

/**
 * Procedural 3D Mascot "Kal" — Living Glass Hourglass built 100% in Three.js r188.
 * Zero AI-generated bitmaps: LatheGeometry glass vessel, physical transmission material,
 * instanced flowing sand particles, mouse-tracking expressive eyes, auto-blink, and click jump.
 */
export function KalMascot3D({
  size = 132,
  isDark = false,
  celebrateKey = 0,
  onInteract,
  className = '',
}: KalMascot3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const celebrateRef = useRef(0);
  const themeRef = useRef(isDark);
  const [webglFailed, setWebglFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    themeRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    if (celebrateKey > 0) {
      celebrateRef.current = 1.0;
    }
  }, [celebrateKey]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container || reducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.width = `${size}px`;
    renderer.domElement.style.height = `${size}px`;
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.15, 5.4);
    camera.lookAt(0, 0, 0);

    // Studio Lighting (warm key + soft sky hemisphere + indigo rim)
    const hemiLight = new THREE.HemisphereLight(0xfffbf4, 0xd9d2f5, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.2);
    keyLight.position.set(3.2, 4.5, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x6c63d6, 3.4, 14);
    rimLight.position.set(-2.8, 1.8, -1.8);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xffcf96, 1.8, 12);
    fillLight.position.set(2.4, -1.6, 2.5);
    scene.add(fillLight);

    // Root mascot rig (bottom-center expressive anchor)
    const mascotRoot = new THREE.Group();
    scene.add(mascotRoot);

    const bodyGroup = new THREE.Group();
    mascotRoot.add(bodyGroup);

    // 1. Hourglass Glass Vessel (LatheGeometry profile)
    const glassPoints: THREE.Vector2[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0 (bottom) to 1 (top)
      const y = (t - 0.5) * 2.18;
      // Smooth pinched waist at t = 0.5, bulbous chambers at t = 0.22 and t = 0.78
      const waist = Math.pow(Math.abs(t - 0.5) * 2, 1.45);
      const bulb = Math.sin(t * Math.PI);
      const r = 0.13 + waist * 0.66 + Math.pow(bulb, 2) * 0.08 * (1 - Math.exp(-Math.pow((t - 0.5) * 5, 2)));
      glassPoints.push(new THREE.Vector2(Math.min(0.84, r), y));
    }
    const glassGeo = new THREE.LatheGeometry(glassPoints, 40);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7f5ff,
      roughness: 0.08,
      metalness: 0.02,
      transmission: 0.72,
      thickness: 0.65,
      ior: 1.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.62,
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    bodyGroup.add(glassMesh);

    // 2. Top & Bottom Rounded Indigo-Wood Caps + Golden Accent Rings
    const capGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.2, 36);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x3b3578,
      roughness: 0.32,
      metalness: 0.15,
    });
    const topCap = new THREE.Mesh(capGeo, capMat);
    topCap.position.y = 1.18;
    bodyGroup.add(topCap);

    const botCap = new THREE.Mesh(capGeo, capMat);
    botCap.position.y = -1.18;
    bodyGroup.add(botCap);

    const ringGeo = new THREE.TorusGeometry(0.92, 0.045, 14, 40);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf4c76b,
      roughness: 0.25,
      metalness: 0.55,
    });
    const topRing = new THREE.Mesh(ringGeo, ringMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 1.07;
    bodyGroup.add(topRing);

    const botRing = new THREE.Mesh(ringGeo, ringMat);
    botRing.rotation.x = Math.PI / 2;
    botRing.position.y = -1.07;
    bodyGroup.add(botRing);

    // 3. Three slender side pillars holding the hourglass together
    const pillarGeo = new THREE.CylinderGeometry(0.036, 0.036, 2.26, 12);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x5c53b8,
      roughness: 0.35,
      metalness: 0.3,
    });
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3 + Math.PI / 6;
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(Math.cos(angle) * 0.85, 0, Math.sin(angle) * 0.85);
      bodyGroup.add(pillar);
    }

    // 4. Upper & Lower Warm Golden-Amber Sand Mounds
    const topSandGeo = new THREE.ConeGeometry(0.56, 0.54, 28);
    const topSandMat = new THREE.MeshStandardMaterial({
      color: 0xffd578,
      roughness: 0.65,
      metalness: 0.05,
      emissive: 0x6b4408,
      emissiveIntensity: 0.16,
    });
    const topSand = new THREE.Mesh(topSandGeo, topSandMat);
    topSand.rotation.x = Math.PI;
    topSand.position.y = 0.58;
    bodyGroup.add(topSand);

    const botSandGeo = new THREE.ConeGeometry(0.68, 0.72, 28);
    const botSandMat = new THREE.MeshStandardMaterial({
      color: 0x5b52c7,
      roughness: 0.5,
      metalness: 0.12,
      emissive: 0x261f73,
      emissiveIntensity: 0.2,
    });
    const botSand = new THREE.Mesh(botSandGeo, botSandMat);
    botSand.position.y = -0.71;
    bodyGroup.add(botSand);

    // 5. Flowing Instanced Sand Grains through the neck
    const grainCount = 26;
    const grainGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const grainMat = new THREE.MeshStandardMaterial({
      color: 0xffdf8d,
      emissive: 0xd99b26,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const grains = new THREE.InstancedMesh(grainGeo, grainMat, grainCount);
    const grainOffsets = Array.from({ length: grainCount }, (_, idx) => ({
      phase: idx / grainCount,
      spreadX: (Math.sin(idx * 12.7) * 0.045),
      spreadZ: (Math.cos(idx * 9.3) * 0.045),
      speed: 0.85 + (idx % 5) * 0.1,
    }));
    const dummy = new THREE.Object3D();
    bodyGroup.add(grains);

    // 6. Expressive Living Face Mounted Gently on the Upper Chamber
    const faceGroup = new THREE.Group();
    faceGroup.position.set(0, 0.54, 0.74);
    bodyGroup.add(faceGroup);

    const eyeWhiteGeo = new THREE.SphereGeometry(0.135, 18, 16);
    const eyeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.15,
      metalness: 0.0,
    });
    const pupilGeo = new THREE.SphereGeometry(0.072, 14, 14);
    const pupilMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b33,
      roughness: 0.1,
    });
    const glintGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const leftEyeGroup = new THREE.Group();
    leftEyeGroup.position.set(-0.22, 0.04, 0);
    const rightEyeGroup = new THREE.Group();
    rightEyeGroup.position.set(0.22, 0.04, 0);

    const leftPupilGroup = new THREE.Group();
    const rightPupilGroup = new THREE.Group();

    const buildEye = (eyeGroup: THREE.Group, pupilGroup: THREE.Group) => {
      const white = new THREE.Mesh(eyeWhiteGeo, eyeWhiteMat);
      white.scale.set(1, 1.08, 0.65);
      eyeGroup.add(white);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 0, 0.068);
      pupil.scale.set(1, 1.05, 0.6);
      pupilGroup.add(pupil);

      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.set(0.028, 0.032, 0.105);
      pupilGroup.add(glint);

      eyeGroup.add(pupilGroup);
      faceGroup.add(eyeGroup);
    };

    buildEye(leftEyeGroup, leftPupilGroup);
    buildEye(rightEyeGroup, rightPupilGroup);

    // Warm Rosy Cheeks
    const cheekGeo = new THREE.SphereGeometry(0.075, 12, 12);
    const cheekMat = new THREE.MeshStandardMaterial({
      color: 0xff9d85,
      roughness: 0.6,
      transparent: true,
      opacity: 0.85,
    });
    const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
    leftCheek.position.set(-0.34, -0.09, -0.02);
    leftCheek.scale.set(1.2, 0.68, 0.45);
    faceGroup.add(leftCheek);

    const rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
    rightCheek.position.set(0.34, -0.09, -0.02);
    rightCheek.scale.set(1.2, 0.68, 0.45);
    faceGroup.add(rightCheek);

    // Gentle Smile Arc
    const smileGeo = new THREE.TorusGeometry(0.095, 0.022, 10, 20, Math.PI);
    const smileMat = new THREE.MeshStandardMaterial({
      color: 0x23213a,
      roughness: 0.2,
    });
    const smile = new THREE.Mesh(smileGeo, smileMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.07, 0.05);
    faceGroup.add(smile);

    // Floating Halo Ring (subtle decorative orbit)
    const haloGeo = new THREE.TorusGeometry(1.25, 0.015, 8, 56);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x867ee8,
      transparent: true,
      opacity: 0.35,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2.35;
    halo.rotation.y = 0.25;
    mascotRoot.add(halo);

    // Pointer tracking (global window subtle gaze)
    const targetLook = { x: 0, y: 0 };
    const currentLook = { x: 0, y: 0 };
    let hovered = false;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      targetLook.x = Math.max(-1, Math.min(1, (e.clientX - cx) / 360));
      targetLook.y = Math.max(-1, Math.min(1, -(e.clientY - cy) / 320));
    };

    const onEnter = () => {
      hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerenter', onEnter);
    renderer.domElement.addEventListener('pointerleave', onLeave);

    // Three.js r188 Timer (not deprecated Clock)
    const timer = new THREE.Timer();
    timer.connect(document);

    let nextBlinkAt = 2.4;
    let blinkProgress = 0;
    let hoverLift = 0;

    function animate() {
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      const t = timer.getElapsed();

      // Adaptive light intensity for Light vs Dark mode
      const dark = themeRef.current;
      rimLight.intensity = dark ? 5.2 : 2.8;
      haloMat.opacity = dark ? 0.5 : 0.26;
      capMat.color.setHex(dark ? 0x625ac9 : 0x3b3578);

      // Smooth pointer gaze interpolation
      currentLook.x += (targetLook.x - currentLook.x) * Math.min(1, dt * 7);
      currentLook.y += (targetLook.y - currentLook.y) * Math.min(1, dt * 7);

      // Hover excitement
      hoverLift += ((hovered ? 1 : 0) - hoverLift) * Math.min(1, dt * 8);

      // Celebration bounce & spin decay
      let spinBonus = 0;
      let jumpBonus = 0;
      if (celebrateRef.current > 0.001) {
        celebrateRef.current = Math.max(0, celebrateRef.current - dt * 1.35);
        const p = 1 - celebrateRef.current;
        spinBonus = Math.sin(p * Math.PI) * Math.PI * 2;
        jumpBonus = Math.sin(p * Math.PI) * 0.34;
      }

      // Organic idle bob & gentle breathing
      mascotRoot.position.y = Math.sin(t * 2.1) * 0.09 + hoverLift * 0.08 + jumpBonus;
      const breathe = 1 + Math.sin(t * 2.1) * 0.02 + hoverLift * 0.04;
      bodyGroup.scale.set(breathe, 1 / Math.sqrt(breathe) * breathe, breathe);

      // Turn gently toward pointer + celebratory spin
      bodyGroup.rotation.y = currentLook.x * 0.42 + Math.sin(t * 0.9) * 0.08 + spinBonus;
      bodyGroup.rotation.x = -currentLook.y * 0.22 + Math.cos(t * 1.3) * 0.04;
      bodyGroup.rotation.z = Math.sin(t * 1.4) * 0.045;

      // Halo slow orbit
      halo.rotation.z = t * 0.45;

      // Pupils track cursor inside eyes
      leftPupilGroup.position.x = currentLook.x * 0.045;
      leftPupilGroup.position.y = currentLook.y * 0.038;
      rightPupilGroup.position.x = currentLook.x * 0.045;
      rightPupilGroup.position.y = currentLook.y * 0.038;

      // Natural auto-blink every 3-4.5s
      if (t >= nextBlinkAt && blinkProgress === 0) {
        blinkProgress = 0.001;
        nextBlinkAt = t + 2.8 + ((Math.sin(t * 7.3) + 1) * 0.9);
      }
      if (blinkProgress > 0) {
        blinkProgress += dt * 7.5;
        const squish = blinkProgress < 0.5 ? 1 - blinkProgress * 1.85 : 0.075 + (blinkProgress - 0.5) * 1.85;
        const eyeScaleY = Math.max(0.08, Math.min(1, squish));
        leftEyeGroup.scale.y = eyeScaleY;
        rightEyeGroup.scale.y = eyeScaleY;
        if (blinkProgress >= 1) {
          blinkProgress = 0;
          leftEyeGroup.scale.y = 1;
          rightEyeGroup.scale.y = 1;
        }
      }

      // Flowing sand stream (speeds up on hover or celebration)
      const sandBoost = 1 + hoverLift * 0.9 + celebrateRef.current * 2.2;
      for (let i = 0; i < grainCount; i++) {
        const g = grainOffsets[i];
        const cycle = (t * 0.72 * g.speed * sandBoost + g.phase) % 1;
        const y = 0.24 - cycle * 0.92;
        const radialScatter = cycle > 0.65 ? (cycle - 0.65) * 0.6 : 0.02;
        dummy.position.set(g.spreadX * (1 + radialScatter * 4), y, g.spreadZ * (1 + radialScatter * 4));
        const s = 0.75 + Math.sin(cycle * Math.PI) * 0.5;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        grains.setMatrixAt(i, dummy.matrix);
      }
      grains.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    }

    renderer.setAnimationLoop(animate);

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerenter', onEnter);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      timer.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });

      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [size, reducedMotion]);

  const handleClick = () => {
    celebrateRef.current = 1.0;
    onInteract?.();
  };

  if (webglFailed || reducedMotion) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label="Maskot Kal"
        className={`inline-flex items-center justify-center rounded-2xl cursor-pointer ${className}`}
        style={{ width: size, height: size }}
      >
        <KalMascot size={Math.round(size * 0.7)} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Maskot 3D Kal — ketuk untuk menyapa"
      title="Ketuk Kal untuk menyapa"
      className={`relative inline-flex items-center justify-center cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[var(--primary)] rounded-2xl ${className}`}
      style={{ width: size, height: size }}
    >
      <div ref={hostRef} className="w-full h-full" />
    </button>
  );
}
