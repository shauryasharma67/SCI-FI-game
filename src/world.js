import * as THREE from 'three';

export const collidableBoxes = []; 
const originalMatrices = [];
let cityMesh;

export function buildWorld(scene) {
    const buildingCount = 400;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshPhongMaterial({ shininess: 80, specular: 0x444444 });

    cityMesh = new THREE.InstancedMesh(geometry, material, buildingCount);
    const matrix = new THREE.Matrix4();
    const neonColors = [0xff007f, 0x00f3ff, 0xffd700, 0x00ff00, 0x8a2be2];

    for (let i = 0; i < buildingCount; i++) {
        const x = (Math.random() - 0.5) * 380;
        const z = (Math.random() - 0.5) * 380;
        const gridX = Math.round(x / 20) * 20;
        const gridZ = Math.round(z / 20) * 20;
        if (Math.abs(gridX) < 15 && Math.abs(gridZ) < 15) continue;

        const h = Math.random() * 80 + 20, w = Math.random() * 8 + 8, d = Math.random() * 8 + 8;
        matrix.makeTranslation(gridX, h / 2, gridZ).scale(new THREE.Vector3(w, h, d));
        cityMesh.setMatrixAt(i, matrix);
        originalMatrices[i] = { matrix: matrix.clone(), w, h, d, gridX, gridZ };

        const box = new THREE.Box3();
        box.min.set(gridX - w/2, 0, gridZ - d/2);
        box.max.set(gridX + w/2, h, gridZ + d/2);
        collidableBoxes[i] = box;
        cityMesh.setColorAt(i, new THREE.Color(neonColors[Math.floor(Math.random() * neonColors.length)]));
    }
    cityMesh.instanceMatrix.needsUpdate = true;
    cityMesh.instanceColor.needsUpdate = true;
    scene.add(cityMesh);

    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 256; floorCanvas.height = 256;
    const fCtx = floorCanvas.getContext('2d');
    fCtx.fillStyle = '#050510'; fCtx.fillRect(0,0,256,256);
    fCtx.strokeStyle = '#00f3ff'; fCtx.lineWidth = 2; fCtx.strokeRect(0,0,256,256);
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.repeat.set(50, 50); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshPhongMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI/2;
    scene.add(floor);
}

// FIX: This export stops the SyntaxError in main.js
export function updateWorld(delta) {
    // Logic for NPCs or moving world elements goes here
}

export function destroyBuilding(i) {
    if (!cityMesh || !collidableBoxes[i]) return;
    cityMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0,0,0));
    cityMesh.instanceMatrix.needsUpdate = true;
    collidableBoxes[i].makeEmpty();
}

export function rebuildCity() {
    originalMatrices.forEach((data, i) => {
        if (!data) return;
        cityMesh.setMatrixAt(i, data.matrix);
        if (collidableBoxes[i]) {
            collidableBoxes[i].min.set(data.gridX - data.w/2, 0, data.gridZ - data.d/2);
            collidableBoxes[i].max.set(data.gridX + data.w/2, data.h, data.gridZ + data.d/2);
        }
    });
    cityMesh.instanceMatrix.needsUpdate = true;
}

export function drawMinimap() {
    const canvas = document.getElementById('minimap'), ctx = canvas.getContext('2d');
    canvas.width = 400; canvas.height = 400;
    ctx.fillStyle = 'black'; ctx.fillRect(0,0,400,400);
    ctx.fillStyle = '#00f3ff';
    collidableBoxes.forEach(b => { if(b && !b.isEmpty()) ctx.fillRect(b.min.x + 200, b.min.z + 200, b.max.x-b.min.x, b.max.z-b.min.z); });
}

export function applyVortex(pos, radius) {
    collidableBoxes.forEach((box, i) => {
        if (box && !box.isEmpty() && box.getCenter(new THREE.Vector3()).distanceTo(pos) < radius) destroyBuilding(i);
    });
}