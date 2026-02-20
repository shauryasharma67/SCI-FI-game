import './style.css';
import * as THREE from 'three';
import { scene, camera, renderer } from './scene.js';
import { setupLights } from './lights.js';
import { buildWorld, updateWorld } from './world.js';
import { setupPlayer, updatePlayer } from './player.js';

document.body.appendChild(renderer.domElement);
setupLights(scene);
buildWorld(scene);
setupPlayer(scene, camera, renderer);

const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.1);
    updatePlayer(delta);
    updateWorld(delta);
    renderer.render(scene, camera);
}
animate();