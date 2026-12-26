const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const ctx=vm.createContext({print:console.log});
vm.runInContext(scripts.find(m=>m[2].startsWith('var DXF_TPL')).at(2),ctx);
vm.runInContext(scripts.find(m=>m[1].includes('coreSrc')).at(2),ctx);
vm.runInContext("function check(name, ok){if(!ok)throw Error(name); print('PASS '+name)}\nfunction image(draw){var w=80,h=80,g=new Uint8Array(w*h);g.fill(255);draw((x,y)=>{g[y*w+x]=0});return g}\nfunction trace(draw,repair){return PDF2DXF.traceBitmap(image(draw),80,80,{threshold:128,tol:0.5,minSpur:0,minIso:0,repair:repair}).polys}\nvar rect=trace(set=>{for(let i=10;i<=60;i++){set(i,10);set(i,60);set(10,i);set(60,i)}});\nprint(JSON.stringify(rect));check('rectangle single closed loop',rect.length===1&&rect[0].closed);\nvar tee=trace(set=>{for(let i=10;i<=60;i++)set(i,20);for(let i=20;i<=60;i++)set(30,i)});check('T-junction three edges',tee.length===3);\nvar diag=trace(set=>{for(let i=10;i<=60;i++)set(i,i)});check('diagonal single line',diag.length===1&&!diag[0].closed);\nfunction gap(set){for(let i=10;i<=60;i++)if(i!==35)set(i,30)}\ncheck('repair disabled preserves gap',trace(gap,false).length===2);check('repair enabled bridges one pixel',trace(gap,true).length===1);\nfunction faint(){var w=200,h=120,g=new Uint8Array(w*h);g.fill(240);for(let x=20;x<180;x++){for(let k=0;k<3;k++)g[(30+k)*w+x]=10;g[80*w+x]=170;}return PDF2DXF.traceBitmap(g,w,h,{tol:0.5})}\nvar fa=faint();check('auto threshold keeps faint line',fa.polys.length===2&&fa.auto&&fa.auto.faint===true);\nfunction shaded(){var w=200,h=120,g=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)g[y*w+x]=240-Math.round(x*0.7);for(let x=20;x<180;x++)for(let k=0;k<3;k++)g[(30+k)*w+x]=5;return PDF2DXF.traceBitmap(g,w,h,{tol:0.5})}\nvar shd=shaded();check('shaded background keeps Otsu threshold',shd.auto&&shd.auto.faint===false&&shd.threshold===shd.auto.otsu);\nvar x=PDF2DXF.sheetXform({scale:100},'mm',0);check('scale 100',Math.abs(x.a*72-2540)<1e-8);\nvar z=PDF2DXF.fitGeo({src:[[0,0],[2,0]],dst:[[100,200],[100,204]]});check('geo transform',Math.abs(z.b-2)<1e-8&&z.res.every(v=>v<1e-8));\n\nvar layer={pts:[0,0,72,0],closed:false,kind:'S',color:0,w:0};\nvar sh={data:{w:72,h:72,polys:[layer],texts:[]},scale:100};\nvar opts={unit:'mm',layerMode:'single',font:'kaiu.ttf',ver:'R2010'};\nvar j=JSON.parse(PDF2DXF.buildGeoJson([sh],opts,DXF_TPL));check('GeoJSON coordinate in mm',j.features[0].geometry.coordinates[1][0]===2540);\nvar svg=PDF2DXF.buildSvg([sh],opts,DXF_TPL);check('SVG finite document',svg.includes('<svg')&&!svg.includes('NaN'));\nvar dxf=PDF2DXF.buildDxf([sh],opts,DXF_TPL);check('DXF 2010 and 2540 mm line',dxf.includes('AC1024')&&dxf.includes('2540')&&dxf.trim().endsWith('EOF'));\nvar dd=PDF2DXF.buildDxf([{data:{w:72,h:72,polys:[{pts:[0,0,72,0],closed:false,kind:'S',color:0,w:0,dash:true,dp:[6,2,1,2]}],texts:[{x:0,y:0,h:10,rot:0,str:'50%%c \\\\U+1234',w:0}]},scale:1}],opts,DXF_TPL);check('dash-dot linetype keeps 4 elements',/ 73\\n4\\n/.test(dd));check('real extents written',!/\\$EXTMIN\\n 10\\n1e\\+20/.test(dd));check('text control codes escaped',dd.includes('50%%%%%%c')&&dd.includes('U+005CU+1234'));\nfunction seg(x0,x1){return {pts:[x0,0,x1,0],closed:false,kind:'S',color:0,w:0.1}}\nvar pipe=PDF2DXF.mergeDashes([seg(0,26.2),seg(32.9,59.1),seg(65.3,68),seg(74.9,90.4)]);check('pipe segments between fittings are not merged into a dashed line',pipe.length===4);\nvar dl=[];for(let i=0;i<12;i++)dl.push(seg(i*9,i*9+6));var dm=PDF2DXF.mergeDashes(dl);check('regular dashes still merge',dm.length===1&&dm[0].dash===true);\nvar pt=PDF2DXF.buildDxf([{data:{w:72,h:72,polys:[{pts:[5,5,5,5],closed:false,kind:'S',color:0,w:0}],texts:[]},scale:1}],{unit:'mm',layerMode:'single',ver:'R2010'},DXF_TPL);check('zero-length stroke becomes a POINT',pt.includes('\\nPOINT\\n')&&!pt.includes('\\nLINE\\n  5'));\nopts.ver='R2000';check('DXF 2000 header',PDF2DXF.buildDxf([sh],opts,DXF_TPL).includes('AC1015'));\nvar r2=PDF2DXF.joinPolys([{...layer,pts:[0,0,10,0]},{...layer,pts:[10,0,10,10]},{...layer,pts:[10,10,0,10]},{...layer,pts:[0,10,0,0]}]);check('joined rectangle becomes closed polyline',r2.length===1&&r2[0].closed===true);\n",ctx);
vm.runInContext(`
function BG(a,g){return PDF2DXF.bridgeGaps(a.map(p=>({pts:p,closed:false})),g,20);}
check('aligned gap is bridged',BG([[0,0,100,0],[105,0,200,0]],8).polys.length===1);
check('gap beyond limit is kept',BG([[0,0,100,0],[130,0,230,0]],8).polys.length===2);
check('T-junction is not bridged',BG([[0,0,100,0],[104,-50,104,50]],8).bridges.length===0);
check('dashed line is not bridged',BG([[0,0,40,0],[46,0,86,0],[92,0,132,0],[138,0,178,0]],8).bridges.length===0);
var W=160,H=120,gg=new Uint8Array(W*H).fill(255);
function dot(x,y){for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++)gg[(Math.round(y)+dy)*W+Math.round(x)+dx]=0;}
for(var t=0;t<6.2832;t+=0.004)dot(40+22*Math.cos(t),60+22*Math.sin(t));
for(var i=0;i<=40;i++){dot(90+i,30);dot(90+i,90);dot(90,30+i*1.5);dot(130,30+i*1.5);}
var tc=PDF2DXF.traceBitmap(gg,W,H,{threshold:128,tol:1,circles:true}).polys;
check('scanned circle becomes a circle',tc.filter(p=>p.circle).length===1&&Math.abs(tc.filter(p=>p.circle)[0].circle[2]-22)<1);
check('scanned rectangle stays a polyline',tc.filter(p=>p.closed&&!p.circle).length===1);
var ll=PDF2DXF.toWgs84(250000,2700000,3826);check('TWD97 to WGS84',Math.abs(ll[0]-121)<1e-6&&Math.abs(ll[1]-24.40611142)<1e-7);
var gd={w:842,h:595,polys:[{pts:[0,0,842,595],kind:'S',color:0,w:0}],texts:[]};
function gs(dst){return {data:gd,scale:100,geo:dst?{src:[[0,0],[842,0],[0,595]],dst:dst}:null};}
var good=[[250000,2700000],[250297,2700000],[250000,2700210]];
check('GeoJSON check passes valid TWD97',PDF2DXF.geoCheck([gs(good)],{epsg:'3826',unit:'m'})==='');
check('GeoJSON check rejects page without georeference',PDF2DXF.geoCheck([gs()],{epsg:'3826',unit:'m'})!=='');
check('GeoJSON check rejects swapped E/N',PDF2DXF.geoCheck([gs([[2700000,250000],[2700000,250297],[2699790,250000]])],{epsg:'3826',unit:'m'})!=='');
check('GeoJSON check rejects TM coordinates as lon/lat',PDF2DXF.geoCheck([gs(good)],{epsg:'4326',unit:'m'})!=='');
var gj=JSON.parse(PDF2DXF.buildGeoJson([gs(good)],{epsg:'3826',unit:'m',wgs:true,layerMode:'single'},DXF_TPL));
var c0=gj.features[0].geometry.coordinates[0];check('GeoJSON WGS84 output is valid lon/lat',Math.abs(c0[0]-121)<0.01&&Math.abs(c0[1]-24.406)<0.01&&!gj.crs);
`,ctx);
vm.runInContext(`
var tri=[0,0,100,0,50,100],L0={pts:[-20,20,120,20],closed:false,kind:'S',color:0,w:0};
var ci=[];PDF2DXF.cutRings(L0,[tri],[0,0,100,100],true,ci);
check('polygon clip keeps the inside part',ci.length===1&&Math.abs(ci[0].pts[0]-10)<1e-6&&Math.abs(ci[0].pts[2]-90)<1e-6);
var co=[];PDF2DXF.cutRings(L0,[tri],[0,0,100,100],false,co);
check('polygon mask keeps the two outside parts',co.length===2&&Math.abs(co[0].pts[2]-10)<1e-6&&Math.abs(co[1].pts[0]-90)<1e-6);
var cu=[];PDF2DXF.cutRings({pts:[40,10,60,10],closed:false,kind:'S',color:0,w:0,circle:null},[tri],[0,0,100,100],true,cu);
check('line fully inside polygon clip is untouched',cu.length===1&&cu[0].pts.length===4);
var cf=[];PDF2DXF.cutRings({pts:[200,10,300,10],closed:false,kind:'S',color:0,w:0},[tri],[0,0,100,100],true,cf);
check('line outside polygon clip is removed',cf.length===0);
var quad=[100,100,300,100,300,300,100,300],S=function(a){return {pts:a,closed:false,kind:'SCAN',color:0,w:0};};
var pk=PDF2DXF.pickImageTrace([S([120,150,280,150]),S([50,50,90,50]),S([120,200.5,280,200.5]),S([90,250,200,250])],[{pts:[0,200,400,200],closed:false,kind:'S',color:0,w:0}],[quad],1.5);
check('mixed page keeps only image-area traces not on vector lines',pk.length===1&&pk[0].pts[1]===150);
`,ctx);
vm.runInContext(`
var W2=200,H2=140,g2=new Uint8Array(W2*H2).fill(255);
function d2(x,y){for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++)g2[(Math.round(y)+dy)*W2+Math.round(x)+dx]=0;}
for(var t=0;t<6.2832;t+=0.004)d2(100+40*Math.cos(t),70+40*Math.sin(t));
for(var i=10;i<=190;i++)d2(i,70);
var cc=PDF2DXF.traceBitmap(g2,W2,H2,{threshold:128,tol:1,circles:true}).polys,ccs=cc.filter(p=>p.circle);
check('circle crossed by a line is still recovered as a circle',ccs.length===1&&Math.abs(ccs[0].circle[2]-40)<1.5&&cc.filter(p=>!p.circle).length>=3);
var sq=[{pts:[10,10.4,60,10],closed:false,kind:'SCAN',color:0,w:0},{pts:[30,30,40,30,40,40,30,40],closed:true,kind:'SCAN',color:0,w:0,circle:[35,35,7]}];
var stq=PDF2DXF.straighten(sq,1.5,3);check('straighten keeps detected circles',stq[1].circle&&stq[1].circle[2]===7&&stq[0].pts[1]===stq[0].pts[3]);
`,ctx);
vm.runInContext(`
var FR={pts:[0,0,100,0,100,60,0,60],closed:true,kind:'F',color:0x00ff00,w:0,fid:7};
function area(a){var s=0;for(var i=0,j=a.length/2-1;i<a.length/2;j=i++)s+=a[2*j]*a[2*i+1]-a[2*i]*a[2*j+1];return Math.abs(s)/2;}
var fa=PDF2DXF.fillCut(FR,[[80,20,140,20,140,40,80,40]],[80,20,140,40],false);
check('fill minus overlapping mask stays one closed area',fa.length===1&&fa[0].closed&&fa[0].fid===7&&Math.abs(area(fa[0].pts)-(6000-400))<1e-6);
var fh=PDF2DXF.fillCut(FR,[[40,20,60,20,60,40,40,40]],[40,20,60,40],false);
check('mask inside a fill becomes a hole',fh.length===2&&fh[1].closed&&fh[1].fid===7&&Math.abs(area(fh[1].pts)-400)<1e-6);
var fi=PDF2DXF.fillCut(FR,[[50,-50,150,30,50,110]],[50,-50,150,110],true);
check('fill clipped by a polygon stays closed',fi.length===1&&fi[0].closed&&area(fi[0].pts)>0&&area(fi[0].pts)<6000);
check('fill fully covered by a mask is removed',PDF2DXF.fillCut(FR,[[-10,-10,110,-10,110,70,-10,70]],[-10,-10,110,70],false).length===0);
var mgk=[];PDF2DXF.cutRings({pts:[0,0,100,0],closed:false,kind:'S',color:0,w:0},[[0,0,100,0,100,60,0,60]],[0,0,100,60],false,mgk,0.3);
check('outline lying on the edge of a covering fill is kept',mgk.length===1&&mgk[0].pts.length===4);
var mgi=[];PDF2DXF.cutRings({pts:[-20,30,120,30],closed:false,kind:'S',color:0,w:0},[[0,0,100,0,100,60,0,60]],[0,0,100,60],false,mgi,0.3);
check('line under a covering fill is cut',mgi.length===2);
`,ctx);
vm.runInContext(`
var CF={pts:[0,0,100,0,100,60,0,60],closed:true,kind:'F',color:0x00ff00,w:0,fid:3},CH={pts:[40,0,80,0,80,30,40,30],closed:true,kind:'F',color:0x00ff00,w:0,fid:3};
var cd=PDF2DXF.clipData([CF,CH,{pts:[-10,30,200,30],closed:false,kind:'S',color:0,w:0}],[],[50,0,150,100]).polys,cdf=cd.filter(p=>p.kind==='F');
check('crop keeps fills as closed areas',cdf.length===2&&cdf.every(p=>p.closed&&p.fid===3)&&Math.abs(area(cdf[0].pts)-3000)<1e-6&&Math.abs(area(cdf[1].pts)-900)<1e-6);
check('fill entirely outside the crop is removed',PDF2DXF.clipData([CF],[],[200,200,300,300]).polys.length===0);
var hs={data:{w:200,h:100,polys:[CF,{pts:[20,20,40,20,40,40,20,40],closed:true,kind:'F',color:0x00ff00,w:0,fid:3},{pts:[150,10,180,10,180,40,150,40],closed:true,kind:'F',color:0xff0000,w:0,fid:4}],texts:[]},scale:100};
var ho={unit:'mm',layerMode:'single',hatch:true};
var svg=PDF2DXF.buildSvg([hs],ho,DXF_TPL),eo=svg.match(/<path d="[^"]+" fill="#[0-9A-Fa-f]{6}" fill-rule="evenodd"/g)||[];
check('SVG writes a fill and its hole as one even-odd path',eo.length===2&&(eo[0].match(/M/g)||[]).length===2&&(eo[1].match(/M/g)||[]).length===1);
var gf=JSON.parse(PDF2DXF.buildGeoJson([hs],ho,DXF_TPL)).features.filter(f=>f.geometry.type==='Polygon');
function sa(r){var s=0;for(var i=0;i+1<r.length;i++)s+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return s/2;}
check('GeoJSON polygon has an inner ring with RFC 7946 winding',gf.length===2&&gf[0].geometry.coordinates.length===2&&sa(gf[0].geometry.coordinates[0])>0&&sa(gf[0].geometry.coordinates[1])<0&&gf[1].geometry.coordinates.length===1);
var gr=PDF2DXF.geoRings([[[0,0],[10,0],[10,10],[0,10]],[[2,2],[8,2],[8,8],[2,8]],[[4,4],[6,4],[6,6],[4,6]],[[20,0],[30,0],[30,10],[20,10]]]);
check('nested rings become outer, hole, and island',gr.length===3&&gr.filter(p=>p.length===2).length===1);
`,ctx);
vm.runInContext(`
var vs={data:{w:842,h:595,polys:[{pts:[100,100,700,500],closed:false,kind:'S',color:0,w:0}],texts:[{x:100,y:100,h:10,str:'管線',rot:0,w:20}]},scale:100};
['R2010','R2000'].forEach(function(v){
  var dx=PDF2DXF.buildDxf([vs],{unit:'mm',layerMode:'single',ver:v,font:'msjh.ttc'},DXF_TPL);
  var vp=dx.match(/\\*Active\\n 70\\n0\\n 10\\n0\\.0\\n 20\\n0\\.0\\n 11\\n1\\.0\\n 21\\n1\\.0\\n 12\\n([^\\n]+)\\n 22\\n([^\\n]+)\\n[\\s\\S]*?\\n 40\\n([^\\n]+)/);
  var ex=dx.match(/\\$EXTMIN\\n 10\\n([^\\n]+)\\n 20\\n([^\\n]+)[\\s\\S]*?\\$EXTMAX\\n 10\\n([^\\n]+)\\n 20\\n([^\\n]+)/);
  check(v+' opens on the whole drawing',vp&&ex&&Math.abs(+vp[1]-(+ex[1]+ +ex[3])/2)<1&&Math.abs(+vp[2]-(+ex[2]+ +ex[4])/2)<1&&+vp[3]>=(+ex[4]- +ex[2]));
  check(v+' text style carries the font family name',/\\n  3\\nmsjh\\.ttc\\n  4\\n\\n1001\\nACAD\\n1000\\nMicrosoft JhengHei\\n1071\\n0\\n/.test(dx));
});
var dk=PDF2DXF.buildDxf([vs],{unit:'mm',layerMode:'single',ver:'R2010',font:'kaiu.ttf'},DXF_TPL);
check('default font style has no family record',/\\n  3\\nkaiu\\.ttf\\n  4\\n\\n  0\\n/.test(dk));
`,ctx);
vm.runInContext(`
var zu=new Uint8Array([1,2,3,4,5]),zc=PDF2DXF.crc32(zu);
check('crc32 is exposed and stable',zc===PDF2DXF.crc32(new Uint8Array([1,2,3,4,5]))&&zc!==PDF2DXF.crc32(new Uint8Array([1,2,3,4,6])));
`,ctx);
vm.runInContext(`
var evil='A\\n  0\\nLINE\\n  8\\nHACK\\r\\n 10\\n0\\tB\\u0000C\\u2028D';
var isheet={data:{w:842,h:595,polys:[{pts:[0,0,100,100],closed:false,kind:'S',color:0,w:0,layer:'LAY\\n  0\\nCIRCLE\\rX'}],texts:[{x:10,y:10,h:10,str:evil,rot:0,w:50}]},scale:1};
['R2010','R2000'].forEach(function(v){
  var dj=PDF2DXF.buildDxf([isheet],{unit:'mm',layerMode:'orig',ver:v,font:'msjh.ttc'},DXF_TPL),en=dj.slice(dj.indexOf('ENTITIES'),dj.indexOf('ENDSEC',dj.indexOf('ENTITIES')));
  var recs=(en.match(/\\n  0\\n[A-Z]+\\n/g)||[]).length;
  check(v+' text and layer names cannot inject DXF records',recs===2&&!/\\n  8\\nHACK\\n/.test(dj)&&!/[\\u0000\\r\\u2028]/.test(dj));
});
check('SVG output carries no control characters',!/[\\u0000-\\u0008]/.test(PDF2DXF.buildSvg([isheet],{unit:'mm',layerMode:'orig'},DXF_TPL)));
`,ctx);
vm.runInContext(`
var bad={data:{w:842,h:595,polys:[{pts:[0,0,NaN,10,20,20],closed:false,kind:'S',color:0,w:0},{pts:[0,0,Infinity,5],closed:false,kind:'S',color:0,w:0},{pts:[5,5],closed:false,kind:'S',color:0,w:0},{pts:[],closed:false,kind:'S',color:0,w:0},{pts:[0,0,1,1,2,0],closed:true,kind:'S',color:0,w:0,circle:[NaN,0,5]},{pts:[0,0,1,1,2,0],closed:true,kind:'S',color:0,w:0,circle:[5,5,0]},{pts:[0,0,50,50],closed:false,kind:'S',color:0,w:0}],texts:[{x:NaN,y:5,h:10,str:'a',rot:0,w:5},{x:1,y:5,h:NaN,str:'b',rot:0,w:5},{x:1,y:5,h:10,str:'ok',rot:NaN,w:NaN},{x:1,y:5,h:10,str:' ',rot:0,w:0}]},scale:1};
var bo={unit:'mm',layerMode:'single',ver:'R2010',hatch:true};
var bd=PDF2DXF.buildDxf([bad],bo,DXF_TPL),be=bd.slice(bd.indexOf('ENTITIES'),bd.indexOf('ENDSEC',bd.indexOf('ENTITIES')));
var bt=(be.match(/\\n  0\\n[A-Z]+\\n/g)||[]).map(function(x){return x.trim().split('\\n')[1];}).sort().join(',');
check('invalid numbers and degenerate shapes never reach the DXF',!/NaN|Infinity|undefined/.test(bd)&&bt==='LINE,LWPOLYLINE,LWPOLYLINE,TEXT');
check('invalid numbers never reach SVG or GeoJSON',!/NaN|Infinity|undefined/.test(PDF2DXF.buildSvg([bad],bo,DXF_TPL))&&!/NaN|Infinity|\\[null|null\\]|,null,/.test(PDF2DXF.buildGeoJson([bad],bo,DXF_TPL)));
check('output filtering leaves the input data untouched',bad.data.polys.length===7&&bad.data.texts.length===4&&bad.data.polys[4].circle);
`,ctx);
vm.runInContext(`
['R2010','R2000'].forEach(function(v){
  var mk=function(i,w,h){return {data:{w:w,h:h,polys:[{pts:[0,0,w,h],closed:false,kind:'S',color:0,w:0}],texts:[]},scale:1,name:i===2?'A/B:<x>':'圖'+(i%2),paperK:1,view:null};};
  var ls=[mk(0,842,595),mk(1,595,842),mk(2,1191,842)],lo={unit:'mm',layerMode:'single',ver:v,hatch:true,layouts:true};
  var ld=PDF2DXF.buildDxf(ls,lo,DXF_TPL),nl=(ld.match(/\\n  0\\nLAYOUT\\n/g)||[]).length,nv=(ld.match(/\\n  0\\nVIEWPORT\\n/g)||[]).length;
  var hs=(ld.match(/\\n  5\\n[0-9A-F]+\\n/g)||[]).map(function(x){return parseInt(x.trim().split('\\n')[1],16);}),uniq={},dup=0;hs.forEach(function(h){if(uniq[h])dup++;uniq[h]=1;});
  var seed=parseInt((ld.match(/\\$HANDSEED\\n  5\\n([0-9A-F]+)/)||[])[1],16);
  check(v+' layout output has one layout per page plus Model, two viewports each',nl===4&&nv===6);
  check(v+' layout output has unique handles below the handle seed',dup===0&&seed===Math.max.apply(null,hs)); // hs 含 $HANDSEED 本身：不重複且為最大值，表示沒有物件用到種子以上的代碼
  check(v+' layout output frames and labels each page in model space',(ld.match(/\\n  8\\nSHEET_FRAME\\n/g)||[]).length>=6);
  var plain=PDF2DXF.buildDxf(ls,{unit:'mm',layerMode:'single',ver:v,hatch:true},DXF_TPL);
  check(v+' plain merge output is unchanged by the layout feature',(plain.match(/\\n  0\\nLAYOUT\\n/g)||[]).length===2&&!/SHEET_FRAME/.test(plain));
});
`,ctx);
{
  const ext=(html.match(/(src|href)="https?:\/\/[^"]+"/g)||[]).filter(u=>!/github\.com\/bowenlolz/.test(u));
  console.log((ext.length===0&&!/cdnjs|googleapis|gstatic/.test(html)?'PASS':'FAIL')+' page loads nothing from other hosts '+JSON.stringify(ext));
  if(ext.length||/cdnjs|googleapis|gstatic/.test(html))process.exitCode=1;
  const need=['vendor/pdfjs/pdf.min.js','vendor/pdfjs/pdf.worker.min.js','vendor/pdfjs/LICENSE'].filter(f=>!fs.existsSync(path.join(__dirname,'..',f)));
  console.log((need.length===0?'PASS':'FAIL')+' bundled pdf.js files are present '+JSON.stringify(need)); if(need.length)process.exitCode=1;
}
{
  const pill=(html.match(/class="ver-pill">(v[\d.]+)</)||[])[1],foot=(html.match(/<strong>(v[\d.]+)<\/strong>/)||[])[1];
  const sw=(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8').match(/pdf-dxf-converter-(v[\d.]+)/)||[])[1];
  const rd=(fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8').match(/\((v[\d.]+)\)/)||[])[1];
  console.log((pill&&pill===foot&&pill===sw&&pill===rd?'PASS':'FAIL')+' version label is the same in header, footer, service worker and README ('+[pill,foot,sw,rd].join(' ')+')');
  if(!(pill&&pill===foot&&pill===sw&&pill===rd))process.exitCode=1;
}
vm.runInContext(`
['A$&B','A$$B',"WALL$'",'X$0$WALL','@@ACI@@'].forEach(function(nm){
  ['R2010','R2000'].forEach(function(v){
    var dq=PDF2DXF.buildDxf([{data:{w:842,h:595,polys:[{pts:[0,0,100,100],closed:false,kind:'S',color:0xff0000,w:0.1,layer:nm}],texts:[]},scale:1}],{unit:'mm',layerMode:'orig',ver:v},DXF_TPL);
    var tb=dq.slice(dq.indexOf('\\n  2\\nLAYER\\n'),dq.indexOf('ENDTAB',dq.indexOf('\\n  2\\nLAYER\\n'))),tn=(tb.match(/AcDbLayerTableRecord\\n  2\\n[^\\n]*/g)||[]).map(function(x){return x.split('\\n')[2];});
    var en=(dq.slice(dq.indexOf('ENTITIES')).match(/\\n  8\\n[^\\n]*/g)||[])[0].split('\\n')[2];
    check(v+' layer name '+nm+' is written literally in the layer table',tn.length===3&&tn[2]===nm&&en===nm&&(nm==='@@ACI@@'||dq.indexOf('@@')<0)&&(dq.match(/\\n  0\\nLAYER\\n/g)||[]).length===3);
  });
});
var dm=PDF2DXF.buildDxf([{data:{w:842,h:595,polys:[{pts:[0,0,100,100],closed:false,kind:'S',color:0,w:0.1,layer:'PLAIN'}],texts:[]},scale:1}],{unit:'mm',layerMode:'orig',ver:'R2010',layerMap:{PLAIN:{name:'N$&M',aci:0}}},DXF_TPL);
check('renamed layer with $ is written literally',dm.indexOf('AcDbLayerTableRecord\\n  2\\nN$&M\\n')>0&&dm.indexOf('@@')<0);
var sc=PDF2DXF.buildSvg([{data:{w:842,h:595,polys:[{pts:[0,0,100,100],closed:false,kind:'S',color:0,w:0.1,layer:'constructor'},{pts:[0,0,50,100],closed:false,kind:'S',color:0,w:0.1,layer:'toString'}],texts:[]},scale:1}],{unit:'mm',layerMode:'orig'},DXF_TPL);
check('SVG accepts layers named like built-in properties',sc.indexOf('data-layer="constructor"')>0&&sc.indexOf('data-layer="toString"')>0);
var fw=200,fh=120,fg=new Uint8Array(fw*fh);fg.fill(240);for(var fx=20;fx<180;fx++){for(var fk=0;fk<3;fk++)fg[(30+fk)*fw+fx]=10;fg[80*fw+fx]=170;}
var fb=PDF2DXF.binarize(fg,fw,fh,false,0),ft=PDF2DXF.traceBitmap(fg,fw,fh,{tol:0.5}),fn=0;for(fx=20;fx<180;fx++)if(fb.bin[80*fw+fx]===0)fn++;
check('binarize preview uses the same automatic threshold as tracing',fb.threshold===ft.threshold&&fn===160);
check('manual threshold still wins in the binarize preview',PDF2DXF.binarize(fg,fw,fh,false,100).threshold===100);
check('calibrating all pages divides out the page UserUnit',PDF2DXF.calGlobal(100,2)===50&&PDF2DXF.calGlobal(100,1)===100&&PDF2DXF.calGlobal(100)===100&&PDF2DXF.calGlobal(250.00001,2.5)===100);
var sqA=[0,0,100,0,100,100,0,100],sqB=[50,50,150,50,150,150,50,150],sqIn=[20,20,40,20,40,40,20,40],sqHole=[20,20,20,40,40,40,40,20];
check('non-zero fill: overlapping same-direction rings are grouped apart',PDF2DXF.nzGroups([sqA,sqB]).join()==='0,1');
check('non-zero fill: opposite-direction inner ring stays a hole',PDF2DXF.nzGroups([sqA,sqHole]).join()==='0,0');
check('non-zero fill: same-direction inner ring is not a hole',PDF2DXF.nzGroups([sqA,sqIn]).join()==='0,1');
check('non-zero fill: separate rings stay together',PDF2DXF.nzGroups([sqA,[200,0,300,0,300,100,200,100]]).join()==='0,0');
`,ctx);
// 向量擷取：用假的頁面物件餵繪圖指令，不需要 pdf.js
const vecTests=vm.runInContext(`
(async function(){
  var OPS={};['save','restore','transform','paintFormXObjectBegin','paintFormXObjectEnd','setLineWidth','setDash','beginMarkedContent','beginMarkedContentProps','endMarkedContent','setStrokeRGBColor','setFillRGBColor','setFillColorN','setGState','beginText','setTextMatrix','moveText','setLeadingMoveText','setLeading','nextLine','setTextRenderingMode','showText','showSpacedText','nextLineShowText','nextLineSetSpacingShowText','constructPath','stroke','closeStroke','fill','eoFill','fillStroke','eoFillStroke','closeFillStroke','closeEOFillStroke','endPath','clip','eoClip','paintImageXObject','paintJpegXObject','paintImageMaskXObject','paintInlineImageXObject','paintImageXObjectRepeat','moveTo','lineTo','curveTo','curveTo2','curveTo3','closePath','rectangle','beginAnnotation','endAnnotation'].forEach(function(n,i){OPS[n]=i+1;});
  function ex(ops){var pg={getViewport:function(){return {width:842,height:595,transform:[1,0,0,-1,0,595]};},getOperatorList:async function(){return {fnArray:ops.map(function(o){return o[0];}),argsArray:ops.map(function(o){return o[1]||[];})};},getTextContent:async function(){return {items:[]};}};return PDF2DXF.extractVector(pg,{OPS:OPS},{noWide:true});}
  function path(spec){var o=[],a=[];spec.forEach(function(x){o.push(OPS[x[0]]);for(var i=1;i<x.length;i++)a.push(x[i]);});return [OPS.constructPath,[o,a]];}
  function near(p,q){return p.length===q.length&&p.every(function(v,i){return Math.abs(v-q[i])<1e-6;});}
  var an=await ex([[OPS.setLineWidth,[3]],[OPS.beginAnnotation,['5R',[400,300,500,350],[1,0,0,1,400,300],[1,0,0,1,0,0],false]],[OPS.save],[OPS.setStrokeRGBColor,[255,0,0]],path([['moveTo',0,0],['lineTo',100,50]]),[OPS.stroke],[OPS.endAnnotation],path([['moveTo',10,10],['lineTo',20,20]]),[OPS.stroke]]);
  check('annotation graphics are placed at the annotation position',an.polys.length===2&&near(an.polys[0].pts,[400,300,500,350])&&an.polys[0].color===0xff0000);
  check('graphics state is restored after an annotation',near(an.polys[1].pts,[10,10,20,20])&&an.polys[1].color===0&&an.polys[1].w>1);
  var ac=await ex([[OPS.beginAnnotation,['6R',[400,300,450,350],[1,0,0,1,400,300],[1,0,0,1,0,0],false]],path([['moveTo',0,25],['lineTo',100,25]]),[OPS.stroke],[OPS.endAnnotation]]);
  check('annotation graphics are clipped to the annotation rectangle',ac.polys.length===1&&Math.abs(ac.polys[0].pts[0]-400)<0.1&&Math.abs(ac.polys[0].pts[2]-450)<0.1);
  var cp=await ex([path([['moveTo',200,200],['lineTo',300,200],['lineTo',300,300],['closePath'],['lineTo',250,400]]),[OPS.stroke]]);
  check('a line drawn right after closing a path starts from the path start',cp.polys.length===2&&cp.polys[0].closed&&near(cp.polys[1].pts,[200,200,250,400]));
  var rc=await ex([path([['rectangle',10,10,50,30],['lineTo',100,100]]),[OPS.stroke]]);
  check('a line drawn right after a rectangle starts from its corner',rc.polys.length===2&&near(rc.polys[1].pts,[10,10,100,100]));
  var two=[['moveTo',500,100],['lineTo',600,100],['lineTo',600,200],['lineTo',500,200],['closePath'],['moveTo',550,150],['lineTo',650,150],['lineTo',650,250],['lineTo',550,250],['closePath']];
  var nzf=await ex([[OPS.setFillRGBColor,[0,0,255]],path(two),[OPS.fill]]),eof=await ex([[OPS.setFillRGBColor,[0,0,255]],path(two),[OPS.eoFill]]);
  function ar(a){var t=0;for(var i=0,j=a.length/2-1;i<a.length/2;j=i++)t+=a[2*j]*a[2*i+1]-a[2*i]*a[2*j+1];return Math.abs(t)/2;}
  check('non-zero fill merges overlapping same-direction rings into one outline',nzf.polys.length===1&&nzf.polys[0].closed&&nzf.polys[0].pts.length===16&&Math.abs(ar(nzf.polys[0].pts)-17500)<1e-6);
  check('even-odd fill still groups its rings',eof.polys.length===2&&eof.polys[0].fid===eof.polys[1].fid);
  var gl=await ex([[OPS.setFillRGBColor,[0,0,255]],path([['moveTo',0,0],['lineTo',100,0],['lineTo',100,100],['lineTo',0,100],['closePath'],['moveTo',20,20],['lineTo',20,40],['lineTo',40,40],['lineTo',40,20],['closePath']]),[OPS.fill]]);
  check('non-zero fill keeps a counter-wound inner ring as a hole',gl.polys.length===2&&gl.polys[0].fid===gl.polys[1].fid);
  var hz=PDF2DXF.buildDxf([{data:nzf,scale:1}],{unit:'mm',layerMode:'single',ver:'R2010',hatch:true},DXF_TPL);
  check('overlapping non-zero fill becomes one solid hatch with one boundary',(hz.match(/\\n  0\\nHATCH\\n/g)||[]).length===1&&/\\n 91\\n1\\n/.test(hz));
  var sq=function(x,y,w,h){return [['moveTo',x,y],['lineTo',x+w,y],['lineTo',x+w,y+h],['lineTo',x,y+h],['closePath']];};
  var ins=await ex([[OPS.setFillRGBColor,[0,0,255]],path(sq(0,0,100,100).concat(sq(20,20,20,20))),[OPS.fill]]);
  check('non-zero fill drops a same-direction ring that lies inside another',ins.polys.length===1&&Math.abs(ar(ins.polys[0].pts)-10000)<1e-6);
  var three=await ex([[OPS.setFillRGBColor,[0,0,255]],path(sq(0,0,100,100).concat(sq(50,50,100,100),sq(120,120,100,100),sq(400,400,10,10))),[OPS.fill]]);
  check('a chain of overlapping rings merges into one outline, separate rings stay',three.polys.length===2&&three.polys[0].fid===three.polys[1].fid&&Math.abs(three.polys.reduce(function(t,q){return t+ar(q.pts);},0)-(10000+10000-2500+10000-900+100))<1e-6);
  var ringLike=await ex([[OPS.setFillRGBColor,[0,0,255]],path(sq(95,100,110,20).concat(sq(180,95,20,110),sq(95,180,110,20),sq(100,95,20,110))),[OPS.fill]]);
  check('rings that enclose a gap merge into an outer outline and a hole',ringLike.polys.length===2&&ringLike.polys[0].fid===ringLike.polys[1].fid&&Math.abs(ar(ringLike.polys[0].pts)-10800)<1e-6&&Math.abs(ar(ringLike.polys[1].pts)-3600)<1e-6);
  var flush=await ex([[OPS.setFillRGBColor,[0,0,255]],path(sq(0,0,100,20).concat(sq(80,0,20,100),sq(0,80,100,20),sq(0,0,20,100))),[OPS.fill]]);
  check('rings whose edges coincide fall back to separate solid areas',flush.polys.length===4&&flush.polys.every(function(q){return q.closed&&Math.abs(ar(q.pts)-2000)<1e-6;}));
  var adj=await ex([[OPS.setFillRGBColor,[0,0,255]],path(sq(0,0,10,10).concat(sq(10,0,10,10))),[OPS.fill]]);
  check('rings that only share an edge are both kept as solid areas',adj.polys.length===2&&adj.polys.every(function(q){return q.closed&&Math.abs(ar(q.pts)-100)<1e-6;}));
  function tx(items){var pg={getViewport:function(){return {width:842,height:595,transform:[1,0,0,-1,0,595]};},getOperatorList:async function(){return {fnArray:[],argsArray:[]};},getTextContent:async function(){return {items:items};}};return PDF2DXF.extractVector(pg,{OPS:OPS},{noWide:true});}
  var vt=await tx([{str:'中文',dir:'ttb',width:20,height:40,transform:[20,0,0,20,300,500],hasEOL:false},{str:'AB',dir:'ltr',width:20,height:10,transform:[10,0,0,10,50,50],hasEOL:false}]);
  check('vertical text becomes one upright character per TEXT, top to bottom',vt.texts.length===3&&vt.texts[0].str==='中'&&vt.texts[1].str==='文'&&Math.abs(vt.texts[0].x-290)<1e-6&&Math.abs(vt.texts[0].y-482.4)<1e-6&&Math.abs(vt.texts[1].x-290)<1e-6&&Math.abs(vt.texts[1].y-462.4)<1e-6&&vt.texts[0].rot===0&&vt.texts[2].str==='AB');
  var vr=await tx([{str:'中文',dir:'ttb',width:20,height:40,transform:[0,20,-20,0,100,100],hasEOL:false}]);
  check('rotated vertical text advances along the rotated direction',vr.texts.length===2&&Math.abs(vr.texts[0].x-117.6)<1e-6&&Math.abs(vr.texts[0].y-90)<1e-6&&Math.abs(vr.texts[1].x-137.6)<1e-6&&Math.abs(vr.texts[1].y-90)<1e-6&&Math.abs(vr.texts[0].rot-90)<1e-6);
})()
`,ctx);
vecTests.then(function(){console.log('PASS vector extraction tests finished');},function(e){console.error('FAIL '+(e&&e.message||e));process.exitCode=1;});
vm.runInContext(`
var rare={data:{w:842,h:595,polys:[],texts:[{x:10,y:10,h:10,str:'\\ud842\\udfb7野家\\ud800x',rot:0,w:30}]},scale:1};
var r0=PDF2DXF.buildDxf([rare],{unit:'mm',layerMode:'single',ver:'R2000'},DXF_TPL),r1=PDF2DXF.buildDxf([rare],{unit:'mm',layerMode:'single',ver:'R2010'},DXF_TPL);
check('R2000 writes characters outside the BMP as a surrogate pair',r0.indexOf('\\\\U+D842\\\\U+DFB7\\\\U+91CE\\\\U+5BB6x')>0);
check('lone surrogates are removed from text',r1.indexOf('\\ud842\\udfb7野家x')>0&&!/\\ud800x/.test(r1));
var rw=PDF2DXF.rotateData({w:100,h:50,polys:[{pts:[0,0,100,0],closed:false,kind:'S',color:0,w:0.5,wide:2,fs:true}],texts:[]},90);
check('rotating a page keeps wide-line width',rw.polys[0].wide===2&&rw.polys[0].fs===true&&Math.abs(rw.w-50)<1e-9);
var un=PDF2DXF.unionRing([[0,0,100,0,100,100,0,100]],[50,50,150,50,150,150,50,150]);
check('unionRing returns one outline for two overlapping squares',un&&un.length===1&&un[0].length===16);
var keepA=[0,0,10,0,10,10,0,10],un2=PDF2DXF.unionRing([keepA,[100,100,200,100,200,200,100,200]],[150,150,250,150,250,250,150,250]);
check('unionRing leaves untouched rings as the same array',un2&&un2.length===2&&un2.indexOf(keepA)>=0);
`,ctx);
new vm.Script(scripts.at(-1).at(2));
console.log('PASS UI script syntax');
{
  // 轉換進行中會改到頁面狀態的操作都要先檢查 locked()
  const ui=scripts.at(-1).at(2);
  const need=[/function calApply\(all\)\{\s*if\(locked\(\)\)return;/,/async function warpApply\(\)\{\s*if\(locked\(\)\)return;/,/function warpReset\(\)\{\s*if\(locked\(\)\)return;/,/function geoApply\(all\)\{\s*if\(locked\(\)\)return;/,/function cropApply\(all\)\{ if\(locked\(\)\)return;/,/function rotMany\(fn\)\{\s*if\(!cur\|\|locked\(\)\)return;/,/\$\('deskewRange'\)\.onchange=function\(\)\{if\(!cur\)return;if\(locked\(\)\)/,/\$\('deskewNum'\)\.onchange=function\(\)\{if\(!cur\)return;if\(locked\(\)\)/,/if\(originPick\)\{if\(locked\(\)\)return;/,/\$\('originBL'\)\.onclick=function\(\)\{if\(!cur\|\|locked\(\)\)return;/,/\$\('originMid'\)\.onclick=function\(\)\{if\(!cur\|\|locked\(\)\)return;/,/\$\('originAll'\)\.onclick=function\(\)\{if\(!cur\|\|locked\(\)\)return;/,/\$\('geoClear'\)\.onclick=function\(\)\{if\(cur&&!locked\(\)\)/,/\$\('cropClear'\)\.onclick=function\(\)\{if\(cur&&!locked\(\)\)/,/\$\('clear'\)\.onclick=function\(\)\{\s*if\(locked\(\)\)return;/,/inp\.onchange=function\(\)\{if\(locked\(\)\)/,/function locked\(\)\{if\(!busy\)return false;/];
  const miss=need.filter(r=>!r.test(ui)).map(String);
  console.log((miss.length?'FAIL':'PASS')+' page-state actions are locked while a conversion is running '+JSON.stringify(miss));
  if(miss.length)process.exitCode=1;
}
// 用真的 pdf.js 開一份測試 PDF，從開檔一路做到 DXF
const pdfTests=vecTests.then(async function(){
  const pdfjs=require(path.join(__dirname,'..','vendor','pdfjs','pdf.min.js'));
  pdfjs.GlobalWorkerOptions.workerSrc=path.join(__dirname,'..','vendor','pdfjs','pdf.worker.min.js');
  const enc=new TextEncoder();
  function strm(t,extra){return '<< '+(extra||'')+' /Length '+t.length+' >>\nstream\n'+t+'\nendstream';}
  function pdf(objs){let chunks=['%PDF-1.4\n'],offs=[0],pos=chunks[0].length;objs.forEach((o,i)=>{const t=(i+1)+' 0 obj\n'+o+'\nendobj\n';offs.push(pos);chunks.push(t);pos+=enc.encode(t).length;});let x='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n';for(let i=1;i<=objs.length;i++)x+=('0000000000'+offs[i]).slice(-10)+' 00000 n \n';x+='trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n';chunks.push(x);return enc.encode(chunks.join(''));}
  const content='0 0 0 RG 1 w 50 50 m 150 50 l S\n200 200 m 300 200 l 300 300 l h 250 400 l S\n0 0 1 rg 500 100 m 600 100 l 600 200 l 500 200 l h 550 150 m 650 150 l 650 250 l 550 250 l h f\n0 0 0 rg BT /F1 12 Tf 60 500 Td (HELLO) Tj ET';
  const bytes=pdf(['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 7 0 R >> >> /Contents 4 0 R /Annots [5 0 R] >>',strm(content),'<< /Type /Annot /Subtype /Stamp /Rect [400 300 500 350] /F 4 /AP << /N 6 0 R >> >>',strm('1 0 0 RG 2 w 0 0 m 100 50 l S','/Type /XObject /Subtype /Form /BBox [0 0 100 50] /Resources << >>'),'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']);
  const doc=await pdfjs.getDocument({data:bytes,isEvalSupported:false,verbosity:0}).promise;
  const v=await ctx.PDF2DXF.extractVector(await doc.getPage(1),pdfjs,{noWide:true});
  const near=(p,q)=>p.length===q.length&&Array.prototype.every.call(p,(n,i)=>Math.abs(n-q[i])<1e-3);
  const S=v.polys.filter(q=>q.kind==='S'),F=v.polys.filter(q=>q.kind==='F');
  ctx.check('pdf.js: plain line is extracted',S.some(q=>near(q.pts,[50,50,150,50])));
  ctx.check('pdf.js: annotation appearance lands on the annotation rectangle',S.some(q=>q.color===0xff0000&&near(q.pts,[400,300,500,350])));
  ctx.check('pdf.js: line after a closed path starts from the path start',S.some(q=>near(q.pts,[200,200,250,400])));
  ctx.check('pdf.js: overlapping non-zero fill is one outline',F.length===1&&F[0].pts.length===16);
  ctx.check('pdf.js: text is extracted at its position',v.texts.length===1&&v.texts[0].str==='HELLO'&&Math.abs(v.texts[0].x-60)<1e-3&&Math.abs(v.texts[0].y-500)<1e-3);
  const dxf=ctx.PDF2DXF.buildDxf([{data:v,scale:1}],{unit:'mm',layerMode:'single',ver:'R2010',hatch:true},ctx.DXF_TPL);
  ctx.check('pdf.js: page converts to a complete DXF',dxf.trim().endsWith('EOF')&&!/NaN|undefined/.test(dxf)&&dxf.includes('HELLO')&&(dxf.match(/\n  0\nHATCH\n/g)||[]).length===1);
  await doc.destroy();
  console.log('PASS pdf.js end-to-end tests finished');
}).catch(function(e){console.error('FAIL '+(e&&e.stack||e));process.exitCode=1;});
{
  // 轉換用的資料只能依「轉換開始時記下的設定」產生，不能再讀畫面上的欄位；否則轉換途中改設定，前後頁會不一致
  const ui=scripts.at(-1).at(2),a=ui.indexOf('async function dataOf(p,o)'),b=ui.indexOf('/* ---------- 頁面清單'),body=a>=0&&b>a?ui.slice(a,b):'';
  const ok=body.length>0&&!/\$\(/.test(body)&&body.includes('vecOf(p,o)')&&body.includes('kindOf(p,o)')&&/function vecOf\(p,o\)[^\n]*\n[^\n]*\n[^\n]*o\?o\.pclip:/.test(ui)&&/function kindOf\(p,o\)\{[^\n]*o&&o\.mode\?o\.mode:/.test(ui);
  console.log((ok?'PASS':'FAIL')+' page data is built from the settings captured when conversion started');
  if(!ok)process.exitCode=1;
}

