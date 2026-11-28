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
camera.position.set(0, 3, 4);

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
const planeWidth = 600;  
const planeLength = 600; 
const planeGeometry = new THREE.PlaneGeometry(planeWidth, planeLength); 
const planeMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x3b7a57,       
  roughness: 0.8,        
  metalness: 0.1,        
  side: THREE.DoubleSide
});
const groundPlane = new THREE.Mesh(planeGeometry, planeMaterial);
groundPlane.rotation.x = Math.PI / 2; 
scene.add(groundPlane); 

// --- Setup Variables ---
const loader = new GLTFLoader();
let playerCharacter = null;
let wheelFL = null, wheelFR = null, backWheels = null;
const placedPositions = []; 
const count = 360;
const minRadius = 6.0; 

// 1. First, compute your random safe positions globally
for (let i = 0; i < count; i++) {
    let randomX, randomZ;
    let isOverlapping = true;
    let safetyCounter = 0; 

    while (isOverlapping && safetyCounter < 100) {
        randomX = (Math.random() - 0.5) * 600;
        randomZ = (Math.random() - 0.5) * 600;
        
        isOverlapping = false; 
        safetyCounter++;

        for (let j = 0; j < placedPositions.length; j++) {
            const existing = placedPositions[j];
            const distance = Math.sqrt(
                Math.pow(randomX - existing.x, 2) + 
                Math.pow(randomZ - existing.z, 2)
            );

            if (distance < minRadius) {
                isOverlapping = true; 
                break; 
            }
        }
    }
    placedPositions.push({ x: randomX, z: randomZ });
}

// 2. Load the Tree Model and scatter it across the map
loader.load('/models/newtree.glb', (gltf) => {
    const baseTree = gltf.scene;

    for (let i = 0; i < placedPositions.length; i++) {
        const position = placedPositions[i];
        const treeClone = baseTree.clone();
        treeClone.position.set(position.x, 0, position.z);
        treeClone.rotation.y = Math.random() * Math.PI * 2;
        treeClone.scale.set(0.9, 0.9, 0.9); 
        scene.add(treeClone);
    }

    // 3. load fences are trees
    loadFences();
});

// --- NEW FENCE REPLICATION FUNCTION ---
function loadFences() {
    loader.load('/models/woodfence.glb', (gltf) => {
        const baseFence = gltf.scene;
        const fenceSegmentLength = 1.10; 
        const halfMap = 300; 

        for (let pos = -halfMap; pos <= halfMap; pos += fenceSegmentLength) {
            
            // Side A: Top Wall (Z = -300)
            const fenceTop = baseFence.clone();
            fenceTop.scale.set(4,4,1);
            fenceTop.position.set(pos, 0, -halfMap);
            fenceTop.rotation.y = -Math.PI/2;
            scene.add(fenceTop);

            // Side B: Bottom Wall (Z = 300)
            const fenceBottom = baseFence.clone();
            fenceBottom.position.set(pos, 0, halfMap);
            fenceBottom.rotation.y = Math.PI;
            scene.add(fenceBottom);

            // Side C: Left Wall (X = -300)
            const fenceLeft = baseFence.clone();
            fenceLeft.scale.set(4,4,1);
            fenceLeft.position.set(-halfMap, 0, pos);
            fenceLeft.rotation.y = 0;
            scene.add(fenceLeft);

            // Side D: Right Wall (X = 300)
            const fenceRight = baseFence.clone();
            fenceRight.position.set(halfMap, 0, pos);
            fenceRight.scale.set(4,4,1);
            fenceRight.rotation.y = Math.PI;
            scene.add(fenceRight);
        }

        // 4. Finally, load the player vehicle
        loadCar();
    });
}

function loadCar() {
    loader.load('/models/okacar11.glb', (gltf) => {
        const carModel = gltf.scene;

        playerCharacter = new THREE.Group();
        
        const box = new THREE.Box3().setFromObject(carModel);
        const center = new THREE.Vector3();
        box.getCenter(center);
        
        carModel.position.x = -center.x;
        carModel.position.y = -center.y;
        carModel.position.z = -center.z ;
        
        // Removed the carModel mesh rotation to prevent camera alignment glitching
        playerCharacter.add(carModel);
        
        wheelFL = carModel.getObjectByName('wheelfl');
        wheelFR = carModel.getObjectByName('wheelfr');
        backWheels = carModel.getObjectByName('backwheels');

        playerCharacter.position.set(0, 1.15, -240); 
        playerCharacter.scale.set(1,1,1);
        
        // Kept at 0 so car faces forward down the coordinate system path
        playerCharacter.rotation.y = Math.PI; 
        
        // --- NO MATH CAMERA LOCK ---
        // Places camera 7 units behind the bumper, 2.5 units above the roof safely
        camera.position.set(0, 2.5, -9);
        // Look straight forward relative to the vehicle container box
        camera.rotation.set(-0.25, Math.PI, 0); 
        
        // Glue camera directly inside the player container group!
        playerCharacter.add(camera);

        scene.add(playerCharacter);

        animate();
    });
}

// Input Systems
const keys = { w: false, a: false, s: false, d: false };

window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase(); 
    if (key in keys) keys[key] = true;
});

window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key in keys) keys[key] = false;
});

function animate() {
    requestAnimationFrame(animate);

    if (!playerCharacter) return;

    const speed = 0.4;
    const turnSpeed = 0.03; 

    let nextX = playerCharacter.position.x;
    let nextZ = playerCharacter.position.z;
    let nextRotationY = playerCharacter.rotation.y;

    if (keys.a) nextRotationY += turnSpeed;
    if (keys.d) nextRotationY -= turnSpeed;

    if (keys.w) {
        // FIXED INVERSION: Changed sign to '+' to move forward down the view path correctly
        nextX += Math.sin(nextRotationY) * speed;
        nextZ += Math.cos(nextRotationY) * speed;
        if (wheelFL) wheelFL.rotation.x += 0.1;
        if (wheelFR) wheelFR.rotation.x += 0.1;
        if (backWheels) backWheels.rotation.x += 0.1;
    }
    if (keys.s) {
        // FIXED INVERSION: Changed sign to '-' to reverse backward smoothly
        nextX -= Math.sin(nextRotationY) * speed;
        nextZ -= Math.cos(nextRotationY) * speed;
        if (wheelFL) wheelFL.rotation.x -= 0.1;
        if (wheelFR) wheelFR.rotation.x -= 0.1;
        if (backWheels) backWheels.rotation.x -= 0.1;
    }

    // Collision Check against obstacles
    let pathIsBlocked = false;
    const carHalfWidth = 1.3;   
    const carHalfLength = 2.75;  
    const treeTrunkRadius = 0.6; 

    const distanceVector = new THREE.Vector3();

    for (let i = 0; i < placedPositions.length; i++) {
        const hurdle = placedPositions[i];

        distanceVector.set(hurdle.x - nextX, 0, hurdle.z - nextZ);
        distanceVector.applyAxisAngle(new THREE.Vector3(0, 1, 0), -nextRotationY);

        const localDiffX = Math.abs(distanceVector.x);
        const localDiffZ = Math.abs(distanceVector.z);

        if (localDiffX < (carHalfWidth + treeTrunkRadius) && localDiffZ < (carHalfLength + treeTrunkRadius)) {
            pathIsBlocked = true;
            break; 
        }
    }

    // Outer Boundary Wall Safety restraint Check (±300 units)
    const wallBuffer = 3.5;
    if (Math.abs(nextX) > (300 - wallBuffer) || Math.abs(nextZ) > (300 - wallBuffer)) {
        pathIsBlocked = true;
    }

    if (!pathIsBlocked) {
        playerCharacter.position.x = nextX;
        playerCharacter.position.z = nextZ;
        playerCharacter.rotation.y = nextRotationY;
    }

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
