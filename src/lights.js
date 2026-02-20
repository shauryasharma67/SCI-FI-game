import * as THREE from 'three';

export function setupLights(scene) {
    // Deep purple sky light to give it a scifi "night" vibe
    const hemiLight = new THREE.HemisphereLight(0x4400ff, 0x000000, 1.5);
    scene.add(hemiLight);

    // Cyan ambient light so the "dark" sides of buildings still have color
    const ambientLight = new THREE.AmbientLight(0x00ffff, 0.4);
    scene.add(ambientLight);

    // The "Sun" (Moon) - a sharp white light to create highlights
    const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
    dirLight.position.set(50, 100, 50);
    scene.add(dirLight);
}