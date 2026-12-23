// node build.cjs                           => clean index.html
// node build.cjs ../album.json ../out.html => an independent local edition
// No globbing or copying from any media directory. Only named inputs are read.
'use strict'
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib')
const root=__dirname
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const encode=name=>fs.readFileSync(path.join(root,name)).toString('base64')
const packed=name=>zlib.gzipSync(fs.readFileSync(path.join(root,'js/vendor',name)),{level:9}).toString('base64')
const literal=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const manifest=process.argv[2]&&path.resolve(process.argv[2])
const target=manifest&&process.argv[3]?path.resolve(process.argv[3]):path.join(root,'index.html')
if (manifest && (target===root || target.startsWith(root+path.sep))) throw Error('Store personal albums outside the clean source directory.')
const input=manifest?JSON.parse(fs.readFileSync(manifest,'utf8')):[]
const header=read('template.html').split('<!-- APP -->')[0]+'<script id="timefall-engine">'
const css=(read('styles.css')+'\n'+read('js/camera-preview.css')).replace(/fonts\/(\w+)\.ttf/g,name=>'data:font/ttf;base64,'+encode(name))
const notices=['fonts/librecaslondisplay.txt','fonts/ebgaramond.txt','fonts/notoserifsc.txt','js/vendor/README.md','js/vendor/LICENSE'].map(read).join('\n')
const resources={module:packed('vision_bundle.mjs'),loader:packed('vision_wasm_internal.js'),wasm:packed('vision_wasm_internal.wasm'),model:packed('hand_landmarker.task')}
const source=['portable','library','locale','camera-preview','scene','hud','hand','app'].map(file=>read('js/'+file+'.js')).join('\n;\n')
const core=[
  '\n/* Timefall 2026 | Offline edition\n'+notices.replaceAll('*/','* /')+'\n*/',
  '(() => {',
  "const playerShell = new Blob(["+literal(header)+",document.currentScript.textContent,'</scr'+'ipt>\\n'])",
  'const visionFiles = '+literal(resources),
  "const style=document.createElement('style'); style.textContent="+literal(css)+";document.head.append(style)",
  'document.addEventListener("DOMContentLoaded", () => {',
  'document.body.insertAdjacentHTML("afterbegin",'+literal(read('ui.html'))+')',
  'document.getElementById("loading").remove()',
  ';'+read('js/decode-heic.js'),
  ';'+source,
  '},{once:true})',
  '})()\n'
].join('\n')
if (/<\/script[\s>]/i.test(core)) throw Error('Unexpected HTML end tag inside the runtime')
new Function(core)
const items=input.map(({type,mime,width,height})=>{
  if (!['photo','video'].includes(type)||!['image/jpeg','video/mp4'].includes(mime)||![width,height].every(n=>Number.isSafeInteger(n)&&n>0)) throw Error('Invalid media descriptor')
  return {type,mime,width,height}
})
const end='</script>\n'
const tmp=target+'.tmp'
const fd=fs.openSync(tmp,'w')
try {
  const write=data=>fs.writeFileSync(fd,data)
  write(header+core+end)
  write('<script id="album-data" type="application/json">'+literal({lang:'zh',items})+end)
  input.forEach(({file,poster},i)=>{
    for(const [key,name] of [['thumb',poster],['full',file]]) {
      const binary=fs.readFileSync(path.resolve(path.dirname(manifest),name))
      if (!binary.length) throw Error('Empty media')
      write('<script type="application/octet-stream" id="'+key+'-'+i+'">')
      write(binary.toString('base64'))
      write(end)
    }
  })
  write('</body></html>\n')
} finally {fs.closeSync(fd)}
fs.renameSync(tmp,target)
console.log(path.basename(target),items.length,'items,',Math.round(fs.statSync(target).size/1048576*10)/10,'MiB')
