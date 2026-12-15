const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+process.argv[2]+'?rec');await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(()=>window.__timeline)));await b.close()})();
