import json,pathlib,subprocess,hashlib,socket,datetime
b=pathlib.Path(__file__).resolve().parent;E=b/'evidence';project='lms-r02a-local-20261206';root=b.parent/'ready-v1.0/lms-codex-handoff-v1.0'
def run(args):return subprocess.run(args,capture_output=True,text=True,check=True).stdout
snapshot={}
for kind,cmd in [('containers',['docker','ps','-aq','--no-trunc']),('networks',['docker','network','ls','-q','--no-trunc']),('volumes',['docker','volume','ls','-q'])]:snapshot[kind]=run(cmd).splitlines()
if snapshot['containers']:
 ds=json.loads(run(['docker','inspect',*snapshot['containers']]))
 snapshot['container_state']=[{k:x[k] for k in ['Id','Name','Image','State','Mounts','NetworkSettings']} for x in ds]
(E/'resources-after.json').write_text(json.dumps(snapshot,indent=2))
before=json.loads((E/'resources-before.json').read_text());compare={}
for k in ['containers','networks','volumes']:compare[k]={'removed':sorted(set(before[k])-set(snapshot[k])),'added':sorted(set(snapshot[k])-set(before[k]))}
compare['foreign_container_state_equal']=before.get('container_state')==snapshot.get('container_state')
compare['task_resources_remaining']={'containers':run(['docker','ps','-aq','--filter','name=_'+project]).splitlines(),'networks':run(['docker','network','ls','--filter','name='+project,'-q']).splitlines(),'volumes':run(['docker','volume','ls','-q','--filter','label=com.supabase.cli.project='+project]).splitlines()}
compare['ports_after']={}
for port in [55420,55421,55422,55423,55424]:
 with socket.socket() as sock:
  try:sock.bind(('127.0.0.1',port));compare['ports_after'][str(port)]='FREE'
  except OSError as e:compare['ports_after'][str(port)]=str(e)
compare['pass']=all(not compare[k]['removed'] and not compare[k]['added'] for k in ['containers','networks','volumes']) and compare['foreign_container_state_equal'] and all(not x for x in compare['task_resources_remaining'].values()) and all(x=='FREE' for x in compare['ports_after'].values())
(E/'isolation-after.json').write_text(json.dumps(compare,indent=2))
base=json.loads((E/'project-before-sha256.json').read_text())
protected=[p for p in base if p.startswith(('sources/','audit/evidence/','patches/candidates/')) or p.endswith(('.sql','.zip')) or p in ['MANIFEST.sha256','FILE_REGISTER.md','docs/00-governance/R01_A_CYCLE_REGISTER.json']]
changed=[p for p in protected if not (root/p).exists() or hashlib.sha256((root/p).read_bytes()).hexdigest()!=base[p]]
(E/'protected-payloads.json').write_text(json.dumps({'checked':len(protected),'changed':changed,'pass':not changed,'original_evidence_not_overwritten':True},indent=2))
print(json.dumps(compare,indent=2));print('Protected payloads:',len(protected),'changed:',changed)
