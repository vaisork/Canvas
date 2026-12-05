import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { horizontalFov,isLensCompatible,calculateWatts,inverseSquareStops,flashFNumber,roundThirdStop,lightRatio,classifyLightRoles,lightIlluminance } from '../core.js';

const inventory=JSON.parse(await readFile(new URL('../equipo.json',import.meta.url),'utf8'));
test('50 mm full frame da 39.6° horizontal',()=>assert.ok(Math.abs(horizontalFov(50,36)*180/Math.PI-39.6)<.1));
test('EF-S no es compatible con sensor full frame',()=>assert.equal(isLensCompatible(inventory.lenses.find(l=>l.id==='efs1855'),'full-frame'),false));
test('SK400 y dos MS300 suman 1000 W',()=>assert.equal(calculateWatts([{type:'light',gear:'sk400'},{type:'light',gear:'ms300'},{type:'light',gear:'ms300'}],inventory),1000));
test('duplicar distancia reduce dos pasos',()=>assert.equal(inverseSquareStops(2,4),-2));
test('SK400 a 1/1, 2 m e ISO 100 da f/32.5 antes del redondeo fino',()=>assert.ok(Math.abs(flashFNumber({guideNumber:65,power:1,distance:2,iso:100})-32.5)<1));
test('relación principal más intensa se expresa A:1',()=>assert.equal(lightRatio(8,2),'4.0:1'));
test('relación principal menos intensa se expresa 1:B',()=>assert.equal(lightRatio(2,8),'1:4.0'));
test('separa principal, relleno y contraluz desde la cámara',()=>{const roles=classifyLightRoles({x:0,y:10},{x:0,y:5},[{id:'principal',x:1,y:7,value:8},{id:'relleno',x:2,y:5,value:2},{id:'contra',x:0,y:3,value:4}]);assert.equal(roles.main.id,'principal');assert.equal(roles.fill.id,'relleno');assert.equal(roles.back.id,'contra');assert.equal(lightRatio(roles.main.value,roles.fill.value),'4.0:1')});
test('redondea exposición a tercios de paso',()=>assert.equal(roundThirdStop(3.25),3.2));
test('iluminancia de flash alimenta sombreado y cae por cuadrado inverso',()=>{const a=lightIlluminance({guideNumber:65,power:1/16,distance:2,lossStops:1}),b=lightIlluminance({guideNumber:65,power:1/16,distance:4,lossStops:1});assert.equal(a/b,4);assert.equal(a,65**2/16/4/2*500)});
test('iluminancia continua conserva modificador, distancia y potencia',()=>{assert.equal(lightIlluminance({kind:'continuous',luxAtOneMetre:12000,distance:2,lossStops:1,level:50}),750)});
