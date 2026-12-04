import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { chromium,devices } from '/home/jdiaz/.claude/skills/teardown/node_modules/playwright/index.mjs';

const probe=createServer();await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve));const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','--directory','planificador-luz'],{stdio:'ignore'});
let browser;
try{
  await new Promise((resolve,reject)=>{const start=Date.now();const check=()=>fetch(`http://127.0.0.1:${port}/`).then(r=>r.ok?resolve():setTimeout(check,100)).catch(()=>Date.now()-start>5000?reject(Error('Servidor local no inició')):setTimeout(check,100));check()});
  browser=await chromium.connectOverCDP(process.env.CODEX_BROWSER_CDP||'http://127.0.0.1:9223');
  const errors=[];
  const mobile=await browser.newContext({...devices['Pixel 7'],viewport:{width:412,height:915},deviceScaleFactor:1,acceptDownloads:true});
  const page=await mobile.newPage();page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/`,{waitUntil:'domcontentloaded'});await page.locator('[data-id="talent-1"]').waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'412 px sin desbordamiento horizontal');
  const talent=page.locator('[data-id="talent-1"]'),box=await talent.boundingBox();assert.ok(box,'talento visible');
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);await page.locator('#props input[data-p="label"]').waitFor();
  assert.ok(await page.locator('.details').evaluate(el=>el.getBoundingClientRect().top>=innerHeight*.5),'hoja inferior ocupa cerca de 45%');
  assert.match(await page.locator('#meterReading').innerText(),/f\/([5-9]|10|11)(\.\d+)? · flash/,'lectura de ejemplo razonable y separa flash');
  assert.doesNotMatch(await page.locator('#meterReading').innerText(),/\d+ lux incidentes/,'no presenta flash en lux');
  assert.equal(await page.locator('#props input[data-p="label"]').inputValue(),'Talento');
  const xBefore=await page.locator('#props input[data-p="x"]').inputValue();
  const cdp=await mobile.newCDPSession(page),startX=box.x+box.width/2,startY=box.y+box.height/2;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:startX,y:startY,radiusX:8,radiusY:8,force:1,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:startX+35,y:startY-15,radiusX:8,radiusY:8,force:1,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(120);
  const xAfter=await page.locator('#props input[data-p="x"]').inputValue();assert.notEqual(xAfter,xBefore,'arrastrar con toque cambia X');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'sin desbordamiento horizontal al abrir propiedades');
  const zoomBefore=await page.locator('#zoomLabel').textContent();await page.locator('#zoomIn').click();await page.waitForTimeout(100);assert.notEqual(await page.locator('#zoomLabel').textContent(),zoomBefore,'botón ajusta zoom');
  const subjectX=Number(await page.locator('#props input[data-p="x"]').inputValue()),subjectY=Number(await page.locator('#props input[data-p="y"]').inputValue());await page.locator('#catalogToggle').click();await page.locator('[data-add="light"]').click();
  for(const[key,value]of[['x',subjectX],['y',subjectY-1],['rotation',180]]){const field=page.locator(`#props input[data-p="${key}"]`);await field.evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))},String(value))}
  assert.equal(await page.locator('#objectCount').textContent(),'6 objetos');
  await page.locator('#meterReading').waitFor();assert.match(await page.locator('#meterReading').innerText(),/\d+ lux/);
  for(const[key,value]of[['x',subjectX],['y',subjectY]]){const field=page.locator(`#props input[data-p="${key}"]`);await field.evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))},String(value))}
  assert.match(await page.locator('#props').innerText(),/luz demasiado cerca/,'advierte cuando la luz queda a menos de 0.5 m');
  assert.match(await page.locator('#props').innerText(),/· 0\.5 m/,'el cálculo limita la distancia a 0.5 m');
  for(const[key,value]of[['x',subjectX],['y',subjectY-1]]){const field=page.locator(`#props input[data-p="${key}"]`);await field.evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))},String(value))}
  const talentAfter=page.locator('[data-id="talent-1"]'),boxAfter=await talentAfter.boundingBox();await page.touchscreen.tap(boxAfter.x+boxAfter.width/2,boxAfter.y+boxAfter.height/2);await page.locator('#props .relationship').waitFor();await page.locator('#props .relationship').scrollIntoViewIfNeeded();assert.match(await page.locator('#props .relationship').innerText(),/Principal:relleno/);
  await page.locator('#closeProperties').click();assert.equal(await page.locator('.details').evaluate(el=>getComputedStyle(el).display),'none','la hoja inferior se puede cerrar');
  await page.touchscreen.tap(boxAfter.x+boxAfter.width/2,boxAfter.y+boxAfter.height/2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'sin desbordamiento al volver a abrir la hoja');
  await page.evaluate(()=>localStorage.removeItem('canvas90-project-v2'));await page.reload();await page.locator('[data-id="talent-1"]').waitFor();
  const cleanTalent=page.locator('[data-id="talent-1"]'),cleanBox=await cleanTalent.boundingBox();await page.touchscreen.tap(cleanBox.x+cleanBox.width/2,cleanBox.y+cleanBox.height/2);await page.locator('#props input[data-p="label"]').waitFor();
  await page.screenshot({path:'planificador-luz/capturas/planificador-luz-celular-412x915.png'});
  const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();await page.locator('#downloadPng').waitFor();await page.locator('#downloadPng').click();const download=await Promise.race([downloadPromise,new Promise((_,reject)=>setTimeout(()=>reject(Error('PNG: evento de descarga ausente')),5000))]);assert.match(download.suggestedFilename(),/^canvas90-plano-.*\.png$/);const png=await readFile(await download.path());assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10],'exportación contiene un PNG válido');
  await mobile.close();

  const desktop=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,acceptDownloads:true});const desk=await desktop.newPage();desk.on('console',m=>{if(m.type()==='error')errors.push(m.text())});desk.on('pageerror',e=>errors.push(e.message));await desk.goto(`http://127.0.0.1:${port}/`,{waitUntil:'domcontentloaded'});await desk.locator('[data-id="meter-1"]').waitFor();await desk.locator('[data-id="meter-1"]').click();await desk.locator('#props input[data-p="label"]').waitFor();assert.match(await desk.locator('#meterReading').innerText(),/Luz principal|Contraluz/);await desk.evaluate(()=>window.scrollTo(0,0));await desk.screenshot({path:'planificador-luz/capturas/planificador-luz-escritorio-1440x900.png'});
  assert.deepEqual(errors,[],`errores de consola: ${errors.join(' | ')}`);await desktop.close();
  console.log('OK: selección táctil, arrastre, zoom, añadir luz, lectura, PNG, relaciones en móvil, fuentes y capturas desktop; consola limpia.');
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
