const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const [,,src,out,fps='30']=process.argv;const F=+fps;
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file://'+src+'?rec');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(2000);
const tl=await p.evaluate(()=>window.__timeline);const N=Math.ceil(tl.total*F);
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(F),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<N;i++){await p.evaluate(t=>__seek(t),i/F);const buf=await p.screenshot({type:'jpeg',quality:92});
 if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); if(i%300==0) console.log(i,'/',N);}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',out);})();
