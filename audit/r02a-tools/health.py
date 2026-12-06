import subprocess,pathlib,json,socket,urllib.request,urllib.error,datetime,re
b=pathlib.Path(__file__).resolve().parent;E=b/'evidence';project='lms-r02a-local-20261206'
def run(args):
 p=subprocess.run(args,capture_output=True,text=True,timeout=40)
 with (E/'commands.jsonl').open('a') as f:f.write(json.dumps({'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'argv':args,'exit_code':p.returncode})+'\n')
 return p
ids=run(['docker','ps','-aq','--filter','name=_'+project]).stdout.splitlines()
assert ids,'No task containers'
ds=json.loads(run(['docker','inspect',*ids]).stdout)
state=[];bad=[]
for d in ds:
 name=d['Name'].lstrip('/');assert name.endswith('_'+project),name
 ports=d['NetworkSettings']['Ports'];networks=list(d['NetworkSettings']['Networks'])
 for port,binds in ports.items():
  for binding in binds or []:
   if binding['HostIp'] not in ['127.0.0.1','::1']:bad.append({'container':name,'binding':binding})
 if networks!=[project]:bad.append({'container':name,'networks':networks})
 public_env={}
 for e in d['Config']['Env']:
  key,_,value=e.partition('=')
  if key in ['PGRST_DB_SCHEMAS','PGRST_DB_EXTRA_SEARCH_PATH','PGRST_DB_ANON_ROLE','GOTRUE_DISABLE_SIGNUP','GOTRUE_EXTERNAL_EMAIL_ENABLED','GOTRUE_EXTERNAL_PHONE_ENABLED','GOTRUE_SITE_URL','GOTRUE_URI_ALLOW_LIST','GOTRUE_JWT_EXP','GOTRUE_MFA_TOTP_ENROLL_ENABLED','GOTRUE_MFA_TOTP_VERIFY_ENABLED']:public_env[key]=value
 state.append({'name':name,'id':d['Id'],'image_id':d['Image'],'running':d['State']['Running'],'health':d['State'].get('Health',{}).get('Status'),'ports':ports,'networks':networks,'public_configuration':public_env})
(E/'running-containers.json').write_text(json.dumps(state,indent=2))
network=json.loads(run(['docker','network','inspect',project]).stdout)[0]
(E/'network-running.json').write_text(json.dumps({k:network[k] for k in ['Name','Id','Driver','Internal','Options','IPAM','Labels','Containers']},indent=2))
assert not bad,bad
assert network['Internal'] and network['Options']['com.docker.network.bridge.host_binding_ipv4']=='127.0.0.1'
checks=[]
def check(name,status,detail):checks.append({'check':name,'status':status,'detail':detail})
for row in state:
 if row['name'].startswith('supabase_rest_'):
  check(row['name']+' running','PASS' if row['running'] else 'FAIL',{'running':row['running'],'docker_health':'not defined by bundled PostgREST image; separate admin /ready probe follows'})
 else:check(row['name']+' health','PASS' if row['running'] and row['health']=='healthy' else 'FAIL',{'running':row['running'],'health':row['health']})
p=run(['docker','exec','supabase_kong_'+project,'wget','-q','-O','-','http://supabase_rest_'+project+':3001/ready'])
(E/'postgrest-admin-ready.txt').write_text(p.stdout+p.stderr)
check('postgrest-admin-ready','PASS' if p.returncode==0 else 'FAIL',{'exit_code':p.returncode,'output':p.stdout.strip()})
# Local-only read-only database facts; not original LMS SQL.
queries={
 'postgres-version':"select version();",
 'database-identity':"select current_database(), current_user;",
 'foundation-absent':"select count(*) from pg_tables where schemaname in ('identity','academic','content','delivery');",
 'auth-users-count':"select count(*) from auth.users;",
 'schema-owners':"select nspname,pg_get_userbyid(nspowner) from pg_namespace where nspname in ('auth','storage','public','api','identity','academic','content','delivery') order by nspname;",
 'migration-history':"select to_regclass('supabase_migrations.schema_migrations');",
 'provider-auth-uid':"select pg_get_functiondef('auth.uid()'::regprocedure);"
}
for name,sql in queries.items():
 p=run(['docker','exec','supabase_db_'+project,'psql','-U','postgres','-d','postgres','-X','-A','-t','-v','ON_ERROR_STOP=1','-c',sql])
 (E/(name+'.txt')).write_text(p.stdout+p.stderr)
 passed=p.returncode==0
 if name in ['foundation-absent','auth-users-count']:passed=passed and p.stdout.strip()=='0'
 check(name,'PASS' if passed else 'FAIL',{'exit_code':p.returncode,'output':p.stdout.strip()})
# HTTP through the real loopback gateway. Health endpoints never create identities.
for name,path in [('auth-health','/auth/v1/health'),('auth-settings','/auth/v1/settings'),('postgrest-openapi','/rest/v1/'),('gateway-root','/')]:
 api_key=next(line.split('=',1)[1] for line in (b.parent/'ready-v1.0/lms-codex-handoff-v1.0/supabase/.env').read_text().splitlines() if line.startswith('R02A_PUBLISHABLE_KEY='))
 req=urllib.request.Request('http://127.0.0.1:55421'+path,headers={'apikey':api_key})
 try:
  with urllib.request.urlopen(req,timeout=15) as resp:code=resp.status;raw=resp.read(200000).decode();headers={k:v for k,v in resp.headers.items() if k.lower() in ['server','via','content-type','x-kong-proxy-latency','x-kong-upstream-latency']}
 except urllib.error.HTTPError as ex:code=ex.code;raw=ex.read(200000).decode();headers={k:v for k,v in ex.headers.items() if k.lower() in ['server','via','content-type']}
 except Exception as ex:check(name,'FAIL',str(ex));continue
 try:body=json.loads(raw)
 except ValueError:body=raw[:1000]
 result={'http_status':code,'headers':headers,'body':body}
 (E/(name+'.json')).write_text(json.dumps(result,indent=2))
 expected=(200 if name!='gateway-root' else 404)
 # If no app api schema exists, PostgREST errors are an explicit expected exposure blocker, not service health PASS.
 status='PASS' if code==expected else ('BLOCKED' if name=='postgrest-openapi' and code in [404,406,503] else 'FAIL')
 check(name,status,{'http_status':code,'expected':expected})
for name,argv in [('postgrest-version',['docker','exec','supabase_rest_'+project,'postgrest','--version']),('kong-version',['docker','exec','supabase_kong_'+project,'kong','version'])]:
 p=run(argv);(E/(name+'.txt')).write_text(p.stdout+p.stderr);check(name,'PASS' if p.returncode==0 else 'FAIL',p.stdout.strip())
check('container-network-loopback','PASS',{'all_bindings_loopback':True,'internal_network':True,'foreign_network_members':False})
local_ports={}
for port in [55420,55421,55422,55423,55424]:
 with socket.socket() as sock:
  sock.settimeout(1);local_ports[str(port)]=sock.connect_ex(('127.0.0.1',port))==0
check('configured-local-endpoints','PASS' if local_ports=={'55420':False,'55421':True,'55422':True,'55423':False,'55424':False} else 'FAIL',local_ports)
# Test own Mac's LAN addresses only, no remote DB/server requests.
lan=[]
for iface in ['en0','en1']:
 p=run(['ipconfig','getifaddr',iface]);ip=p.stdout.strip()
 if ip and not ip.startswith('127.'):
  for port in [55421,55422]:
   with socket.socket() as sock:
    sock.settimeout(1);lan.append({'interface':iface,'port':port,'reachable':sock.connect_ex((ip,port))==0})
check('own-host-lan-access','PASS' if lan and all(not x['reachable'] for x in lan) else ('NOT_RUN' if not lan else 'FAIL'),lan)
(E/'health-summary.json').write_text(json.dumps(checks,indent=2))
print(json.dumps([{'check':x['check'],'status':x['status'],'detail':x['detail'] if x['check'] in ['postgres-version','postgrest-version','kong-version','auth-health','postgrest-openapi'] else 'recorded'} for x in checks],indent=2))
