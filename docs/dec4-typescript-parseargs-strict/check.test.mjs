import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parse} from './case.mjs';
test("parseargs-strict",async()=>{
 assert.deepEqual({...parse(['--label','green','-a'])},{label:'green',all:true});
 assert.throws(()=>parse(['--extra']),{code:'ERR_PARSE_ARGS_UNKNOWN_OPTION'});
 assert.throws(()=>parse(['--label']),{code:'ERR_PARSE_ARGS_INVALID_OPTION_VALUE'});
});
