import json,urllib.request,hashlib,concurrent.futures,pathlib
base=pathlib.Path(__file__).resolve().parent
refs=[('postgres','supabase/postgres','17.12.0.006'),('auth','supabase/gotrue','v2.199.0'),('postgrest','postgrest/postgrest','v16.6'),('gateway','library/kong','2.8.1')]
def resolve(it):
 kind,repo,tag=it
 try:
  token=json.load(urllib.request.urlopen('https://auth.docker.io/token?service=registry.docker.io&scope=repository:'+repo+':pull',timeout=25))['token']
  def get(ref):
   req=urllib.request.Request('https://registry-1.docker.io/v2/'+repo+'/manifests/'+ref,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json'})
   with urllib.request.urlopen(req,timeout=30) as resp:
    b=resp.read();return json.loads(b),resp.headers.get('Docker-Content-Digest','sha256:'+hashlib.sha256(b).hexdigest())
  index,digest=get(tag)
  if 'manifests' in index:
   ms=[m for m in index['manifests'] if m.get('platform',{}).get('os')=='linux' and m.get('platform',{}).get('architecture')=='arm64'];assert len(ms)==1,(repo,ms)
   arm,ad=get(ms[0]['digest'])
  else:arm=index;ad=digest
  return {'service':kind,'image':repo+':'+tag,'index_digest':digest,'arm64_manifest_digest':ad,'compressed_bytes':sum(l['size'] for l in arm['layers']),'layers':arm['layers'],'config_digest':arm['config']['digest'],'source':'Docker Hub registry v2, anonymous pull token not saved'}
 except Exception as e:return {'service':kind,'image':repo+':'+tag,'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:results=list(ex.map(resolve,refs))
(base/'evidence/image-registry-lock.json').write_text(json.dumps(results,indent=2))
print(json.dumps([{k:v for k,v in x.items() if k!='layers'} for x in results],indent=2))
