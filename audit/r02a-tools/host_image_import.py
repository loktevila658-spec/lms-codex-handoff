import urllib.request,json,pathlib,hashlib,concurrent.futures,shutil,os,sys,tarfile,io,gzip,struct,subprocess,datetime
b=pathlib.Path(__file__).resolve().parent;E=b/'evidence';cache=b/'image-blobs';cache.mkdir(exist_ok=True)
rows=json.loads((E/'image-registry-lock.json').read_text());services=sys.argv[1:] or ['postgrest','auth','gateway','postgres']
for service in services:
 row=next(x for x in rows if x['service']==service);repo=row['image'].split(':')[0]
 existing=subprocess.run(['docker','image','inspect',repo+'@'+row['index_digest']],capture_output=True,text=True)
 if existing.returncode==0:
  local=json.loads(existing.stdout)[0];assert row['index_digest'] in str(local['RepoDigests']) and local['Architecture']=='arm64'
  print(service,'already present by official Docker pull; no redundant import',flush=True);continue
 token=json.load(urllib.request.urlopen('https://auth.docker.io/token?service=registry.docker.io&scope=repository:'+repo+':pull',timeout=30))['token']
 def request(digest,byte_range=None):
  headers={'Authorization':'Bearer '+token}
  if byte_range:headers['Range']='bytes='+str(byte_range[0])+'-'+str(byte_range[1])
  return urllib.request.urlopen(urllib.request.Request('https://registry-1.docker.io/v2/'+repo+'/blobs/'+digest,headers=headers),timeout=60)
 def blob(digest,size=None):
  p=cache/digest.replace(':','_')
  if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()==digest.split(':')[1]:return p
  with request(digest) as src,p.open('wb') as dst:shutil.copyfileobj(src,dst)
  assert hashlib.sha256(p.read_bytes()).hexdigest()==digest.split(':')[1],digest
  return p
 config_path=blob(row['config_digest']);config=json.loads(config_path.read_bytes());assert config['architecture']=='arm64';assert config['os']=='linux'
 # Download each original compressed layer concurrently. No Docker daemon/global config changes.
 with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:layers=list(ex.map(lambda layer:blob(layer['digest'],layer['size']),row['layers']))
 print(service,'all blobs verified',flush=True)
 proc=subprocess.Popen(['docker','load'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 manifest=[{'Config':row['config_digest'].split(':')[1]+'.json','RepoTags':[row['image']],'Layers':[x['digest'].split(':')[1]+'/layer.tar' for x in row['layers']]}]
 with tarfile.open(fileobj=proc.stdin,mode='w|') as tar:
  def add(name,data):
   t=tarfile.TarInfo(name);t.size=len(data);tar.addfile(t,io.BytesIO(data))
  add(manifest[0]['Config'],config_path.read_bytes());add('manifest.json',json.dumps(manifest).encode())
  for i,(layer,p) in enumerate(zip(row['layers'],layers)):
   if 'gzip' in layer['mediaType']:
    with p.open('rb') as f:f.seek(-4,2);size=struct.unpack('<I',f.read(4))[0]
    src=gzip.open(p,'rb')
   else:size=p.stat().st_size;src=p.open('rb')
   class HashReader:
    def __init__(self,f):self.f=f;self.h=hashlib.sha256()
    def read(self,n):
     data=self.f.read(n);self.h.update(data);return data
   reader=HashReader(src);t=tarfile.TarInfo(manifest[0]['Layers'][i]);t.size=size;tar.addfile(t,reader);src.close()
   assert 'sha256:'+reader.h.hexdigest()==config['rootfs']['diff_ids'][i],('diff_id mismatch',service,i)
 proc.stdin.close();proc.stdin=None;stdout,stderr=proc.communicate(timeout=180)
 (E/('host-import-'+service+'.log')).write_bytes(stdout+stderr);assert proc.returncode==0,(service,stderr[-1000:])
 ins=json.loads(subprocess.run(['docker','image','inspect',row['image']],capture_output=True,text=True,check=True).stdout)[0]
 assert ins['Id'] in [row['config_digest'],row['index_digest'],row['arm64_manifest_digest']],(service,ins['Id'],row['config_digest'])
 assert ins['RootFS']['Layers']==config['rootfs']['diff_ids']
 result={'service':service,'image':row['image'],'official_index_digest':row['index_digest'],'official_arm64_manifest_digest':row['arm64_manifest_digest'],'local_image_id':ins['Id'],'architecture':ins['Architecture'],'size':ins['Size'],'diff_ids_verified':True,'compressed_blob_digests_verified':True,'method':'official registry blobs via host, Docker archive streamed to docker load; same exact image content'}
 (E/('host-import-'+service+'.json')).write_text(json.dumps(result,indent=2));print(json.dumps(result),flush=True)
 with (E/'commands.jsonl').open('a') as f:f.write(json.dumps({'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'argv':['docker','load'],'service':service,'exit_code':0,'input':'streamed official verified layers/config, no modified image content'})+'\n')
