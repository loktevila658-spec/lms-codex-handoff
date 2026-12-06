#!/usr/bin/env python3
"""Separate candidate-only regression run against fresh DB; no application."""
from pathlib import Path
import subprocess,json,time,sys,argparse
p=argparse.ArgumentParser();p.add_argument('--container',default='lms-handoff-audit-20261205');p.add_argument('--legacy',type=Path,default=Path('sources/legacy-foundation/original/lms-db-v2'));p.add_argument('--output',type=Path,default=Path('work/audit/evidence-candidates'));a=p.parse_args();H=Path(__file__).parent;O=a.output;O.mkdir(parents=True,exist_ok=True)
i=json.loads(subprocess.check_output(['docker','inspect',a.container],text=True))[0];assert i['Name'].startswith('/lms-handoff-audit-') and i['HostConfig']['NetworkMode']=='none' and not i['HostConfig']['PortBindings']
DB='lms_candidates_'+str(int(time.time()));out=[]
def sql(s,db=DB):return subprocess.run(['docker','exec','-i',a.container,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose','-U','postgres','-d',db],input=s,text=True,capture_output=True,timeout=25)
def test(name,s,err=None,expect=None):
 r=sql(s);ok=r.returncode==0 and (expect is None or r.stdout.strip()==expect) if err is None else r.returncode!=0 and err in r.stderr
 out.append({'id':name,'status':'PASS' if ok else 'FAIL','exit_code':r.returncode,'stdout':r.stdout.strip(),'stderr':r.stderr.strip(),'sql':s});print(name,out[-1]['status'],flush=True)
assert sql('create database '+DB+';',db='postgres').returncode==0
test('AUTH-SHIM',(H/'auth-shim.sql').read_text())
test('OWNER',"do $$begin if not exists(select 1 from pg_roles where rolname='lms_audit_owner') then create role lms_audit_owner nologin nosuperuser nobypassrls;end if;end$$;grant create on database "+DB+" to lms_audit_owner;grant usage on schema auth to lms_audit_owner;grant references on auth.users to lms_audit_owner;grant anon,authenticated to lms_audit_owner with inherit false;")
for m in sorted((a.legacy/'supabase/migrations').glob('*.sql')):test(m.name,'set role lms_audit_owner;'+m.read_text())
test('FIXTURES',(H/'fixtures.sql').read_text())
for patch in sorted((H.parent/'patches/candidates').glob('*.sql')):test(patch.name,'set role lms_audit_owner;'+patch.read_text())
admin="set role authenticated;set request.jwt.claims='{\"sub\":\"00000000-0000-4000-8000-000000000001\",\"aal\":\"aal2\"}';"
test('EMPTY-MODULE-DENIED',admin+"select api.publish_course('60000000-0000-4000-8000-000000000003');",err='P0001')
test('CREATE-EMPTY-LESSON',"insert into content.lesson_versions(id,lesson_id,version_number,title,created_by) values('81000000-0000-4000-8000-000000000002','80000000-0000-4000-8000-000000000001',2,'Empty synthetic','00000000-0000-4000-8000-000000000001');")
test('EMPTY-LESSON-DENIED',"update content.lesson_versions set status='published',published_at=now(),published_by='00000000-0000-4000-8000-000000000001' where id='81000000-0000-4000-8000-000000000002';",err='P0001')
test('ADD-VALID-LESSON-BLOCK',"insert into content.lesson_blocks(lesson_version_id,block_type,content,position) values('81000000-0000-4000-8000-000000000002','rich_text','{\"schemaVersion\":1,\"text\":\"Synthetic\"}',0);")
test('VALID-LESSON-PUBLISH',"update content.lesson_versions set status='published',published_at=now(),published_by='00000000-0000-4000-8000-000000000001' where id='81000000-0000-4000-8000-000000000002';")
test('SHARED-OWNER-REFUSED',(H.parent/'patches/candidates/20261205000700_future_function_privileges.sql').read_text(),err='P0001')
test('ADD-VALID-PLACEMENT',"insert into content.module_lessons(module_id,course_version_id,lesson_version_id,position) values('70000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000003','81000000-0000-4000-8000-000000000001',0);")
test('VALID-COURSE-PUBLISH',admin+"select api.publish_course('60000000-0000-4000-8000-000000000003');")
test('PUBLISHED-STILL-IMMUTABLE',"delete from content.module_lessons where course_version_id='60000000-0000-4000-8000-000000000003';",err='P0001')
test('NEW-API-FUNCTION-DENIED',"set role lms_audit_owner;begin;create function api.synthetic_future_function() returns text language sql as $$select 'synthetic'::text$$;select has_function_privilege('authenticated','api.synthetic_future_function()','EXECUTE');rollback;",expect='f')
test('NEW-PRIVATE-FUNCTION-DENIED',"set role lms_audit_owner;begin;create function private.synthetic_future_function() returns text language sql as $$select 'synthetic'::text$$;select has_function_privilege('authenticated','private.synthetic_future_function()','EXECUTE');rollback;",expect='f')
test('EXISTING-API-GRANT-PRESERVED',"select has_function_privilege('authenticated','api.my_profile()','EXECUTE');",expect='t')
test('AUTH-PRIVATE-GUARD-DENIED',"select has_function_privilege('authenticated','private.guard_version()','EXECUTE');",expect='f')
test('ORIGINAL-STRUCTURE-TEST','set role lms_audit_owner;'+(a.legacy/'supabase/tests/structure.sql').read_text())
(O/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));summary={'database':DB,'environment':'PostgreSQL 17.12 + test-only auth shim; same image as baseline','results_count':len(out),'pass':sum(x['status']=='PASS' for x in out),'fail':sum(x['status']=='FAIL' for x in out),'patches_promoted':False,'baseline_findings_resolved_in_originals':False};(O/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print(json.dumps(summary,indent=2));sys.exit(1 if summary['fail'] else 0)
