import * as THREE from 'three';
import { collidableBoxes, destroyBuilding, rebuildCity, drawMinimap, applyVortex } from './world.js';

export const playerGroup = new THREE.Group();
let pitchObject = new THREE.Object3D(), isLocked = false, mode = 'ROAM'; 
const velocity = new THREE.Vector3(), direction = new THREE.Vector3(), playerBox = new THREE.Box3();
let keys = {}, canJump = false;

let flyUpSound, flyDownSound, jumpSound;
const listener = new THREE.AudioListener();

export function setupPlayer(scene, camera, renderer) {
    const pMat = new THREE.MeshPhongMaterial({ color: 0x00f3ff, emissive: 0x002233 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.4), pMat); body.position.y = 1;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), pMat); head.position.y = 1.7;
    playerGroup.add(body, head, pitchObject);
    pitchObject.add(camera); camera.position.set(0, 2.5, 6);
    scene.add(playerGroup);

    camera.add(listener);
    const audioLoader = new THREE.AudioLoader();

    const blocker = document.getElementById('ui');
    blocker.addEventListener('click', () => {
        // RESUME AUDIO CONTEXT ON CLICK to fix EncodingErrors
        if (listener.context.state === 'suspended') listener.context.resume();
        
        // Load sounds after click to ensure decoding is allowed
        if (!jumpSound) {
            audioLoader.load('/audio/jump.mp3', (b) => { jumpSound = new THREE.Audio(listener); jumpSound.setBuffer(b); });
            audioLoader.load('/audio/fly_up.mp3', (b) => { flyUpSound = new THREE.Audio(listener); flyUpSound.setBuffer(b); flyUpSound.setLoop(true); });
            audioLoader.load('/audio/fly_down.mp3', (b) => { flyDownSound = new THREE.Audio(listener); flyDownSound.setBuffer(b); flyDownSound.setLoop(true); });
        }
        
        renderer.domElement.requestPointerLock();
    });

    window.addEventListener('keydown', (e) => {
        keys[e.code] = true;
        if (!isLocked) return;
        if (e.code === 'KeyJ') mode = mode === 'JUMP' ? 'ROAM' : 'JUMP';
        if (e.code === 'KeyF') { mode = mode === 'FLY' ? 'ROAM' : 'FLY'; velocity.y = 0; }
        if (e.code === 'KeyB') mode = mode === 'BOSS' ? 'ROAM' : 'BOSS';
        if (e.code === 'KeyV') mode = mode === 'VORTEX' ? 'ROAM' : 'VORTEX';
        if (e.code === 'KeyR') rebuildCity();
        if (e.code === 'Space' && canJump && mode !== 'FLY') {
            velocity.y += (mode === 'JUMP') ? 500 : 180;
            canJump = false;
            if (jumpSound && jumpSound.buffer) { jumpSound.stop(); jumpSound.play(); }
        }
        if (e.code === 'KeyM') { 
            mode = mode === 'MAP' ? 'ROAM' : 'MAP'; 
            document.getElementById('minimap').style.display = mode === 'MAP' ? 'block' : 'none';
            if(mode === 'MAP') drawMinimap();
        }
        document.getElementById('status').innerText = `SYSTEM: ONLINE | MODE: ${mode}`;
    });

    window.addEventListener('keyup', (e) => keys[e.code] = false);

    document.addEventListener('pointerlockchange', () => {
        isLocked = document.pointerLockElement === renderer.domElement;
        blocker.style.display = isLocked ? 'none' : 'flex';
        document.getElementById('hud').style.display = isLocked ? 'block' : 'none';
    });

    document.addEventListener('mousemove', (e) => {
        if (!isLocked) return;
        playerGroup.rotation.y -= e.movementX * 0.002;
        pitchObject.rotation.x = Math.max(-1.5, Math.min(0.5, pitchObject.rotation.x - e.movementY * 0.002));
    });
}

export function updatePlayer(delta) {
    if (!isLocked) return;
    if (mode === 'VORTEX') applyVortex(playerGroup.position, 40);

    const friction = 10;
    velocity.x -= velocity.x * friction * delta; velocity.z -= velocity.z * friction * delta;
    
    if (mode === 'FLY') {
        if (keys['Space']) { 
            velocity.y = 60; 
            if (flyUpSound && flyUpSound.buffer && !flyUpSound.isPlaying) flyUpSound.play(); 
            if (flyDownSound && flyDownSound.isPlaying) flyDownSound.stop();
        } else if (keys['ShiftLeft']) { 
            velocity.y = -60; 
            if (flyDownSound && flyDownSound.buffer && !flyDownSound.isPlaying) flyDownSound.play(); 
            if (flyUpSound && flyUpSound.isPlaying) flyUpSound.stop();
        } else { 
            velocity.y -= velocity.y * 5 * delta; 
            if (flyUpSound && flyUpSound.isPlaying) flyUpSound.stop(); 
            if (flyDownSound && flyDownSound.isPlaying) flyDownSound.stop();
        }
    } else {
        velocity.y -= 980 * delta; 
        if (flyUpSound && flyUpSound.isPlaying) flyUpSound.stop(); 
        if (flyDownSound && flyDownSound.isPlaying) flyDownSound.stop();
    }

    direction.z = Number(keys['KeyW'] || 0) - Number(keys['KeyS'] || 0);
    direction.x = Number(keys['KeyD'] || 0) - Number(keys['KeyA'] || 0);
    direction.normalize();
    
    let mSpeed = 150 * (mode === 'JUMP' ? 2.5 : mode === 'FLY' ? 3 : 1);
    velocity.z += direction.z * mSpeed * delta; velocity.x += direction.x * mSpeed * delta;

    const oldPos = playerGroup.position.clone();
    playerGroup.translateZ(-velocity.z * delta); playerGroup.translateX(velocity.x * delta);
    
    if (Math.abs(playerGroup.position.x) > 200 || Math.abs(playerGroup.position.z) > 200) {
        playerGroup.position.copy(oldPos);
    }

    let hit = checkCol(playerGroup.position, true); 
    if (hit) {
        if (mode === 'BOSS') destroyBuilding(hit.index);
        else playerGroup.position.copy(oldPos);
    }

    playerGroup.position.y += velocity.y * delta;
    let vHit = checkCol(playerGroup.position, false); 
    if (vHit) {
        // FIXED: Critical impact alert removed
        if (velocity.y < 0) {
            playerGroup.position.y = vHit.box.max.y + 1; velocity.y = 0; canJump = true;
        } else {
            playerGroup.position.y = vHit.box.min.y - 1.8; velocity.y = 0;
        }
    }
    if (playerGroup.position.y < 2) { playerGroup.position.y = 2; velocity.y = 0; canJump = true; }
}

function checkCol(pos, isHorizontal) {
    const yOffset = isHorizontal ? 0.5 : 0; 
    playerBox.min.set(pos.x - 0.5, pos.y - 1 + yOffset, pos.z - 0.5);
    playerBox.max.set(pos.x + 0.5, pos.y + 1, pos.z + 0.5);
    for (let i = 0; i < collidableBoxes.length; i++) {
        if (collidableBoxes[i] && !collidableBoxes[i].isEmpty() && playerBox.intersectsBox(collidableBoxes[i])) return { box: collidableBoxes[i], index: i };
    }
    return null;
}