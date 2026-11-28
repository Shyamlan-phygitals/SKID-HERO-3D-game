window.f=0;
window.b=0;
window.l=0;
window.r=0;
window.indicator=0;



const esp32= new WebSocket("ws://192.168.4.1:81");
esp32.onopen=()=>{
   window.indicator=1; 
   console.log("esp32 connected");
};
esp32.onmessage=(event)=>{
console.log("esp32 yes")
let data=JSON.parse(event.data);
window.f=data.f;
window.b=data.b;
window.l=data.l;
window.r=data.r;


};
esp32.onclose=()=>{
window.indicator=0;
console.log("esp32 disconnected");
};