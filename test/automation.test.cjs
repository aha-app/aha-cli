const {test}=require('node:test');
const assert=require('node:assert/strict');
const {setup,run}=require('./helpers.cjs');
const rule={id:'7712000000000000001',name:'Review ready',enabled:false,trigger_kind:'field_changed',trigger_record_type:'feature',trigger_field:'name',values:['Ready'],change_type:'=',trigger_conditions:[{field:'progress',change_type:'>',values:['50']}],run_count:0};
const action={id:'7712000000000000002',type:'create_task',automation:{id:rule.id,name:rule.name},task:{type:'task',name:'Review',body:'<p>Keep &amp; text</p>',due_date:'next_day',assigned_to_user:'unassigned',custom_field_definition_id:null}};

test('automation create resolves workspace and preserves conditions and explicit disabled state',async t=>{
 const {dir,requests}=await setup(t,req=>({record:req.url.startsWith('/api/v3/projects/')?{id:'88'}:rule}));
 const payload={name:'Review ready',trigger_kind:'field_changed',trigger_record_type:'feature',trigger_field:'name',values:['Ready'],change_type:'=',trigger_conditions:[{field:'progress',change_type:'>',values:['50']}],project_id:'DEMO',enabled:false};
 const result=await run(dir,['automation','create','--input','-','--json'],{input:JSON.stringify(payload)});assert.equal(result.code,0,result.stderr);assert.deepEqual(requests.at(-1).body.record,{...payload,project_id:'88'});assert.deepEqual(JSON.parse(result.stdout),rule);
 const flags=await run(dir,['automation','create','--workspace','88','--record-type','feature','--trigger-kind','record_created','-t','Created','--enabled=false','--json']);assert.equal(flags.code,0,flags.stderr);assert.equal(requests.at(-1).body.record.enabled,false);
});

test('automation edits send only requested keys including explicit false and condition clearing',async t=>{
 const {dir,requests}=await setup(t,()=>({record:rule}));
 for(const [args,patch] of [[['-t','Renamed'],{name:'Renamed'}],[['--enabled=false'],{enabled:false}],[['--input','-'],{enabled:true,trigger_conditions:[]}]] ){
 const result=await run(dir,['automation','edit',rule.id,...args,'--json'],{input:JSON.stringify(patch)});assert.equal(result.code,0,result.stderr);assert.equal(requests.at(-1).method,'PUT');assert.deepEqual(requests.at(-1).body.record,patch);}
 assert.ok(requests.every(x=>!('actions' in x.body.record)));
});

test('action create exposes supported structured action families without rewriting HTML',async t=>{
 const {dir,requests}=await setup(t,()=>({record:action}));
 for(const config of [{type:'update_field',field:{field:'progress',action:'set',values:['50']}},{type:'update_related_field',field:{related_record_type:'release',field:'release_date',action:'copy',source:'current_date',sub_action:'next_day'}},{type:'create_comment',comment:{body:'<p>HTML &amp; text</p>'}},{type:'create_idea_admin_response',comment:{body:'<p>Response</p>'}},{type:'create_task',task:{type:'approval',name:'Review',body:'<p>HTML</p>',due_date:'next_day',assigned_to_user:'values',values:[{id:'100',type:'user'},{id:'101',type:'approval_group'}]}},{type:'create_requirement',requirement:{name:'Check',body:'<p>HTML</p>',assigned_to_user:'unassigned'}},{type:'create_document',document:{name:'Note',body:'<p>HTML</p>',tag_ids:['30'],inherit_tags:false}},{type:'send_email',email:{to:'values',values:[{id:'100',type:'user'}],subject:'Review',body:'<p>HTML</p>'}},{type:'create_custom_table_record',custom_table_record:{link_custom_field_definition_id:'30',fields:[{custom_field_definition_id:'31',action:'set',values:['50']}] }},{type:'resend_to_integration'}]){
  const payload={automation_id:rule.id,...config};const result=await run(dir,['automation-action','create','--input','-','--json'],{input:JSON.stringify(payload)});assert.equal(result.code,0,JSON.stringify(payload)+result.stderr);assert.deepEqual(requests.at(-1).body.record,payload);
 }
});

test('partial action edits reconstruct full writable configuration and preserve other actions',async t=>{
 const {dir,requests}=await setup(t,req=>({record:action}));
 const result=await run(dir,['automation-action','edit',action.id,'--input','-','--json'],{input:'{"task":{"name":"Renamed"}}'});assert.equal(result.code,0,result.stderr);assert.equal(requests[0].method,'GET');assert.match(new URL(requests[0].url,'https://test').searchParams.get('fields'),/task/);assert.deepEqual(requests[1].body.record,{task:Object.fromEntries(Object.entries({...action.task,name:'Renamed'}).filter(([key])=>key!=='custom_field_definition_id'))});assert.equal(requests[1].method,'PUT');assert.deepEqual(JSON.parse(result.stdout),action);
});

test('action edits refuse capped/missing configurations and mismatched payloads without writing',async t=>{
 for(const record of [{...action,task:{...action.task,values:{records:[{id:'100',type:'user'}],has_more:true}}},{id:action.id},{...action,task:null}]){
 const {dir,requests}=await setup(t,()=>({record}));const result=await run(dir,['automation-action','edit',action.id,'--input','-','--json'],{input:'{"task":{"name":"New"}}'});assert.equal(result.code,1);assert.equal(result.stdout,'');assert.equal(requests.length,1);assert.equal(requests[0].method,'GET');
 }
 const {dir,requests}=await setup(t,()=>({record:action}));const result=await run(dir,['automation-action','edit',action.id,'--input','-','--json'],{input:'{"comment":{"body":"x"}}'});assert.equal(result.code,1);assert.match(result.stderr,/does not apply/);assert.equal(requests.length,1);
});

test('automation lists follow cursors with required parents, selection, filters and sort warnings',async t=>{
 for(const [topic,tail,path,record] of [['automation',['list','--workspace','88'],'automations',rule],['automation-action',['list','--automation',rule.id],'automation_actions',action],['automation',['logs',rule.id],`automations/${rule.id}/automation_logs`,{id:'3',severity:'warn',message:'Retry',created_at:'2026-11-30T00:00:00Z'}]]){
 let page=0;const {dir,requests}=await setup(t,()=>({records:[record],pagination:{has_more:++page===1,next_cursor:page===1?'cursor+/=':null,truncated:page===2}}));const result=await run(dir,[topic,...tail,'--fields','id','--filters','{"eq[id]":"3"}','--sort','created_at','--json']);assert.equal(result.code,0,result.stderr);assert.deepEqual(JSON.parse(result.stdout),[record,record]);assert.match(result.stderr,/truncated/);assert.ok(requests.every(x=>x.url.startsWith('/api/v3/'+path+'?')));const q=new URL(requests[1].url,'https://test').searchParams;assert.equal(q.get('after'),'cursor+/=');assert.equal(q.get('filter.eq[id]'),'3');assert.equal(q.get('fields'),'id');if(topic==='automation-action')assert.equal(q.get('automation_id'),rule.id);else if(tail[0]==='list')assert.equal(q.get('project_id'),'88');
 }
});

test('automation tables, readable views, raw JSON and embedded warning contracts',async t=>{
 const {dir}=await setup(t,req=>req.url.includes('/automation_actions?')?{records:[action],pagination:{has_more:false}}:req.url.includes('automation_logs?')?{records:[{id:'3',severity:'info',message:'One\nTwo'}],pagination:{has_more:false}}:{record:{...rule,logs:{records:[],has_more:true}}});
 const view=await run(dir,['automation','view',rule.id]);assert.equal(view.code,0,view.stderr);assert.match(view.stdout,/enabled: no/);assert.match(view.stdout,/run_count: 0/);assert.match(view.stderr,/incomplete/);
 const list=await run(dir,['automation-action','list','--automation',rule.id]);assert.equal(list.code,0,list.stderr);assert.match(list.stdout,/ID\s+STATE\s+TITLE\s+AUTOMATION/);assert.match(list.stdout,/create_task\s+Review ready/);
 const logs=await run(dir,['automation','logs',rule.id]);assert.equal(logs.code,0,logs.stderr);assert.match(logs.stdout,/One Two/);assert.match(logs.stdout,/STATE\s+TITLE/);
 const details=await setup(t,()=>({record:action}));const human=await run(details.dir,['automation-action','view',action.id]);assert.match(human.stdout,/Keep & text/);const json=await run(details.dir,['automation-action','view',action.id,'--json']);assert.deepEqual(JSON.parse(json.stdout),action);
});

test('invalid/missing cursors fail without partial stdout',async t=>{
 const {dir}=await setup(t,()=>({records:[rule],pagination:{has_more:true,next_cursor:null}}));for(const args of [['automation','list','--workspace','88'],['automation','logs',rule.id],['automation-action','list','--automation',rule.id]]){const result=await run(dir,[...args,'--json']);assert.equal(result.code,1);assert.equal(result.stdout,'');assert.match(result.stderr,/incomplete/);}
});

test('invalid scopes, read-only fields, unsupported configuration and numeric IDs fail before API access',async t=>{
 const {dir,requests}=await setup(t);for(const args of [['automation','view','ABC-1'],['automation','logs','bad'],['automation','list'],['automation-action','list'],['automation-action','list','--automation','bad'],['automation','list','--workspace','88','--per-page','201'],['automation','logs',rule.id,'--search','anything']]){const result=await run(dir,[...args,'--json']);assert.equal(result.code,1,JSON.stringify(args));assert.equal(result.stdout,'');}
 for(const [topic,verb,patch] of [['automation','edit',{project_id:'88'}],['automation','edit',{trigger_record_type:'feature'}],['automation','edit',{run_count:0}],['automation','edit',{actions:[]}],['automation','edit',{enabled:'false'}],['automation','edit',{trigger_delay:5}],['automation','edit',{trigger_conditions:[{field:'name',typo:'x'}]}],['automation','edit',{}],['automation-action','edit',{type:'create_comment'}],['automation-action','edit',{automation_id:'1'}],['automation-action','create',{automation_id:1,type:'create_comment',comment:{body:'x'}}],['automation-action','create',{automation_id:'1',type:'create_comment',comment:{body:'x',unknown:true}}],['automation-action','create',{automation_id:'1',type:'send_to_integration',integration_mapping:{integration_id:'2'}}],['automation-action','create',{automation_id:'1',type:'create_custom_table_record',custom_table_record:{custom_table_id:'2'}}]]){const result=await run(dir,[topic,verb,...(verb==='edit'?[rule.id]:[]),'--input','-','--json'],{input:JSON.stringify(patch)});assert.equal(result.code,1,JSON.stringify(patch)+result.stderr);assert.equal(result.stdout,'');}
 const conflict=await run(dir,['automation','edit',rule.id,'--input','-','--enabled','--json'],{input:'{"enabled":false}'});assert.equal(conflict.code,1);assert.equal(requests.length,0);
});

test('deletion requires confirmation, cancellation is read only and JSON output is shared',async t=>{
 for(const topic of ['automation','automation-action']){
 const {dir,requests}=await setup(t,req=>req.method==='DELETE'?{status:204}:{record:topic==='automation'?rule:action});const args=[topic,'delete',topic==='automation'?rule.id:action.id];const denied=await run(dir,[...args,'--json']);assert.equal(denied.code,1);assert.equal(requests.length,0);const cancelled=await run(dir,args,{answers:{confirmed:false}});assert.equal(cancelled.code,0,cancelled.stderr);assert.match(cancelled.stdout,/canceled/);assert.equal(requests.length,1);const done=await run(dir,[...args,'--yes','--json']);assert.equal(done.code,0,done.stderr);assert.deepEqual(JSON.parse(done.stdout),{id:args[2],deleted:true});assert.equal(requests.at(-1).method,'DELETE');
 }
});

test('v3 permission/not-found and action validation errors propagate with no write fallback or retries',async t=>{
 const {dir,requests}=await setup(t,req=>req.url.includes('/404?')?{status:404,error:'No such automation'}:req.method==='PUT'?{status:422,error:'Action configuration rejected'}:req.url.includes('/automation_actions/')?{record:action}:{status:403,error:'Not permitted'});
 for(const id of [rule.id,'404']){const result=await run(dir,['automation','view',id,'--json']);assert.equal(result.code,1);assert.match(result.stderr,/HTTP (403|404)/);}
 const result=await run(dir,['automation-action','edit',action.id,'--input','-','--json'],{input:'{"task":{"name":"No"}}'});assert.equal(result.code,1);assert.match(result.stderr,/Action configuration rejected/);assert.equal(requests.filter(x=>x.method==='PUT').length,1);assert.ok(requests.every(x=>x.url.startsWith('/api/v3/')));
});

test('automation create prompts only for an interactive name and colon aliases work',async t=>{
 const {dir,requests}=await setup(t,()=>({record:rule}));const base=['automation','create','--workspace','88','--record-type','feature','--trigger-kind','record_created'];const interactive=await run(dir,base,{answers:{title:'Prompted'}});assert.equal(interactive.code,0,interactive.stderr);assert.equal(requests.at(-1).body.record.name,'Prompted');const missing=await run(dir,[...base,'--json'],{answers:{title:'Never'}});assert.equal(missing.code,1);const alias=await run(dir,['automation:view',rule.id,'--json']);assert.equal(alias.code,0,alias.stderr);assert.deepEqual(JSON.parse(alias.stdout),rule);
});

test('unreadable explicit action recipients block partial edits unless a replacement is supplied',async t=>{
 for(const [type,key,mode] of [['create_task','task','assigned_to_user'],['send_email','email','to']]){
 const current={id:action.id,type,[key]:{...(key==='task'?action.task:{subject:'Review',body:'<p>Keep</p>'}),[mode]:'values'}};
 const {dir,requests}=await setup(t,()=>({record:current}));
 const patch={[key]:{body:'<p>Changed</p>'}};const blocked=await run(dir,['automation-action','edit',action.id,'--input','-','--json'],{input:JSON.stringify(patch)});assert.equal(blocked.code,1);assert.match(blocked.stderr,/cannot expose existing/);assert.equal(requests.length,1);
 patch[key].values=[{id:'100',type:'user'}];const explicit=await run(dir,['automation-action','edit',action.id,'--input','-','--json'],{input:JSON.stringify(patch)});assert.equal(explicit.code,0,explicit.stderr);assert.deepEqual(requests.at(-1).body.record[key].values,patch[key].values);assert.equal(requests.at(-1).body.record[key][mode],'values');
 }
});
