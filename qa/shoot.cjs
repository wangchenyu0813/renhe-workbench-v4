const {chromium}=require('playwright')
const path=require('path')
;(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-dev-shm-usage']})
 try{
 const page=await b.newPage({viewport:{width:Number(process.env.W||1440),height:Number(process.env.H||940)},deviceScaleFactor:1})
 page.on('pageerror',e=>console.log(e));page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,180))})
 const url= process.env.BASE||'file://'+path.resolve('index.html');
 for(const hash of process.argv.slice(2)){
 await page.goto(url+'#/'+hash,{waitUntil:'domcontentloaded',timeout:18000})
 await page.waitForTimeout(420);
 console.log(hash,await page.evaluate(()=>[document.title,document.querySelector('.view.on')?.id,document.body.scrollWidth,document.querySelector('#viewport')?.scrollWidth,document.querySelector('#viewport')?.scrollHeight]));
 await page.screenshot({path:'qa/'+(process.env.PREFIX||'')+hash.replace(/\W/g,'_')+'.png'})
 }
 }finally{await b.close()}
})()
