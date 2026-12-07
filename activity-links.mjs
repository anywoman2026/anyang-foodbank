// Keep prose as text; create anchors only for validated web addresses.
export function linkParts(text) {
  const parts=[];
  const pattern=/(?<![\p{L}\p{N}_@])(?:https?:\/\/|www\.)[^\s<>"'‘’“”]+/giu;
  let cursor=0;
  for(const match of text.matchAll(pattern)) {
    let label=match[0].replace(/[.,!?;:。，！？、…]+$/u,'');
    for(const [open,close] of [['(',')'],['[',']'],['{','}']]) {
      while(label.endsWith(close)&&label.split(close).length>label.split(open).length) label=label.slice(0,-1);
    }
    let url;
    try {
      url=new URL(/^www\./i.test(label)?'https://'+label:label);
      if(!['https:','http:'].includes(url.protocol)||!url.hostname||url.username||url.password)continue;
    } catch {continue;}
    if(match.index>cursor)parts.push({text:text.slice(cursor,match.index)});
    parts.push({text:label,href:url.href});
    cursor=match.index+label.length;
  }
  if(cursor<text.length)parts.push({text:text.slice(cursor)});
  return parts;
}

export function renderActivityText(text, documentObject=document) {
  const container=documentObject.createElement('div');
  container.className='activity-full-content';
  for(const part of linkParts(text)) {
    const node=documentObject.createElement(part.href?'a':'span');
    node.textContent=part.text;
    if(part.href){node.href=part.href;node.target='_blank';node.rel='noopener noreferrer';node.className='activity-inline-link';}
    container.append(node);
  }
  return container;
}
