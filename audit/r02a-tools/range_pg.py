import urllib.request,json,pathlib,concurrent.futures,hashlib,shutil,time,threading,subprocess
b=pathlib.Path(__file__).resolve().parent;row=json.loads((b/'evidence/image-registry-lock.json').read_text())[0];cache=b/'image-blobs';parts=b/'pg-range-parts';parts.mkdir(exist_ok=True)
repo='supabase/postgres';lock=threading.Lock();token='';issued=0

def gettoken():
 global token,issued
 with lock:
  if time.monotonic()-issued>200 or not token:
   token=json.load(urllib.request.urlopen('https://auth.docker.io/token?service=registry.docker.io&scope=repository:'+repo+':pull',timeout=30))['token'];issued=time.monotonic()
  return token
jobs=[];chunk=4*1024*1024
for layer in row['layers']:
 dest=cache/layer['digest'].replace(':','_')
 if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest()==layer['digest'].split(':')[1]:continue
 for start in range(0,layer['size'],chunk):jobs.append((layer,start,min(start+chunk,layer['size'])-1))
def fetch(job):
 layer,start,end=job;p=parts/(layer['digest'].split(':')[1]+'_'+str(start))
 if p.exists() and p.stat().st_size==end-start+1:return p
 for attempt in range(3):
  try:
   req=urllib.request.Request('https://registry-1.docker.io/v2/'+repo+'/blobs/'+layer['digest'],headers={'Authorization':'Bearer '+gettoken(),'Range':f'bytes={start}-{end}'})
   with urllib.request.urlopen(req,timeout=60) as resp,p.open('wb') as dst:
    assert resp.status==206,(resp.status,resp.headers.get('Content-Range'))
    shutil.copyfileobj(resp,dst)
   assert p.stat().st_size==end-start+1
   return p
  except Exception:
   if attempt==2:raise
   time.sleep(1)
print('Official PG layer range chunks',len(jobs),'parallelism12',flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
 for i,_ in enumerate(ex.map(fetch,jobs),1):
  if i%20==0 or i==len(jobs):print('verified-length chunks',i,'/',len(jobs),flush=True)
for layer in row['layers']:
 dest=cache/layer['digest'].replace(':','_')
 if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest()==layer['digest'].split(':')[1]:continue
 with dest.open('wb') as dst:
  for start in range(0,layer['size'],chunk):
   p=parts/(layer['digest'].split(':')[1]+'_'+str(start))
   with p.open('rb') as src:shutil.copyfileobj(src,dst)
   p.unlink()
 assert hashlib.sha256(dest.read_bytes()).hexdigest()==layer['digest'].split(':')[1]
print('ALL official PG compressed layer SHA256 PASS',flush=True)
subprocess.run(['python3',str(b/'host_image_import.py'),'postgres'],check=True)
