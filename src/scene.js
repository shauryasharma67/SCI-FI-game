import * as THREE from 'three';

export const scene = new THREE.Scene();

// 1. BEAUTIFUL GRADIENT SKY: Deep purple to night-blue
scene.background = new THREE.Color(0x050510); 

// 2. SCIFI FOG: Makes the world feel vast and prevents seeing the "edge"
scene.fog = new THREE.FogExp2(0x050510, 0.003); 

export const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});