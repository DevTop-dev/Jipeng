const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1024,height:1024}});
await p.goto('file://'+path.resolve(__dirname,'icon.html'));await p.screenshot({path:path.resolve(__dirname,'icon.png'),omitBackground:true});await b.close();})();
