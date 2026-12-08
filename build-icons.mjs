import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export async function buildIcons(directory){
 const files=['index.html','guide/index.html','donation/index.html','activities/index.html','activities/detail/index.html','notices/index.html','notices/detail/index.html','admin/index.html'];
 // Preserve the original logo pixels and center them on a square SVG canvas.
 // Embedded PNG keeps the favicon self-contained for search crawlers/browsers.
 const png=await readFile(resolve(directory,'images/common/logo.png'));
 if(png.subarray(1,4).toString()!=='PNG')throw Error('Logo must be PNG');
 const width=png.readUInt32BE(16),height=png.readUInt32BE(20),edge=Math.max(width,height);
 if(!width||!height)throw Error('Invalid logo dimensions');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 ${edge} ${edge}"><title>안양 푸드뱅크</title><rect width="${edge}" height="${edge}" fill="white"/><image x="${(edge-width)/2}" y="${(edge-height)/2}" width="${width}" height="${height}" href="data:image/png;base64,${png.toString('base64')}"/></svg>`;
 await writeFile(resolve(directory,'favicon.svg'),svg);
 const icon='<link rel="shortcut icon" type="image/svg+xml" sizes="any" href="/favicon.svg">\n<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg">';
 for(const file of files){
  const path=resolve(directory,file);
  let html=await readFile(path,'utf8');
  if(!/<\/head>/i.test(html))throw Error('Missing head: '+file);
  html=html.replace(/<link\b(?=[^>]*\brel=["'](?:shortcut )?icon["'])[^>]*>/gi,'');
  await writeFile(path,html.replace(/<\/head>/i,icon+'\n</head>'));
 }
 console.log(`Favicon: original Food Bank logo linked on ${files.length} pages`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await buildIcons(resolve('dist'));
