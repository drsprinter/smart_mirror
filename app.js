const $ = id => document.getElementById(id);
const video = $('video'), canvas = $('overlay'), ctx = canvas.getContext('2d');
const VERSION='0.10.21', CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@'+VERSION;
const MODEL='https://storage.googleapis.com/mediapipe-models/';
const steps=[
 {title:'Wave your hand!',hint:'片手を開き、左右に2往復ほど振ってください。',speech:'手を振ってください。'},
 {title:'Show your palm!',hint:'手のひらをカメラに向けて1秒キープ。',speech:'手のひらを見せてください。'},
 {title:'Make a fist!',hint:'指を握ってグーを1秒キープ。',speech:'手をグーにしてください。'},
 {title:'Peace!',hint:'人差し指と中指でピースを1秒キープ。',speech:'ピースしてください。'}
];
let face,hand,stream,run=0,raf=0,phase=-1,faceSince=0,hold=0,missing=0,entered=0,lastFrame=-1,lastTime=0,muted=false,loading=false;
let wave={anchor:null,dir:0,turns:0,t:0};
function resetGesture(){hold=0;missing=0;wave={anchor:null,dir:0,turns:0,t:0};}
function say(text,lang='ja-JP'){if(muted||!('speechSynthesis' in window))return;const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=0.95;window.speechSynthesis.speak(u);}
function render(){const p=$('progress');p.replaceChildren(...steps.map((_,i)=>{const e=document.createElement('span');e.className=i<phase?'done':i===phase?'active':'';return e;}));}
function setPhase(n){phase=n;entered=performance.now();resetGesture();render();
 if(n<0){$('step').textContent='顔検出';$('prompt').textContent='Look at the mirror.';$('hint').textContent='顔が映るとスタートします。';return;}
 if(n===steps.length){$('step').textContent='完了';$('prompt').textContent='Well done!';$('hint').textContent='すべての動作を認識しました。';say('Well done!','en-US');return;}
 $('step').textContent='STEP '+(n+1)+' / '+steps.length;$('prompt').textContent=steps[n].title;$('hint').textContent=steps[n].hint;say(steps[n].speech);
}
async function initialize(){if(face&&hand)return;const {FilesetResolver,FaceDetector,GestureRecognizer}=await import(CDN+'/vision_bundle.mjs');const files=await FilesetResolver.forVisionTasks(CDN+'/wasm');
 if(!face)face=await FaceDetector.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL+'face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'},runningMode:'VIDEO',minDetectionConfidence:.55});
 if(!hand)hand=await GestureRecognizer.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL+'gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5});
}
function stop(){run++;loading=false;cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;ctx.clearRect(0,0,canvas.width,canvas.height);window.speechSynthesis?.cancel();$('placeholder').hidden=false;$('start').disabled=false;$('stop').disabled=true;$('restart').disabled=true;$('status').textContent='待機中';$('step').textContent='準備';$('prompt').textContent="Let's get started.";$('hint').textContent='カメラを起動してください。';phase=-1;render();}
async function start(){if(loading||stream)return;const id=++run;loading=true;$('start').disabled=true;$('stop').disabled=false;$('error').textContent='';$('status').textContent='準備中';
 window.speechSynthesis?.cancel();say('カメラを準備します。');
 try{if(!navigator.mediaDevices?.getUserMedia)throw Error('HTTPS または localhost で開いてください。');
 const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});if(id!==run){s.getTracks().forEach(t=>t.stop());return;}stream=s;video.srcObject=s;await video.play();if(id!==run)return;$('placeholder').hidden=true;$('status').textContent='AIモデル読み込み中';await initialize();if(id!==run)return;
 loading=false;$('restart').disabled=false;faceSince=0;lastFrame=-1;lastTime=0;setPhase(-1);raf=requestAnimationFrame(t=>tick(t,id));
 }catch(e){if(id!==run)return;stop();$('error').textContent='起動できませんでした：'+(e.message||e.name)+'。カメラ許可、HTTPS、ネット接続を確認してください。';}}
const edges=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
function drawHand(l){const w=canvas.width,h=canvas.height;ctx.strokeStyle='#9fe5c9';ctx.fillStyle='#eafff7';ctx.lineWidth=2;for(const [a,b] of edges){ctx.beginPath();ctx.moveTo(l[a].x*w,l[a].y*h);ctx.lineTo(l[b].x*w,l[b].y*h);ctx.stroke();}for(const p of l){ctx.beginPath();ctx.arc(p.x*w,p.y*h,3,0,Math.PI*2);ctx.fill();}}
function checkWave(l,category,t){if(category!=='Open_Palm'){if(!missing)missing=t;if(t-missing>400)resetGesture();return false;}missing=0;let x=(l[0].x+l[9].x)/2;const scale=Math.hypot((l[0].x-l[9].x)*canvas.width,(l[0].y-l[9].y)*canvas.height)/canvas.width;const threshold=Math.max(.035,scale*.48);if(wave.anchor===null||t-wave.t>1800){wave={anchor:x,dir:0,turns:0,t};return false;}const delta=x-wave.anchor;if(Math.abs(delta)>=threshold){let dir=Math.sign(delta);if(wave.dir&&dir!==wave.dir)wave.turns++;wave.dir=dir;wave.anchor=x;wave.t=t;}return wave.turns>=3;}
function tick(t,id){if(id!==run)return;try{if(video.readyState>=2&&video.currentTime!==lastFrame&&t-lastTime>=90){lastFrame=video.currentTime;lastTime=t;const w=video.videoWidth,h=video.videoHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.clearRect(0,0,w,h);
 if(phase<0){const r=face.detectForVideo(video,t);const d=r.detections[0];$('status').textContent=d?'顔検出中':'顔を探しています';if(d){const b=d.boundingBox;ctx.strokeStyle='#9fe5c9';ctx.lineWidth=3;ctx.strokeRect(b.originX,b.originY,b.width,b.height);if(!faceSince)faceSince=t;if(t-faceSince>550){say('Hello!','en-US');setPhase(0);}}else faceSince=0;}
 else if(phase<steps.length){const r=hand.recognizeForVideo(video,t);const l=r.landmarks[0],g=r.gestures[0]?.[0];const category=g&&g.score>=.55?g.categoryName:'';$('status').textContent=l?'手を検出中':'手を探しています';if(l)drawHand(l);
 if(t-entered>1100){let ok=false;if(phase===0){if(l)ok=checkWave(l,category,t);else {if(!missing)missing=t;if(t-missing>400)resetGesture();}}
 else{const expected=['','Open_Palm','Closed_Fist','Victory'][phase];if(l&&category===expected){if(!hold)hold=t;ok=t-hold>=850;}else hold=0;}
 if(ok){setPhase(phase+1);}}}else $('status').textContent='認識完了';}
 raf=requestAnimationFrame(t=>tick(t,id));}catch(e){stop();$('error').textContent='認識エラー：'+e.message;}}
$('start').onclick=start;$('stop').onclick=stop;$('restart').onclick=()=>{window.speechSynthesis?.cancel();faceSince=0;setPhase(-1);};$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'音声 OFF':'音声 ON';$('sound').setAttribute('aria-pressed',String(!muted));if(muted)window.speechSynthesis?.cancel();else say('音声を有効にしました。');};window.addEventListener('pagehide',stop);render();
