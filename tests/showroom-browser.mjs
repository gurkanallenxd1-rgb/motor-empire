import {factoryBrowser} from './factory-browser.mjs';
import {compare} from './showroom-compare.mjs';
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
const server=createServer(async(req,res)=>{
  if(req.url==='/setup.html'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Factory QA</title>');return;}
  if(req.url==='/')req.url='/index.html';
  const path=resolve('.'+new URL(req.url,'http://localhost').pathname);
  try{
    if(!path.startsWith(process.cwd()+sep))throw Error();
    const data=await readFile(path);
    res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.webp':'image/webp','.json':'application/json'})[extname(path)]??'text/javascript');
    res.end(data);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
for(const engine of [chromium,webkit]){
  let browser;
  try{
    const url='http://127.0.0.1:'+server.address().port+'/index.html';
    await compare(engine,url);
    browser=await engine.launch();
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
    await page.locator('button[data-page="business"]:visible').last().tap();
    await page.getByText('Showroom’u aç',{exact:true}).first().tap();
    const canvas=page.locator('#live-showroom canvas');
    await canvas.waitFor();
    await page.waitForFunction(()=>{const c=document.querySelector('#live-showroom canvas');return c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]>0});
    await page.locator('#live-showroom').getByLabel('Yakınlaştır',{exact:true}).last().tap();
    await page.locator('#live-showroom').getByText('%125').waitFor({timeout:4000});
    await canvas.tap({position:{x:12,y:12}});
    await page.locator('#live-showroom header button').first().tap();
    await page.locator('#live-showroom').waitFor({state:'detached'});
    assert.equal(await page.evaluate(async()=>{
      const {check}=await import('./showroom-check.mjs');
      return check();
    }),true);
    await factoryBrowser(page,url,engine.name());
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'PASS');
  }catch(error){console.error(engine.name(),error);process.exitCode=1;}
  finally{await browser?.close();}
}
server.close();
