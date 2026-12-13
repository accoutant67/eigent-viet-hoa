'use strict';
const fs=require('node:fs'),{records}=require('../dist/workflow-registry.js'),help=require('../dist/help-chat-dialogue-core.js');
const source=fs.readFileSync(require.resolve('./skill-help-worker.mjs'),'utf8');
const body=source+'\nexport default createHandler('+JSON.stringify(help.build(records))+','+JSON.stringify(help.intents)+');\n';
const target=require('node:path').join(__dirname,'../dist/_worker.js');
if(process.argv.includes('--check')){
 if(fs.readFileSync(target,'utf8')!==body)throw Error('Worker data stale: node scripts/build-skill-help.cjs');
}else fs.writeFileSync(target,body);
