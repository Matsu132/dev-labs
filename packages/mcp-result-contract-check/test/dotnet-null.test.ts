import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {test} from "node:test";
import {fileURLToPath} from "node:url";

const cli=fileURLToPath(new URL("../src/cli.js",import.meta.url));
const fixture=(name:string):string=>fileURLToPath(new URL("../../examples/dotnet-null/"+name+".json",import.meta.url));
const cases=[
  {name:"required nullable field omitted", schema:"schema", result:"omitted", status:1},
  {name:"required nullable field present as null and optional field omitted", schema:"schema", result:"nullable", status:0},
  {name:"required nullable field present as a string", schema:"schema", result:"value", status:0},
  {name:"required non-nullable field present as null", schema:"schema-nonnullable", result:"nullable", status:1},
];

for(const fixtureCase of cases){
  test(fixtureCase.name,()=>{
    const r=spawnSync(process.execPath,[cli,"--expect-outcome","success","--redact-paths",
      fixture(fixtureCase.schema),fixture(fixtureCase.result)],{encoding:"utf8",timeout:5000});
    assert.equal(r.error,undefined);
    assert.equal(r.status,fixtureCase.status,r.stdout+r.stderr);
    const report=JSON.parse(r.stdout) as {findings:{severity:string;code:string}[]};
    if(fixtureCase.status===0)assert.deepEqual(report.findings,[]);
    else {
      assert.ok(report.findings.some(f=>f.severity==="error"));
      assert.doesNotMatch(r.stdout,/displayNote|optionalNote|synthetic/);
    }
  });
}
