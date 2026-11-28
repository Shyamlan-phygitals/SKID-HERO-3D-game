import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
  

const container = document.getElementById('container');


// 1. Set up a simple showroom scene, camera, light, and renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
camera.position.set(0, 2, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true,alpha:true });
const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

renderer.setSize(container.clientWidth, container.clientHeight);
container.appendChild(renderer.domElement);


// 1. Soft base fill light (sky color, ground color, intensity)
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.5);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

// 2. Main "sun/spotlight" to create highlights and 3D depth
const dirLight = new THREE.DirectionalLight(0xffffff, 3);
dirLight.position.set(5, 10, 7);
scene.add(dirLight);

// 3. Back rim light to highlight the car's edges & spoiler
const backLight = new THREE.DirectionalLight(0xffffff, 1.5);
backLight.position.set(-5, 5, -7);
scene.add(backLight);


const loader = new GLTFLoader();
const carviews = [
   './public/models/okacar11.glb',
   './public/models/realcybertruck.glb',
   './public/models/f1car.glb',
  './public/models/bot.glb',
  './public/models/buggycar.glb',
  './public/models/style.glb',
  './public/models/batpro1.glb'
];

let currentPreview = null;
let selectedCar = 0; // Default selection
let carnd=document.getElementById("carnamesdisplay");


  
 // localStorage.setItem('selectedcar', selectedCar);
window.leftone=function(){
  if(selectedCar<6){
    selectedCar=selectedCar+1;
    loadcar(selectedCar);
  }
  else{
    selectedCar=0;
    loadcar(selectedCar);
  }
}
window.rightone=function(){
if(selectedCar>0){
  selectedCar=selectedCar-1;
loadcar(selectedCar);
}
else{
  selectedCar=6;
  loadcar(selectedCar);
}}

          const carrend = new THREE.Group();
    scene.add(carrend);

function loadcar(currentcar){    
  localStorage.setItem('selectedcar', selectedCar);
  //REMOVE PREVIOUS MODELS ORRR CAR!
    while(carrend.children.length>0){
      carrend.remove(carrend.children[0])
    }
  loader.load(carviews[currentcar], (gltf) => {
    currentPreview = gltf.scene;


            const box = new THREE.Box3().setFromObject(currentPreview);
            const center = new THREE.Vector3();
            box.getCenter(center);
                  currentPreview.position.x = -center.x;
        currentPreview.position.y = -center.y;
      currentPreview.position.z = -center.z ;
         carrend.add(currentPreview);
         carrend.position.set(0,2,-1);
         carrend.scale.set(0.8,0.8,0.80);

  });
}
loadcar(selectedCar)

window.ogposb=function(){
  if(carrend) carrend.rotation.x=0;
   if(carrend) carrend.rotation.z=0;
}

let i1,i2,i3,i4,i5,i6;
let xmin=document.getElementById("xmin");
let xplus=document.getElementById("xplus");
let ymin=document.getElementById("ymin");
let yplus=document.getElementById("yplus");
let zmin=document.getElementById("zmin");
let zplus=document.getElementById("zplus");

xmin.addEventListener("pointerdown",(event)=>
{ i1=setInterval(()=>{ if(carrend)carrend.rotation.x-=0.01},25);
})
xmin.addEventListener("pointerup",(event)=>
clearInterval(i1)
)
xmin.addEventListener("pointerleave",(event)=>
clearInterval(i1)
)
xmin.addEventListener("pointercancel",(event)=>
clearInterval(i1)
)

xplus.addEventListener("pointerdown",(event)=>
{ i2=setInterval(()=>{ if(carrend)carrend.rotation.x+=0.01},25);
})
xplus.addEventListener("pointerup",(event)=>
clearInterval(i2)
)
xplus.addEventListener("pointerleave",(event)=>
clearInterval(i2)
)
xplus.addEventListener("pointercancel",(event)=>
clearInterval(i2)
)

ymin.addEventListener("pointerdown",(event)=>
{ i3=setInterval(()=>{if(carrend) carrend.rotation.y-=0.01},25);
})
ymin.addEventListener("pointerup",(event)=>
clearInterval(i3)
)
ymin.addEventListener("pointerleave",(event)=>
clearInterval(i3)
)
ymin.addEventListener("pointercancel",(event)=>
clearInterval(i3)
)

yplus.addEventListener("pointerdown",(event)=>
{ i4=setInterval(()=>{if(carrend) carrend.rotation.y+=0.01},25);
})
yplus.addEventListener("pointerup",(event)=>
clearInterval(i4)
)
yplus.addEventListener("pointerleave",(event)=>
clearInterval(i4)
)
yplus.addEventListener("pointercancel",(event)=>
clearInterval(i4)
)

zmin.addEventListener("pointerdown",(event)=>
{ i5=setInterval(()=>{ if(carrend)carrend.rotation.z-=0.01},25);
})
zmin.addEventListener("pointerup",(event)=>
clearInterval(i5)
)
zmin.addEventListener("pointerleave",(event)=>
clearInterval(i5)
)
zmin.addEventListener("pointercancel",(event)=>
clearInterval(i5)
)

zplus.addEventListener("pointerdown",(event)=>
{ i6=setInterval(()=>{ if(carrend)carrend.rotation.z+=0.01},25);
})
zplus.addEventListener("pointerup",(event)=>
clearInterval(i6)
)
zplus.addEventListener("pointerleave",(event)=>
clearInterval(i6)
)
zplus.addEventListener("pointercancel",(event)=>
clearInterval(i6)
)




// Handle window resize
window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});

function animate() {
  requestAnimationFrame(animate);




  if(selectedCar==0){
    carnd.textContent="goldie";
  }
    if(selectedCar==1){
    carnd.textContent="vector 9";
  }
    if(selectedCar==2){
    carnd.textContent="speedrunner";
  }
    if(selectedCar==3){
    carnd.textContent="spindrifter";
  }
    if(selectedCar==4){
    carnd.textContent="sleekwheels";
  }
    if(selectedCar==5){
    carnd.textContent="blaze racer";
  }
    if(selectedCar==6){
    carnd.textContent="phantoms fleet";
  }
  if(autorotvalue==1){
 if (carrend) carrend.rotation.y += 0.01;
  }
  
  renderer.render(scene, camera);
}
animate();
