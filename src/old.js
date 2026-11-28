import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let aha=document.getElementById("aha");
// Create the scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202530);

// Create the camera
const camera = new THREE.PerspectiveCamera(
  90,
  aha.clientWidth / aha.clientHeight,
  0.1,
  1000
);
/*camera.position.set(0, 3, 4);*/

// ---> PASTE FOG & MOON HERE <---
const skyColor = 0x1d222b;
scene.background = new THREE.Color(skyColor);
scene.fog = new THREE.FogExp2(skyColor, 0.0045);

const moonGeo = new THREE.SphereGeometry(18, 24, 24);
const moonMat = new THREE.MeshBasicMaterial({ color: 0xf4f1de, fog: false });
const moon = new THREE.Mesh(moonGeo, moonMat);
moon.position.set(180, 140, -350);
scene.add(moon);


// Create the renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(aha.clientWidth, aha.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;                  // <--- ADD HERE
renderer.shadowMap.type = THREE.PCFShadowMap;   
aha.appendChild(renderer.domElement);

// Add lighting
scene.add(new THREE.AmbientLight(0xffffff, 1.5));
const light = new THREE.DirectionalLight(0xffffff, 2.5); 
/*light.position.set(5, 10, 7); */
light.position.set(150, 300, 210); 
scene.add(light);
light.castShadow=true;
 light.shadow.mapSize.width = 2048;
light.shadow.mapSize.height = 2048;
light.shadow.camera.near = 10;
light.shadow.camera.far = 800;
const d = 310;
light.shadow.camera.left = -d;
light.shadow.camera.right = d;
light.shadow.camera.top = d;
light.shadow.camera.bottom = -d;
light.shadow.bias = -0.0005;
light.shadow.normalBias = 0.02;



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
groundPlane.rotation.x = -Math.PI / 2; 
scene.add(groundPlane); 

groundPlane.receiveShadow=true;



// --- Setup Variables ---
const loader = new GLTFLoader();
let playerCharacter = null;
let wheelFL = null, wheelFR = null, backWheels=null;//==goldcar
let fronts=null,backs=null; //cybertruck
let wheelf1fl=null,wheelf1fr=null,wheelf1backs=null;//==f1car
let bothead=null,botbody=null;//bot
let bufl=null,bufr=null,bubl=null,bubr=null;//buggycar
let sfl=null,sfr=null,sbl=null,sbr=null;//stylecar
let batbacks=null,batfronts=null;
const placedPositions = []; 
const count = 360;
const minRadius = 6.0; // Slightly increased distance to account for wide tree branches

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
/*
// 2. Load the Tree Model and scatter it across the map
loader.load('/models/newtree5.glb', (gltf) => {
        const rawTree = gltf.scene;

    // 1. Find the exact visual center of the tree mesh
    const box = new THREE.Box3().setFromObject(rawTree);
    const center = box.getCenter(new THREE.Vector3());

    // 2. Shift the visual mesh so its X and Z center sit directly on (0, 0)
    rawTree.position.set(-center.x, -box.min.y, -center.z);

    // 3. Wrap it inside a clean parent Group whose origin is guaranteed to be (0, 0, 0)
    const centeredTree = new THREE.Group();
    centeredTree.add(rawTree);

    // Distribute tree clones onto your pre-calculated positions
    for (let i = 0; i < placedPositions.length; i++) {
        const position = placedPositions[i];
        
        // Clone the master model structure safely
        const treeClone = centeredTree.clone();
        
        // Place tree cleanly on the floor (Y = 0) or offset depending on trunk design
        treeClone.position.set(position.x, 0, position.z);
        
        // Optional: Randomize rotation slightly so trees don't look identical
        treeClone.rotation.y = Math.random() * Math.PI * 2;
        // Optional: Scale trees slightly down/up if your Blender file is too massive
        treeClone.scale.set(3.6, 4.5, 3.6); 
        scene.add(treeClone);  }

    // 3. load coins
    loadCoins();
}); */
// 1. Configure your 3 tree models, their visual scales [x, y, z], and trunk collision radii
const treeConfigs = [
    { path: './public/models/newtree5.glb', scale: [3.6, 4.5, 3.6], trunkRadius: 0.5},
    { path: './public/models/newtree.glb',    scale: [1,2, 1], trunkRadius: 0.6 }, // Update path/scale/radius
    { path: './public/models/newtree4.glb',    scale: [3, 3.5, 3], trunkRadius: 0.3 }  // Update path/scale/radius
];

// 2. Load all 3 models simultaneously
Promise.all(treeConfigs.map(cfg => loader.loadAsync(cfg.path)))
    .then((gltfs) => {
        // Assign each of the 360 positions to one of the 3 tree types
        const buckets = treeConfigs.map(() => []);

        for (let i = 0; i < placedPositions.length; i++) {
            const typeIndex = Math.floor(Math.random() * treeConfigs.length);
            
            // Save the exact trunkRadius onto placedPositions for your car collision check
            placedPositions[i].radius = treeConfigs[typeIndex].trunkRadius;
            buckets[typeIndex].push(placedPositions[i]);
        }

        const dummy = new THREE.Object3D();

        // 3. Build centered InstancedMesh(es) for each tree model
        gltfs.forEach((gltf, typeIndex) => {
            const rawTree = gltf.scene;
            const config = treeConfigs[typeIndex];
            const positionsForThisTree = buckets[typeIndex];

            if (positionsForThisTree.length === 0) return;

            // Center the entire tree (trunk + leaves together) using Box3
            const box = new THREE.Box3().setFromObject(rawTree);
            const center = box.getCenter(new THREE.Vector3());
            rawTree.position.set(-center.x, -box.min.y, -center.z);

            const centeredTree = new THREE.Group();
            centeredTree.add(rawTree);
            centeredTree.updateMatrixWorld(true);

            // Pre-generate Y rotations so separate bark & leaf meshes stay aligned
            const rotations = positionsForThisTree.map(() => Math.random() * Math.PI * 2);

            // Traverse finds ALL meshes (works for both 1-mesh and 2-mesh trees)
            centeredTree.traverse((child) => {
                if (child.isMesh) {
                    const centeredGeo = child.geometry.clone();
                    centeredGeo.applyMatrix4(child.matrixWorld);

                    const instancedMesh = new THREE.InstancedMesh(
                        centeredGeo,
                        child.material,
                        positionsForThisTree.length
                    );

                    for (let i = 0; i < positionsForThisTree.length; i++) {
                        const pos = positionsForThisTree[i];

                        dummy.position.set(pos.x, 0, pos.z);
                        dummy.rotation.set(0, rotations[i], 0);
                        dummy.scale.set(...config.scale);
                        dummy.updateMatrix();

                        instancedMesh.setMatrixAt(i, dummy.matrix);
                    }

                    instancedMesh.instanceMatrix.needsUpdate = true;
                    scene.add(instancedMesh);
                    instancedMesh.castShadow = true;   
instancedMesh.receiveShadow = true;

                }
            });
        });

        // 4. Load coins after all 3 tree types are placed
        loadCoins();
    })
    .catch((error) => {
        console.error('Error loading trees:', error);
    });


function getSafeCoinPosition() {
    let randomX, randomZ;
    let isOverlapping = true;
    let safetyCounter = 0;
    const minTreeGap = 2.6; // Clears the trunk radius and car width cleanly

    while (isOverlapping && safetyCounter < 300) {
        randomX = (Math.random() - 0.5) * 560;
        randomZ = (Math.random() - 0.5) * 560;
        isOverlapping = false;
        safetyCounter++;

        // 1. CHECK TREE OVERLAPS
        for (let j = 0; j < placedPositions.length; j++) {
            const tree = placedPositions[j];
            const distanceToTree = Math.sqrt(Math.pow(randomX - tree.x, 2) + Math.pow(randomZ - tree.z, 2));
            if (distanceToTree < minTreeGap) { isOverlapping = true; break; }
        }

        if (isOverlapping) continue;

        // 2. CHECK 20-UNIT COIN SPACING
        for (let j = 0; j < coinPositions.length; j++) {
            const existingCoin = coinPositions[j];
            const distanceToCoin = Math.sqrt(Math.pow(randomX - existingCoin.x, 2) + Math.pow(randomZ - existingCoin.z, 2));
            if (distanceToCoin < minCoinGap) { isOverlapping = true; break; }
        }
    }
    return { x: randomX, z: randomZ };
}

let masterCoinModel = null; 
function loadCoins() {
    loader.load('./public/models/gold.glb', (gltf) => {
        masterCoinModel = gltf.scene;

        for (let i = 0; i < totalCoinsInGame; i++) {
            const pos = getSafeCoinPosition();
            coinPositions.push(pos);

            const coinClone = masterCoinModel.clone();
            coinClone.position.set(pos.x, 3.0, pos.z);
            coinClone.scale.set(20, 10, 20);
            coinClone.rotation.x=Math.PI/2;
            scene.add(coinClone);
            activeCoins.push(coinClone);

            // Create the glowing yellow light beam cylinder
            const beamGeometry = new THREE.CylinderGeometry(0.45, 0.45, 300, 6);
            const beamMaterial = new THREE.MeshBasicMaterial({
                color: 0xFFDE00,
                transparent: true,
                opacity: 0.35,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const beamMesh = new THREE.Mesh(beamGeometry, beamMaterial);
            beamMesh.position.set(pos.x, 150.0, pos.z);
            scene.add(beamMesh);
            activeBeams.push(beamMesh);
        }

        // Chain load fences right after coins finish loading
        loadFences();
    });
}



// --- NEW FENCE REPLICATION FUNCTION ---
function loadFences() {
    loader.load('./public/models/woodfence.glb', (gltf) => {
        const baseFence = gltf.scene;
        
        // Adjust this number based on how long a single segment of your Sketchfab fence model is!
        // (Example: If the fence model is 5 units long in Blender, set this to 5)
        const fenceSegmentLength = 1.10; 
        
        const halfMap = 300; // Since map is 600x600, bounds run from -300 to +300

        // Loop from one corner of the map to the other along the edge lengths
        for (let pos = -halfMap; pos <= halfMap; pos += fenceSegmentLength) {
            
            // Side A: Top Wall (Z = -300)
            const fenceTop = baseFence.clone();
            fenceTop.scale.set(4,4,1);
            fenceTop.position.set(pos, 0, -halfMap);
            fenceTop.rotation.y = -Math.PI/2;
            scene.add(fenceTop);

            // Side B: Bottom Wall (Z = 300)
            const fenceBottom = baseFence.clone();
            fenceBottom.scale.set(4,4,1);
            fenceBottom.position.set(pos, 0, halfMap);
            fenceBottom.rotation.y = Math.PI/2;
            scene.add(fenceBottom);

            // Side C: Left Wall (X = -300)
            const fenceLeft = baseFence.clone();
            fenceLeft.scale.set(4,4,1)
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
let zcamerapos=   7;


let carsettings=[{file:'./public/models/okacar11.glb',y:1.15,scale:[1,1,1]},{file:'./public/models/realcybertruck.glb',y:1.02,scale:[1,1,1]},{file:'./public/models/f1car.glb',y:0.95,scale:[1.5,1.5,1.5]}
,{file:'./public/models/bot.glb',y:1.08,scale:[1.05,1.05,1.05]},
{file:'./public/models/buggycar.glb',y:1.08,scale:[1.10,1.10,1.35]},
{file:'./public/models/style.glb',y:1.08,scale:[1,1,1.15]},
{file:'./public/models/batpro1.glb',y:0.85,scale:[1,1,1]}]
let selectedcar=0;
// localStorage.setItem('selectedcar',selectedcar); 



let selectedcarplay = Number(localStorage.getItem('selectedcar')) || 0; 
selectedcar=selectedcarplay;
let settings=carsettings[selectedcar];

function loadCar() {
    loader.load(settings.file, (gltf) => {
        const carModel = gltf.scene;
         carModel.rotation.y=Math.PI;
        playerCharacter = new THREE.Group();
        


        const box = new THREE.Box3().setFromObject(carModel);
        const center = new THREE.Vector3();
        box.getCenter(center);
                        //wheelFL = carModel.getObjectByName('wheelfl');
       // wheelFR = carModel.getObjectByName('wheelfr');
        //backWheels = carModel.getObjectByName('backwheels');

        
        carModel.position.x = -center.x;
        carModel.position.y = -center.y;
        carModel.position.z = -center.z ;
if(selectedcar==6){
    carModel.rotation.y= -Math.PI/2;
}
        playerCharacter.add(carModel);
        carModel.traverse((node) => {
    if (node.isMesh) {
        node.castShadow = true;
    }
});

        //goldcar
     if(selectedcar==0){
                             wheelFL = carModel.getObjectByName('wheelfl');
        wheelFR = carModel.getObjectByName('wheelfr');
        backWheels = carModel.getObjectByName('backwheels');}

        //cybertruck
        if(selectedcar==1){
        fronts=carModel.getObjectByName('fronts');
        backs=carModel.getObjectByName('backs');}
        //f1car
        if(selectedcar==2){
       wheelf1fl=carModel.getObjectByName('wheelf1fl');
         wheelf1fr=carModel.getObjectByName('wheelf1fr');
            wheelf1backs=carModel.getObjectByName('wheelf1backs');}
//bot
        if(selectedcar==3){
           bothead=carModel.getObjectByName('bothead');
         botbody=carModel.getObjectByName('botbody');
}
//buggycar
        if(selectedcar==4){
                bufl=carModel.getObjectByName('buggyfl');
         bufr=carModel.getObjectByName('buggyfr');
            bubl=carModel.getObjectByName('buggybl');
            bubr=carModel.getObjectByName('buggybr');
        }
 //stylecar
 if(selectedcar==5){
                    sfl=carModel.getObjectByName('stylefl');
         sfr=carModel.getObjectByName('stylefr');
            sbl=carModel.getObjectByName('stylebl');
            sbr=carModel.getObjectByName('stylebr');
 }       
//bot
        if(selectedcar==6){
           batfronts=carModel.getObjectByName('batfronts');
         batbacks=carModel.getObjectByName('batbacks');
}

        


        playerCharacter.position.x=0;
        playerCharacter.position.z=-1;
        playerCharacter.position.y=settings.y; 
        playerCharacter.scale.set(...settings.scale);

        playerCharacter.rotation.y = Math.PI;
        
        // FIXED: Initialized here right after playerCharacter is built so it doesn't read null on startup
        prero = playerCharacter.rotation.y; 

        scene.add(playerCharacter);
            
        // Run the main game loops now that all geometries exist
        animate();
});
}



//for coins
let coinsCollected = 0; 
const totalCoinsInGame = 8;
const activeCoins = []; 
const activeBeams = []; 
const coinPositions = []; 
const minCoinGap = 20.0; 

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


//displayboard speed update
function speedo(){
let Sspeed=document.getElementById("Sspeed");
Sspeed.textContent=Math.abs(Math.round(speed*4))}
const speedinterval=setInterval(speedo,1000);

let targ=1;
let prero = 0; 

let t=1;
let a=1;
 /*
let targ=1;
let zcp=7;
//+180 or -180 ACCUMULATOR 
let t=1;
let a=1;
let accuro=0;
let camro=0;
// Set to a basic number placeholder initially to avoid boot crashes
function updatecamera(){
    let diff = playerCharacter.rotation.y-prero;
    accuro += diff;
    prero = playerCharacter.rotation.y;
    if(accuro>=Math.PI){
        camro+=Math.PI;
   if(zcp== -7){
zcp= 7 }
   else if(zcp==7){
    zcp= -7 }
  accuro-=Math.PI;  }
    else if (accuro<= -Math.PI){
        camro -= Math.PI;
if(zcp== -7){
zcp= 7 }
   else if(zcp==7){
    zcp= -7 }
        accuro += Math.PI;}
camera.rotation.y= THREE.MathUtils.lerp(camera.rotation.y,camro,0.05);}  */

// ---- smooth chase camera ----
           // skip this line if you already have a clock
const CAM_DIST = 7, CAM_HEIGHT = 2.5;
let camAngle = 0, camInit = false;
const camWant = new THREE.Vector3();
const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

function updatecamera(dt) {
  const p = playerCharacter.position;
  const h = playerCharacter.rotation.y;

  if (!camInit) {
    camAngle = h;
    camera.position.set(p.x + Math.sin(h) * CAM_DIST, p.y + CAM_HEIGHT, p.z + Math.cos(h) * CAM_DIST);
    camInit = true;
  }

  camAngle += wrapAngle(h - camAngle) * (1 - Math.exp(-2 * dt));

  camWant.set(
    p.x + Math.sin(camAngle) * CAM_DIST,
    p.y + CAM_HEIGHT,
    p.z + Math.cos(camAngle) * CAM_DIST
  );
  camera.position.lerp(camWant, 1 - Math.exp(-8 * dt));

  camera.lookAt(p.x - Math.sin(camAngle) * 3, p.y + 1, p.z - Math.cos(camAngle) * 3);
}

//again game
function againback(){
  window.location.href="index.html"
}
//TIMER
let start=performance.now();
let duration=50;


//acceleration variables
const clock = new THREE.Clock();
let speed = 0;
let maxSpeed = 35;       // Kept at your safe target limit
let acceleration =15;   // Ramps up smoothly
let braking = 25;        // Stops quickly
let deceleration = 10;   // Rolls slowly to a stop when you let go




let remainingtime;
let isforward;
let isbackward;
let isleft;
let isright;

window.forwardrun=function(){
    isforward=1;
}
window.forwardstop=function(){
    isforward=0;
}
window.backrun=function(){
    isbackward=1;
}
window.backstop=function(){
    isbackward=0;
}
window.leftrun=function(){
    isleft=1;
}

window.leftstop=function(){
    isleft=0;
}

window.rightrun=function(){
    isright=1;
}

window.rightstop=function(){
    isright=0;
}

let isPaused = false;
let pauseStart = 0;


let gamecard=document.getElementById("gamecard");
let gameover=document.getElementById("gameover");
window.onplaycard=function(){
gamecard.style.display="flex";
gameover.style.display="flex";
    if (!isPaused) {
        isPaused = true;
        pauseStart = performance.now(); // Record exact moment of pause
    }

}
window.resume=function(){
    gamecard.style.display="none";
gameover.style.display="none";
    if (isPaused) {
        isPaused = false;
        // Add the paused duration to 'start' so the timer picks up where it left off
        start += (performance.now() - pauseStart); 
    }
}




function animate() {
    requestAnimationFrame(animate);

   //TIMER
   let elapse=( performance.now()-start)/1000;
    remainingtime=Math.max(0,Math.ceil(duration-elapse));
   let timer=document.getElementById("stimer");
   timer.textContent=remainingtime;


if(remainingtime ==0){
    let over=document.getElementById("gameover");
    over.style.display="flex";
    let gameoverscore=document.getElementById("gameovercsore");
    gameoverscore.textContent=coinsCollected*5;
    

}   





    if (!playerCharacter) return;
    // dt measures the exact fraction of a second that passed between frames (around 0.016s)
    let dt = Math.min(clock.getDelta(), 0.05);
    const turnSpeed = 0.03; 




    // --- 3. ACCELERATION / BRAKING STATE CALCULATIONS ---
    // W - Forward Acceleration / Braking from reverse
   /* if ((keys.w) || (window.f<4500 && window.f>3500 && window.b<2300 && window.b>1500) ) */

        if ((keys.s) || window.f<200 && window.b>1500 && window.b<2300 || isbackward ) 
         {
        if (speed > 0) {       
              speed -= braking * dt;
        } else {
            
             speed -=acceleration * dt;
        }
    }


    // S - Reverse Acceleration / Braking from forward
 /*   else if ((keys.s) || window.f<200 && window.b>1500 && window.b<2300) */

        else if ((keys.w) || (window.f<4500 && window.f>3500 && window.b<2300 && window.b>1500) || isforward)
        {
        if (speed < 0) {
            
              speed += braking * dt;
        } else {
        
               speed += deceleration* dt;
        }
    }
    // No Key Pressed - Natural Friction Deceleration
    else {
speed -= Math.sign(speed)*deceleration*dt;
    }

    // Lock the speed so it never exceeds your max boundaries
    speed = THREE.MathUtils.clamp(speed, -maxSpeed, maxSpeed);
  //  let targetSteerAngle =0.02;
    let nextX = playerCharacter.position.x;
    let nextZ = playerCharacter.position.z;
    let nextRotationY = playerCharacter.rotation.y;

    if ((keys.a) || (window.l<2300 && window.l>1500 && window.r<100) || isleft){ nextRotationY += turnSpeed;
        //targetSteerAngle= 0.4;
        }
    if ((keys.d) || (window.l>1500 && window.l<2300 && window.r>3700 && window.r<4100) || isright) {nextRotationY -= turnSpeed;
     //   targetSteerAngle= -0.4;

    }
        // We multiply the final speed by dt to get the exact movement value for this specific frame
    nextX -= Math.sin(nextRotationY) * speed * dt;
    nextZ -= Math.cos(nextRotationY) * speed * dt;
    //activeCoins.rotation.y += 2;
    

    if (speed !== 0) {
          //goldcar
      if(selectedcar==0){    
        if (wheelFL) wheelFL.rotation.x += speed * dt * 0.5;
        if (wheelFR) wheelFR.rotation.x += speed * dt * 0.5;
        if (backWheels) backWheels.rotation.x += speed * dt * 0.5;}
        //cybertruck
      if(selectedcar==1){  
        if(fronts)fronts.rotation.x-=speed*dt*0.5;
      if (backs) backs.rotation.x -= speed * dt * 0.5;
      }
          //f1car
      if(selectedcar==2){
                 if (wheelf1fl) wheelf1fl.rotation.y -= speed * dt * 0.5;
        if (wheelf1fr) wheelf1fr.rotation.y -= speed * dt * 0.5;
        if (wheelf1backs) wheelf1backs.rotation.y-= speed * dt * 0.5;
        
    }
          if(selectedcar==3){
            //     if (bothead) bothead.rotation.y -= speed * dt * 0.5;
        if (botbody) botbody.rotation.x -= speed * dt * 0.5;}
    if(selectedcar==4){
                         if (bufl) bufl.rotation.x -= speed * dt * 0.5;
        if (bufr) bufr.rotation.x -= speed * dt * 0.5;
        if (bubl) bubl.rotation.x -= speed * dt * 0.5;
                if (bubr) bubr.rotation.x -= speed * dt * 0.5;

    }
        if(selectedcar==5){
                         if (sfl) sfl.rotation.x -= speed * dt * 0.5;
        if (sfr) sfr.rotation.x -= speed * dt * 0.5;
        if (sbl) sbl.rotation.x-= speed * dt * 0.5;
                if (sbr) sbr.rotation.x -= speed * dt * 0.5;

    }
     if(selectedcar==6){
        if (batfronts) batfronts.rotation.z -= speed * dt * 0.5;
        if (batbacks) batbacks.rotation.z -= speed * dt * 0.5;
    }
    }

  




  
  /*  // Collision Check against obstacles
    let pathIsBlocked = false;
    const carHalfWidth = 1.3;   
    const carHalfLength = 2.75;  
    const treeTrunkRadius = 0.5; // Replaced cube half-size with typical trunk physical thickness
/*
// Temporary debug visual: draws the EXACT collision box your car checks
const debugGeo = new THREE.PlaneGeometry(treeTrunkRadius * 2, treeTrunkRadius * 2);
debugGeo.rotateX(-Math.PI / 2);
const debugMat = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true });

for (let i = 0; i < placedPositions.length; i++) {
    const debugBox = new THREE.Mesh(debugGeo, debugMat);
    debugBox.position.set(placedPositions[i].x, 0.05, placedPositions[i].z);
    scene.add(debugBox);
}*/


   /* const distanceVector = new THREE.Vector3();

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
    } */
   // Collision Check against obstacles
let pathIsBlocked = false;
const carHalfWidth = 1.3;   
const carHalfLength = 2.75;  
const defaultTreeRadius = 0.6; // Fallback before models finish loading

const distanceVector = new THREE.Vector3();

for (let i = 0; i < placedPositions.length; i++) {
    const hurdle = placedPositions[i];
    const currentRadius = hurdle.radius || defaultTreeRadius; // Uses each tree's specific trunkRadius

    distanceVector.set(hurdle.x - nextX, 0, hurdle.z - nextZ);
    distanceVector.applyAxisAngle(new THREE.Vector3(0, 1, 0), -nextRotationY);

    const localDiffX = Math.abs(distanceVector.x);
    const localDiffZ = Math.abs(distanceVector.z);

    if (localDiffX < (carHalfWidth + currentRadius) && localDiffZ < (carHalfLength + currentRadius)) {
        pathIsBlocked = true;
        break; 
    }
}

    // --- COLLISION TYPE B: NEW FENCE BOUNDARY CHECK ---
    // The land area ends at 300. We subtract 4 units so the car stops before the fence meshes.
    const mapLimit = 300 - 2.8; 
    if (Math.abs(nextX) > mapLimit || Math.abs(nextZ) > mapLimit) {

        pathIsBlocked = true;
    }
    // 3. EXECUTE POSITION ASSIGNMENTS ONLY IF COMPLETELY SAFE
    if (!pathIsBlocked) {
        playerCharacter.position.x = nextX;
        playerCharacter.position.z = nextZ;
        playerCharacter.rotation.y = nextRotationY;
    }
    else{
                // 1. Physically nudge the car backward out of the hit-box along its own angle
        const knockback = 0.6;
        playerCharacter.position.x += Math.sin(playerCharacter.rotation.y) * knockback * Math.sign(speed);
        playerCharacter.position.z += Math.cos(playerCharacter.rotation.y) * knockback * Math.sign(speed);
  /*   let aaa=1; 
     let shake=0;
     shake *= Math.exp(-6 * dt);    
      let ib=setInterval(()=>{
if(aaa==1){
        
        camera.position.x+=0.5;
       camera.position.y+=0.5;
    aaa=0;
    }
        else if(aaa==0){
      
      camera.position.x-=0.5;
      camera.position.y-=0.5;
            aaa=2;
        }
        else if(aaa==2){
            camera.position.x-=0.5;
                  camera.position.y-=0.5;
            aaa=3;
        }
        else if(aaa==3){
              camera.position.x+=0.5;
              camera.position.y+=0.5;
              aaa=4;
        }
else {
    clearInterval(ib)
}
    },20) */

        
      
        // 2. Reverse the momentum for a clean bounce recoil
        speed = -speed * 0.5;

    }

//for coins
  const collectionRadius = 2.0; 

    for (let i = 0; i < coinPositions.length; i++) {
        const coinMesh = activeCoins[i];
        const coinPos = coinPositions[i];

        // Spin the coins around on their Y axis frame-by-frame
       if (coinMesh) coinMesh.rotation.z += 2.0 * dt;

        // Check proximity distance metrics to player vehicle coordinates
        const distanceToCar = Math.sqrt(
            Math.pow(playerCharacter.position.x - coinPos.x, 2) +
            Math.pow(playerCharacter.position.z - coinPos.z, 2)
        );

        // Collect and respawn trigger
        if (distanceToCar < collectionRadius) {

            coinsCollected += 1;
        duration=duration+5;
        console.log(typeof coinsCollected);
            let highestinsh=Number(localStorage.getItem("highestinsh"));
             if (coinsCollected*5>highestinsh){
                localStorage.setItem("highestinsh",coinsCollected*5);
             }
            let currentCoins = Number(localStorage.getItem("totalcoinsinsh")) || 0;


let updatedCoins = currentCoins + coinsCollected*5;


localStorage.setItem("totalcoinsinsh", updatedCoins);


            const newPos = getSafeCoinPosition();
            coinPositions[i] = newPos;
            
            if (coinMesh) coinMesh.position.set(newPos.x, 1.0, newPos.z);
            if (activeBeams[i]) activeBeams[i].position.set(newPos.x, 150.0, newPos.z);
        }
    }



 
  /*  camera.position.x = playerCharacter.position.x ;
    camera.position.y = playerCharacter.position.y + 2.5;
    camera.position.z = playerCharacter.position.z +zcp;*/
  
 //coins collection update
 let coinscollection=document.getElementById("scoins");
 coinscollection.textContent=coinsCollected*5;

 light.position.set(
    playerCharacter.position.x + 150,
    300,
    playerCharacter.position.z + 210
);
light.target.position.copy(playerCharacter.position);
light.target.updateMatrixWorld();

   
  updatecamera(dt);
    /*camera.rotation.y=THREE.MathUtils.lerp(camera.rotation.y,camro,0.05);   */ 
    renderer.render(scene, camera); 
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
