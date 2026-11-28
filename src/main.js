import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Create the scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202530);

// Create the camera
const camera = new THREE.PerspectiveCamera(
  90,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
// --- FIXED: Set initial camera position directly behind where the car will spawn ---
camera.position.set(1.6, 4, 9); 

// Create the renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// Add lighting
scene.add(new THREE.AmbientLight(0xffffff, 1));
const light = new THREE.DirectionalLight(0xffffff, 2.5); 
light.position.set(5, 10, 7); 
scene.add(light);

// --- Grass Coloured Plane ---
const planeWidth = 200;  
const planeLength = 200; 
const planeGeometry = new THREE.PlaneGeometry(planeWidth, planeLength); 
const planeMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x3b7a57,       
  roughness: 0.8,        
  metalness: 0.1,        
  side: THREE.DoubleSide
});
const groundPlane = new THREE.Mesh(planeGeometry, planeMaterial);
groundPlane.rotation.x = -Math.PI / 2; 
scene.add(groundPlane); 

// --- Car Pivot Group Setup ---
const carPivotGroup = new THREE.Group();
// --- FIXED: Set the group spawn point IMMEDIATELY so camera tracking works before loading finishes ---
carPivotGroup.position.set(1.6, 0, -5); 
carPivotGroup.rotation.y = 0; 
scene.add(carPivotGroup);

const loader = new GLTFLoader();
let cube;
let carRadius = 1.5; 

loader.load(
  '/models/okacar11.glb',
  function (gltf) {
    cube = gltf.scene;
    cube.scale.set(0.8, 0.8, 0.8);
    
    const box = new THREE.Box3().setFromObject(cube);
    const center = new THREE.Vector3();
    box.getCenter(center);
    
    // Center the geometry relative to the pivot group
    cube.position.x = -center.x;
    cube.position.z = -center.z;
    cube.position.y = -box.min.y; 

    // Rotate inner mesh 180 degrees so its front points forward
    cube.rotation.y = Math.PI; 
    
    carPivotGroup.add(cube);

    const size = new THREE.Vector3();
    box.getSize(size);
    carRadius = Math.max(size.x, size.z) / 2;
  }
);

// --- Trees Array & Collision Setup ---
const treesArray = [];
const treeCollisionRadius = 1.0; 

loader.load(
  '/models/tree.glb', 
  function (gltf) {
    const loadedScene = gltf.scene;
    loadedScene.scale.set(0.060, 0.050, 0.060);

    // Apply DoubleSide texture updates to clean up white leaf geometry card outlines
    loadedScene.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.side = THREE.DoubleSide;
        child.material.transparent = true;
        child.material.alphaTest = 0.5;
        child.material.needsUpdate = true;
      }
    });

    for (let i = 0; i < 40; i++) {
      const treeClone = loadedScene.clone();
      const x = (Math.random() - 0.5) * 160;
      const z = (Math.random() - 0.5) * 160;
      
      // Avoid spawning trees near the car (1.6, -3)
      const distToCar = Math.sqrt(Math.pow(x - 1.6, 2) + Math.pow(z - (-3), 2));
      if (distToCar < 15) continue;

      treeClone.position.set(x, 0, z);
      scene.add(treeClone);
      treesArray.push(treeClone.position);
    }
    console.log(`Spawned ${treesArray.length} trees successfully!`);
  }
);

// Basic Keyboard Input State
const keys = { w: false, s: false, a: false, d: false };
window.addEventListener('keydown', (e) => { if(e.key.toLowerCase() in keys) keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', (e) => { if(e.key.toLowerCase() in keys) keys[e.key.toLowerCase()] = false; });

// Animate the scene
function animate() {
requestAnimationFrame(animate);
  
  if (carPivotGroup) {
    const previousPosition = carPivotGroup.position.clone();

    if (cube) {
      let speed = 0;
      // Controls mapped precisely to the flipped vehicle mesh
      if (keys.w) speed = 0.4;   // Moves Forward
      if (keys.s) speed = -0.3;  // Moves Backward
      if (keys.a) carPivotGroup.rotation.y += 0.04;
      if (keys.d) carPivotGroup.rotation.y -= 0.04;

      carPivotGroup.translateZ(-speed);

      // Collision Detection Loop
      for (let i = 0; i < treesArray.length; i++) {
        const treePos = treesArray[i];
        const dx = carPivotGroup.position.x - treePos.x;
        const dz = carPivotGroup.position.z - treePos.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        
        if (distance < (carRadius + treeCollisionRadius)) {
          carPivotGroup.position.copy(previousPosition);
          break; 
        }
      }
    }

    // --- FIXED CAMERA ENGINE PIPELINE ---
    let targetCamera = new THREE.Vector3();
    
    // Put the camera perfectly centered (0), up (4), and well behind the car (16)
    const offset = new THREE.Vector3(0, 4, 16); 

    offset.applyQuaternion(carPivotGroup.quaternion);
    targetCamera.copy(carPivotGroup.position).add(offset);
    camera.position.lerp(targetCamera, 0.08);

    // --- FIXED LOOK-AT PIPELINE ---
    // Forces the lens to look slightly *ahead* of the car down its forward axis
    let targetLookAt = new THREE.Vector3(0, 1, -5); 
    targetLookAt.applyQuaternion(carPivotGroup.quaternion);
    targetLookAt.add(carPivotGroup.position);
    
    camera.lookAt(targetLookAt);
  }

  renderer.render(scene, camera);
}




animate();

// Handle window resizing
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
