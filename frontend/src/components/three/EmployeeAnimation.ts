import * as THREE from 'three';

export type HumanPoseMode =
  | 'idle'
  | 'walking'
  | 'sitting'
  | 'typing'
  | 'meeting'
  | 'listening'
  | 'presenting'
  | 'elevator';

export interface HumanRigRefs {
  leftArm?: THREE.Group | null;
  rightArm?: THREE.Group | null;
  leftForearm?: THREE.Group | null;
  rightForearm?: THREE.Group | null;
  leftLeg?: THREE.Group | null;
  rightLeg?: THREE.Group | null;
  leftShin?: THREE.Group | null;
  rightShin?: THREE.Group | null;
  head?: THREE.Group | null;
  torso?: THREE.Group | null;
}

/**
 * Applies smooth procedural skeletal pose animations for natural humanoids
 * across every enterprise activity (walk, sit, listen, present, type, idle).
 */
export function applyHumanPose(refs: HumanRigRefs, mode: HumanPoseMode, t: number) {
  const {
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    head,
    torso
  } = refs;

  const damp = (cur: number, target: number, alpha = 0.16) => THREE.MathUtils.lerp(cur, target, alpha);

  if (mode === 'walking') {
    const stride = Math.sin(t * 6.4);
    const kneeL = Math.max(0, -Math.sin(t * 6.4 + 0.5)) * 0.55;
    const kneeR = Math.max(0, Math.sin(t * 6.4 + 0.5)) * 0.55;

    if (leftLeg) leftLeg.rotation.x = damp(leftLeg.rotation.x, stride * 0.48, 0.25);
    if (rightLeg) rightLeg.rotation.x = damp(rightLeg.rotation.x, -stride * 0.48, 0.25);
    if (leftShin) leftShin.rotation.x = damp(leftShin.rotation.x, kneeL, 0.25);
    if (rightShin) rightShin.rotation.x = damp(rightShin.rotation.x, kneeR, 0.25);

    if (leftArm) leftArm.rotation.x = damp(leftArm.rotation.x, -stride * 0.36, 0.22);
    if (rightArm) rightArm.rotation.x = damp(rightArm.rotation.x, stride * 0.36, 0.22);
    if (leftForearm) leftForearm.rotation.x = damp(leftForearm.rotation.x, -0.25, 0.2);
    if (rightForearm) rightForearm.rotation.x = damp(rightForearm.rotation.x, -0.25, 0.2);
    if (torso) {
      torso.position.y = damp(torso.position.y, 1.0 + Math.abs(Math.sin(t * 6.4)) * 0.025, 0.25);
      torso.rotation.x = damp(torso.rotation.x, 0.04, 0.15);
    }
    if (head) head.rotation.x = damp(head.rotation.x, 0.0, 0.15);
    return;
  }

  if (mode === 'sitting' || mode === 'listening' || mode === 'meeting') {
    if (leftLeg) leftLeg.rotation.x = damp(leftLeg.rotation.x, -Math.PI / 2 + 0.05);
    if (rightLeg) rightLeg.rotation.x = damp(rightLeg.rotation.x, -Math.PI / 2 + 0.05);
    if (leftShin) leftShin.rotation.x = damp(leftShin.rotation.x, Math.PI / 2 - 0.08);
    if (rightShin) rightShin.rotation.x = damp(rightShin.rotation.x, Math.PI / 2 - 0.08);

    // Lower torso gently so hips sit squarely on chair seat
    if (torso) {
      torso.position.y = damp(torso.position.y, 0.68);
      torso.rotation.x = damp(torso.rotation.x, mode === 'listening' ? 0.06 : 0.02);
    }

    if (leftArm) leftArm.rotation.x = damp(leftArm.rotation.x, -0.52);
    if (rightArm) rightArm.rotation.x = damp(rightArm.rotation.x, -0.52);
    if (leftForearm) leftForearm.rotation.x = damp(leftForearm.rotation.x, -0.45);
    if (rightForearm) rightForearm.rotation.x = damp(rightForearm.rotation.x, -0.45);

    if (head) {
      const nod = mode === 'listening' ? Math.sin(t * 2.2) * 0.08 : Math.sin(t * 1.1) * 0.03;
      head.rotation.x = damp(head.rotation.x, nod);
      head.rotation.y = damp(head.rotation.y, Math.sin(t * 0.55) * 0.09);
    }
    return;
  }

  if (mode === 'presenting') {
    // Standing tall, expressive gesturing toward team / Chairman!
    if (leftLeg) leftLeg.rotation.x = damp(leftLeg.rotation.x, 0);
    if (rightLeg) rightLeg.rotation.x = damp(rightLeg.rotation.x, 0);
    if (leftShin) leftShin.rotation.x = damp(leftShin.rotation.x, 0);
    if (rightShin) rightShin.rotation.x = damp(rightShin.rotation.x, 0);
    if (torso) {
      torso.position.y = damp(torso.position.y, 1.01 + Math.sin(t * 2.0) * 0.01);
      torso.rotation.x = damp(torso.rotation.x, -0.02);
    }
    if (leftArm) leftArm.rotation.x = damp(leftArm.rotation.x, -0.55 + Math.sin(t * 3.0) * 0.25);
    if (rightArm) rightArm.rotation.x = damp(rightArm.rotation.x, -0.78 + Math.cos(t * 3.4) * 0.28);
    if (leftForearm) leftForearm.rotation.x = damp(leftForearm.rotation.x, -0.42);
    if (rightForearm) rightForearm.rotation.x = damp(rightForearm.rotation.x, -0.5 + Math.sin(t * 3.2) * 0.16);
    if (head) {
      head.rotation.x = damp(head.rotation.x, Math.sin(t * 1.6) * 0.05);
      head.rotation.y = damp(head.rotation.y, Math.sin(t * 0.9) * 0.24);
    }
    return;
  }

  if (mode === 'typing') {
    if (leftLeg) leftLeg.rotation.x = damp(leftLeg.rotation.x, 0);
    if (rightLeg) rightLeg.rotation.x = damp(rightLeg.rotation.x, 0);
    if (leftShin) leftShin.rotation.x = damp(leftShin.rotation.x, 0);
    if (rightShin) rightShin.rotation.x = damp(rightShin.rotation.x, 0);
    if (torso) {
      torso.position.y = damp(torso.position.y, 1.0);
      torso.rotation.x = damp(torso.rotation.x, 0.05);
    }
    if (leftArm) leftArm.rotation.x = damp(leftArm.rotation.x, -0.75 + Math.sin(t * 9.5) * 0.08);
    if (rightArm) rightArm.rotation.x = damp(rightArm.rotation.x, -0.75 + Math.cos(t * 10.2) * 0.08);
    if (leftForearm) leftForearm.rotation.x = damp(leftForearm.rotation.x, -0.45);
    if (rightForearm) rightForearm.rotation.x = damp(rightForearm.rotation.x, -0.45);
    if (head) {
      head.rotation.x = damp(head.rotation.x, 0.09 + Math.sin(t * 1.4) * 0.03);
      head.rotation.y = damp(head.rotation.y, 0);
    }
    return;
  }

  // Idle / elevator standing
  if (leftLeg) leftLeg.rotation.x = damp(leftLeg.rotation.x, 0);
  if (rightLeg) rightLeg.rotation.x = damp(rightLeg.rotation.x, 0);
  if (leftShin) leftShin.rotation.x = damp(leftShin.rotation.x, 0);
  if (rightShin) rightShin.rotation.x = damp(rightShin.rotation.x, 0);
  if (torso) {
    torso.position.y = damp(torso.position.y, 1.0 + Math.sin(t * 1.8) * 0.008);
    torso.rotation.x = damp(torso.rotation.x, 0);
  }
  if (leftArm) leftArm.rotation.x = damp(leftArm.rotation.x, Math.sin(t * 1.3) * 0.04);
  if (rightArm) rightArm.rotation.x = damp(rightArm.rotation.x, -Math.sin(t * 1.3) * 0.04);
  if (leftForearm) leftForearm.rotation.x = damp(leftForearm.rotation.x, -0.14);
  if (rightForearm) rightForearm.rotation.x = damp(rightForearm.rotation.x, -0.14);
  if (head) {
    head.rotation.x = damp(head.rotation.x, 0);
    head.rotation.y = damp(head.rotation.y, Math.sin(t * 0.6) * 0.14);
  }
}
