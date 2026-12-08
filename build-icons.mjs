import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export async function buildIcons(directory){
 const files=['index.html','guide/index.html','donation/index.html','activities/index.html','activities/detail/index.html','notices/index.html','notices/detail/index.html','admin/index.html'];
 const icon='<link rel="icon" type="image/png" href="/images/common/logo.png?v=20261208">';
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
