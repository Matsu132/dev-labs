import {closeSync, constants, fstatSync, openSync, readSync, realpathSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const maxBytes=1024*1024;
const source='https://github.com/Matsu132/dev-labs/blob/main/';
const slug='([a-z0-9]+(?:-[a-z0-9]+)*)';
const targetPattern=new RegExp('^(?:packages/'+slug+'/README\\.md|skills/'+slug+'/SKILL\\.md)$');
const packageLinks=new RegExp('^- \\[([^\\]\\r\\n]+)\\]\\((packages/'+slug+'/README\\.md)\\)(?=[:\\s]|$)','gm');
const skillLinks=new RegExp('^- \\[([^\\]\\r\\n]+)\\]\\(('+slug+'/SKILL\\.md)\\)(?=[:\\s]|$)','gm');

function readText(path){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
 try{
  const info=fstatSync(fd);
  if(!info.isFile()||info.size>maxBytes)throw new Error();
  const bytes=Buffer.alloc(maxBytes+1);
  let offset=0;
  while(offset<bytes.length){
   const count=readSync(fd,bytes,offset,bytes.length-offset,null);
   if(count===0)break;
   offset+=count;
  }
  if(offset>maxBytes)throw new Error();
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset));
 }finally{
  closeSync(fd);
 }
}

function markdownOutsideExamples(text){
 const visible=[];
 let fence;
 for(const line of text.replace(/<!--[\s\S]*?-->/g,'').split(/\r?\n/)){
  const mark=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if(fence){
   if(mark&&mark[1][0]===fence[0]&&mark[1].length>=fence.length&&!mark[2].trim())fence=undefined;
  }else if(mark)fence=mark[1];
  else visible.push(line);
 }
 return visible.join('\n');
}

function publicTargets(mainReadme,skillReadme){
 const eligible=new Set();
 for(const match of markdownOutsideExamples(mainReadme).matchAll(packageLinks))eligible.add(match[2]);
 for(const match of markdownOutsideExamples(skillReadme).matchAll(skillLinks))eligible.add('skills/'+match[2]);
 return eligible;
}

function checkedLocalFile(root,target){
 const expected=join(root,target);
 try{return realpathSync(expected)===expected&&statSync(expected).isFile();}
 catch{return false;}
}

// Accept the saved dev-labs catalog's static section/article format,
// not arbitrary HTML or fetched pages.
function extractCatalog(html){
 const markup=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const cards=[];
 for(const kind of ['packages','skills']){
  const sectionPattern=new RegExp('<section\\b[^>]*\\sid\\s*=\\s*(?:"'+kind+'"|\''+kind+'\')[^>]*>([\\s\\S]*?)<\\/section\\s*>','gi');
  const sections=[...markup.matchAll(sectionPattern)];
  if(sections.length!==1)return;
  const contents=sections[0][1];
  const openings=[...contents.matchAll(/<article\b[^>]*>/gi)];
  const articles=[...contents.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article\s*>/gi)];
  if(openings.length!==articles.length)return;
  for(const [,article] of articles){
   const heading=[...article.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3\s*>/gi)];
   const links=heading.length===1?[...heading[0][1].matchAll(/<a\b[^>]*\shref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi)]:[];
   cards.push({kind,href:links.length===1?(links[0][1]??links[0][2]):undefined});
  }
 }
 return cards;
}

export function checkPagesCatalog(repo,catalog){
 try{
  const root=realpathSync(repo);
  const metadata=['README.md','skills/README.md'];
  if(!metadata.every(target=>checkedLocalFile(root,target)))throw new Error();
  const eligible=publicTargets(...metadata.map(target=>readText(join(root,target))));
  const cards=extractCatalog(readText(catalog));
  if(!cards)return {exit:2,findings:[{code:'INVALID_CATALOG'}]};

  const present=new Set();
  const findings=[];
  for(const [card,{kind,href}] of cards.entries()){
   const target=href?.startsWith(source)?href.slice(source.length):'';
   if(!targetPattern.test(target)||!target.startsWith(kind+'/')){
    findings.push({code:'INVALID_CARD_TARGET',card});
    continue;
   }
   if(present.has(target))findings.push({code:'DUPLICATE_CARD',card,target});
   present.add(target);
   if(!checkedLocalFile(root,target))findings.push({code:'ORPHAN_CARD',card,target});
   else if(!eligible.has(target))findings.push({code:'NOT_PUBLICLY_LISTED',card,target});
  }
  for(const target of [...eligible].sort()){
   if(!checkedLocalFile(root,target))findings.push({code:'MISSING_REPOSITORY_TARGET',target});
   if(!present.has(target))findings.push({code:'MISSING_CARD',target});
  }
  return {exit:findings.length?1:0,findings};
 }catch{
  return {exit:2,findings:[{code:'INVALID_INPUT'}]};
 }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const args=process.argv.slice(2);
 const result=args.length===2?checkPagesCatalog(...args):{exit:2,findings:[{code:'INVALID_INPUT'}]};
 console.log(JSON.stringify({findings:result.findings},null,2));
 process.exitCode=result.exit;
}
