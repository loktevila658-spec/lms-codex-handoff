import pathlib,json,subprocess,time,datetime,hashlib,sys
b=pathlib.Path(__file__).resolve().parent;E=b/'evidence';project='lms-r02a-local-20261206'
rows=json.loads((E/'image-registry-lock.json').read_text());deadline=time.monotonic()+2400
ready={};started=False
result={'project_id':project,'started_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'WAITING_FOR_VERIFIED_IMAGES','start_exit_code':None,'health_exit_code':None,'stop_exit_code':None}
def save(): (E/'lifecycle.json').write_text(json.dumps(result,indent=2))
def cmd(args,timeout=60):
 p=subprocess.run(args,capture_output=True,text=True,timeout=timeout)
 with (E/'commands.jsonl').open('a') as f:f.write(json.dumps({'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'argv':args,'exit_code':p.returncode})+'\n')
 return p
save()
try:
 while len(ready)<4:
  for row in rows:
   if row['service'] in ready:continue
   ref=row['image'].split(':')[0]+'@'+row['index_digest']
   p=cmd(['docker','image','inspect',ref])
   if p.returncode!=0:
    record=E/('host-import-'+row['service']+'.json')
    if not record.exists():continue
    proof=json.loads(record.read_text());assert proof['diff_ids_verified'] and proof['compressed_blob_digests_verified']
    p=cmd(['docker','image','inspect',row['image']]);assert p.returncode==0
   ins=json.loads(p.stdout)[0];assert ins['Architecture']=='arm64'
   assert ins['Id'] in [row['config_digest'],row['index_digest'],row['arm64_manifest_digest']]
   if row['index_digest'] not in str(ins['RepoDigests']):
    proof=json.loads((E/('host-import-'+row['service']+'.json')).read_text());assert proof['local_image_id']==ins['Id']
   # CLI checks its bundled tag locally; no registry/version substitution.
   t=cmd(['docker','tag',ref if row['index_digest'] in str(ins['RepoDigests']) else ins['Id'],row['image']]);assert t.returncode==0,t.stderr
   ready[row['service']]={'image':row['image'],'official_index_digest':row['index_digest'],'official_arm64_manifest_digest':row['arm64_manifest_digest'],'local_image_id':ins['Id'],'repo_digests':ins['RepoDigests'],'architecture':ins['Architecture'],'size':ins['Size'],'source_config_digest':row['config_digest']}
   (E/'verified-local-image-lock.json').write_text(json.dumps(ready,indent=2));print('IMAGE_READY',row['service'],flush=True)
  if len(ready)==4:break
  if time.monotonic()>deadline:raise TimeoutError('Official pinned image acquisition did not complete within lifecycle wait budget')
  time.sleep(10)
 result['status']='STARTING';save();started=True
 flags=['start','--exclude','realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor','--network-id',project]
 p=subprocess.run(['python3',str(b/'cli.py'),*flags],capture_output=True,text=True,timeout=600)
 result['start_exit_code']=p.returncode;(E/'lifecycle-start-sanitized.txt').write_text(p.stdout+p.stderr);print('START_EXIT',p.returncode,flush=True);save()
 if p.returncode==0:
  result['status']='HEALTH_CHECKS';save()
  p=subprocess.run(['python3',str(b/'health.py')],capture_output=True,text=True,timeout=240)
  result['health_exit_code']=p.returncode;(E/'health-run.txt').write_text(p.stdout+p.stderr);print('HEALTH_EXIT',p.returncode,flush=True);save()
 else:result['status']='START_FAILED';save()
except Exception as exc:
 result['exception']=type(exc).__name__+': '+str(exc);result['status']='BLOCKED';save();print(result['exception'],flush=True)
finally:
 if started:
  p=subprocess.run(['python3',str(b/'cli.py'),'stop','--project-id',project,'--no-backup','--network-id',project],capture_output=True,text=True,timeout=180)
  result['stop_exit_code']=p.returncode;(E/'lifecycle-stop-sanitized.txt').write_text(p.stdout+p.stderr);print('STOP_EXIT',p.returncode,flush=True)
 # Remove only this task-owned empty network; refuses if still attached.
 p=cmd(['docker','network','inspect',project])
 if p.returncode==0:
  net=json.loads(p.stdout)[0];assert net['Labels'].get('lms.task')=='R02-a'
  if not net['Containers']:
   p=cmd(['docker','network','rm',project]);result['network_remove_exit_code']=p.returncode
  else:result['network_remove_exit_code']='BLOCKED_NONEMPTY'
 result['finished_utc']=datetime.datetime.now(datetime.timezone.utc).isoformat()
 if result['start_exit_code']==0 and result['health_exit_code']==0 and result['stop_exit_code']==0:result['status']='LIFECYCLE_EXECUTED_REVIEW_HEALTH_SUMMARY'
 save();print(json.dumps(result,indent=2),flush=True)
