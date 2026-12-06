import os,subprocess,pathlib,json,sys,datetime,re
b=pathlib.Path(__file__).resolve().parent
# Explicit allowed process env; no inherited Supabase tokens or app DB URLs.
env={k:v for k,v in os.environ.items() if k in ['PATH','HOME','TMPDIR','LANG','LC_ALL','TERM','SSL_CERT_FILE','SSL_CERT_DIR','DOCKER_HOST','DOCKER_CONTEXT','DOCKER_CONFIG']}
env.update({'SUPABASE_HOME':str(b/'state'),'DO_NOT_TRACK':'1','SUPABASE_TELEMETRY_DISABLED':'1','NO_COLOR':'1','SUPABASE_INTERNAL_IMAGE_REGISTRY':'docker.io'})
(b/'state').mkdir(exist_ok=True)
args=[str(b/'tools/supabase'),*sys.argv[1:]]
p=subprocess.run(args,cwd=b.parent/'ready-v1.0/lms-codex-handoff-v1.0',env=env,capture_output=True,text=True)
def redact(s):
 s=re.sub(r'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+','[REDACTED_JWT]',s)
 s=re.sub(r'sb_(?:secret|publishable)_[A-Za-z0-9_-]+','[REDACTED_API_KEY]',s)
 s=re.sub(r'(postgres(?:ql)?://[^: /]+:)[^@\s]+@',r'\1[REDACTED]@',s)
 for line in (b.parent/'ready-v1.0/lms-codex-handoff-v1.0/supabase/.env').read_text().splitlines():
  if '=' in line:s=s.replace(line.split('=',1)[1],'[REDACTED_LOCAL_SECRET]')
 return s
p.stdout=redact(p.stdout);p.stderr=redact(p.stderr)
name='cli-'+('-'.join(sys.argv[1:3]).replace('/','_').replace('-','_'))
(b/'evidence'/f'{name}.stdout.txt').write_text(p.stdout)
(b/'evidence'/f'{name}.stderr.txt').write_text(p.stderr)
with (b/'evidence/commands.jsonl').open('a') as f:f.write(json.dumps({'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'argv':args,'exit_code':p.returncode,'env_names':['SUPABASE_HOME','DO_NOT_TRACK','SUPABASE_TELEMETRY_DISABLED','NO_COLOR']})+'\n')
print('exit',p.returncode);print(p.stdout[:10000]);print(p.stderr[-2000:]);sys.exit(p.returncode)
