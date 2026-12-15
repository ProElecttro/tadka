import {build} from 'vite'
import {build as bundle} from 'esbuild'
import {readFileSync, readdirSync} from 'node:fs'
import {extname} from 'node:path'

const temp = '.web-build'
await build({root:'client',configFile:false,build:{outDir:'../'+temp,emptyOutDir:true}})
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'}
const assets = {}
for (const path of readdirSync(temp, {recursive:true})) {
  const type = types[extname(path)]
  if (type) assets['/'+path] = [type,readFileSync(temp+'/'+path).toString('base64')]
}
await bundle({entryPoints:['worker.js'],outfile:'dist/server/index.js',bundle:true,platform:'browser',format:'esm',
  define:{WEB_ASSETS:JSON.stringify(assets)}})
