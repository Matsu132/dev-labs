import {readFileSync,statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const maxBytes=256*1024;
const headings=new Map([
 ['Packages','packages'],['パッケージ','packages'],
 ['Agent skills','skills'],['エージェント向けスキル','skills'],
]);
const docs={
 packages:/^packages\/[a-z0-9]+(?:-[a-z0-9]+)*\/README\.md$/,
 skills:/^skills\/[a-z0-9]+(?:-[a-z0-9]+)*\/SKILL\.md$/,
};

function readmeTargets(markdown){
 const targets=new Set(),sections=new Set(),invalid=[];
 let scope,fence;
 const lines=markdown.replace(/<!--[\s\S]*?-->/g,'').split(/\r?\n/);
 for(const text of lines){
  const mark=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(text);
  if(fence){
   if(mark&&mark[1][0]===fence[0]&&mark[1].length>=fence.length&&!mark[2].trim())fence=undefined;
   continue;
  }
  if(mark){fence=mark[1];continue;}
  const heading=/^ {0,3}(#{1,6})\s+(.+)$/.exec(text);
  if(heading&&heading[1].length<=2){
   scope=heading[1].length===2?headings.get(heading[2].trim().replace(/\s+#+$/,'')):undefined;
   if(scope){
    if(sections.has(scope))invalid.push({code:'DUPLICATE_SECTION',scope});
    sections.add(scope);
   }
   continue;
  }
  if(!scope||!/^[-*+]\s+/.test(text))continue;
  const link=/^[-*+]\s+\[[^\]\r\n]+\]\(([^()\s]+)\)(?=\s|:|$)/.exec(text);
  const target=link?.[1].replace(/^\.\//,'');
  if(!target||!docs[scope].test(target)){
   invalid.push({code:'INVALID_LIST_ENTRY',scope});
   continue;
  }
  if(targets.has(target))invalid.push({code:'DUPLICATE_TARGET',target});
  targets.add(target);
 }
 for(const scope of Object.keys(docs)){
  if(!sections.has(scope))invalid.push({code:'MISSING_SECTION',scope});
 }
 return {targets,invalid};
}

/** Compare only explicit package and skill entries, not prose or example links. */
export function checkReadmeParity(english,japanese){
 const en=readmeTargets(english),ja=readmeTargets(japanese);
 const onlyIn=(left,right)=>[...left].filter(target=>!right.has(target)).sort();
 const missingInEnglish=onlyIn(ja.targets,en.targets);
 const missingInJapanese=onlyIn(en.targets,ja.targets);
 const invalid=[
  ...en.invalid.map(finding=>({...finding,language:'en'})),
  ...ja.invalid.map(finding=>({...finding,language:'ja'})),
 ];
 return {missingInEnglish,missingInJapanese,invalid};
}

function readLocal(path){
 const info=statSync(path);
 if(!info.isFile()||info.size>maxBytes)throw new Error();
 const data=readFileSync(path);
 if(data.length>maxBytes)throw new Error();
 return new TextDecoder('utf-8',{fatal:true}).decode(data);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const args=process.argv.slice(2);
 try{
  if(args.length!==0&&args.length!==2)throw new Error();
  const [en,ja]=args.length?args:[new URL('../README.md',import.meta.url),new URL('../README.ja.md',import.meta.url)];
  const report=checkReadmeParity(readLocal(en),readLocal(ja));
  console.log(JSON.stringify(report,null,2));
  process.exitCode=report.invalid.length?2:report.missingInEnglish.length||report.missingInJapanese.length?1:0;
 }catch{
  console.log(JSON.stringify({code:'INVALID_README_INPUT'}));
  process.exitCode=2;
 }
}
