import {createRequire} from 'node:module';
import fs from 'node:fs';
export const require=createRequire(import.meta.url);
const ts=require('typescript');
require.extensions['.ts']=(module,file)=>{const source=fs.readFileSync(file,'utf8');module._compile(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,file)};
