#!/usr/bin/env python3
"""Disposable PostgreSQL audit; auth.uid is a test shim, NOT Supabase Auth.
No external Python dependencies. Never accepts remote DB URLs.
"""
from pathlib import Path
import subprocess,json,time,concurrent.futures,hashlib,argparse,sys
p=argparse.ArgumentParser();p.add_argument('--container',default='lms-handoff-audit-20261205');p.add_argument('--legacy',type=Path,default=Path('sources/legacy-foundation/original/lms-db-v2'));p.add_argument('--migration-owner',choices=['postgres','lms_audit_owner'],default='postgres');p.add_argument('--output',type=Path,default=Path('work/audit/evidence'));a=p.parse_args()
C=a.container;OUT=a.output;OUT.mkdir(parents=True,exist_ok=True);HERE=Path(__file__).parent
info=json.loads(subprocess.check_output(['docker','inspect',C],text=True))[0]
assert info['Name'].startswith('/lms-handoff-audit-') and info['HostConfig']['NetworkMode']=='none' and not info['HostConfig']['PortBindings'], 'Requires isolated named disposable audit container without ports'
DB='lms_audit_'+str(int(time.time()));results=[]
def execsql(sql,db=DB):
 return subprocess.run(['docker','exec','-i',C,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose','-U','postgres','-d',db],input=sql,text=True,capture_output=True,timeout=25)
def run(label,sql,expect=None,err=None,gap=False):
 t=time.monotonic();r=execsql(sql)
 ok=(r.returncode==0 and (expect is None or r.stdout.strip()==expect)) if err is None else (r.returncode!=0 and err in r.stderr)
 state=('OBSERVED_GAP' if gap else 'PASS') if ok else 'UNEXPECTED_FAILURE'
 row={'id':label,'status':state,'exit_code':r.returncode,'seconds':round(time.monotonic()-t,3),'expected_sqlstate':err,'expected_stdout':expect,'stdout':r.stdout.strip(),'stderr':r.stderr.strip(),'sql':sql}
 results.append(row);print(label,state,flush=True)
 if not ok:print(r.stdout,r.stderr,flush=True)
 return r
r=execsql('create database '+DB+';',db='postgres');assert r.returncode==0,r.stderr
run('SETUP-AUTH-SHIM',(HERE/'auth-shim.sql').read_text())
if a.migration_owner!='postgres':
 run('SETUP-NONSUPER-OWNER',"do $$begin if not exists(select 1 from pg_roles where rolname='lms_audit_owner') then create role lms_audit_owner nologin nosuperuser nobypassrls;end if;end$$;grant create on database "+DB+" to lms_audit_owner;grant usage on schema auth to lms_audit_owner;grant references on auth.users to lms_audit_owner;grant anon,authenticated to lms_audit_owner with inherit false;")
owner_prefix='set role '+a.migration_owner+';'

for m in sorted((a.legacy/'supabase/migrations').glob('*.sql')):run('MIGRATION-'+m.name,owner_prefix+m.read_text())
run('LEGACY-STRUCTURE-TEST',owner_prefix+(a.legacy/'supabase/tests/structure.sql').read_text())
run('SEED',(a.legacy/'supabase/seed.sql').read_text())
# seed occupies no fixture IDs but program/organization singleton fixture must use own setup DB.
run('SEED-REPEAT',(a.legacy/'supabase/seed.sql').read_text())
run('REMOVE-SYNTHETIC-SEED','delete from academic.programs;delete from academic.organizations;')
run('FIXTURES',(HERE/'fixtures.sql').read_text())
def uid(i):return '00000000-0000-4000-8000-'+str(i).zfill(12)
def x(prefix,i):return prefix+'-0000-4000-8000-'+str(i).zfill(12)
def as_user(i,sql,claims=None):
 claim={'sub':uid(i),'role':'authenticated','aal':'aal2'};claim.update(claims or {})
 return "set role authenticated;set request.jwt.claims='"+json.dumps(claim)+"';"+sql
G=lambda i:x('30000000',i);S=lambda i:x('40000000',i);CV=lambda i:x('60000000',i);M=lambda i:x('70000000',i);E=lambda i:x('a0000000',i);EC=lambda i:x('b0000000',i);R=lambda i:x('90000000',i)
run('ACL-ANON-RPC','set role anon;select api.enroll_student(gen_random_uuid(),gen_random_uuid());',err='42501')
run('ACL-NO-CLAIMS','set role authenticated;select count(*) from api.my_profile();',expect='0')
run('ACL-DIRECT-INTERNAL',as_user(2,'select * from academic.students;'),err='42501')
run('RLS-DEFAULT-DENY','begin;grant usage on schema identity to authenticated;grant select on identity.profiles to authenticated;'+as_user(2,'select count(*) from identity.profiles;')+'rollback;',expect='0')
run('PROFILE-OWN',as_user(2,'select id from api.my_profile();'),expect=uid(2))
run('ENROLLMENTS-OWN',as_user(2,"select count(*) from api.list_enrollments('"+G(1)+"');"),expect='1')
run('ENROLLMENTS-FOREIGN',as_user(2,"select count(*) from api.list_enrollments('"+G(2)+"');"),expect='0')
run('TEACHER-OWN',as_user(7,"select count(*) from api.list_enrollments('"+G(1)+"');"),expect='1')
run('TEACHER-FOREIGN',as_user(7,"select count(*) from api.list_enrollments('"+G(2)+"');"),expect='0')
run('ROLE-EXPIRE',"update identity.group_roles set expires_at=now()-interval '1 second';")
run('TEACHER-EXPIRED',as_user(7,"select count(*) from api.list_enrollments('"+G(1)+"');"),expect='0')
run('ROLE-RESTORE','update identity.group_roles set expires_at=null;')
run('METHOD-FOREIGN',as_user(8,"select api.publish_course('"+CV(1)+"');"),err='42501')
run('LESSON-RUN-OWN',as_user(2,'select count(*) from api.my_course_runs();'),expect='1')
run('SUSPEND',"update identity.profiles set status='suspended' where id='"+uid(2)+"';")
run('SUSPENDED-OLD-CLAIM',as_user(2,'select count(*) from api.my_course_runs();'),expect='0')
run('SUSPENDED-HISTORY',"select count(*) from academic.enrollments where student_id='"+S(1)+"';",expect='1')
run('UNSUSPEND',"update identity.profiles set status='active' where id='"+uid(2)+"';")
run('EXPIRED-ACCESS',"update delivery.enrollment_courses set access_until=now() where id='"+EC(1)+"';")
run('EXPIRED-ACCESS-DENIED',as_user(2,'select count(*) from api.my_course_runs();'),expect='0')
run('ACCESS-RESTORE',"update delivery.enrollment_courses set access_until=null where id='"+EC(1)+"';")
run('CROSS-GROUP-FK',"insert into delivery.enrollment_courses(enrollment_id,course_run_id,group_id) values('"+E(1)+"','"+R(2)+"','"+G(1)+"');",err='23503')
run('CROSS-VERSION-FK',"insert into delivery.run_modules(course_run_id,course_version_id,module_id) values('"+R(1)+"','"+CV(1)+"','"+M(2)+"');",err='23503')
run('UNPUBLISHED-RUN',"insert into delivery.course_runs(group_id,course_version_id,title,position) values('"+G(4)+"','"+CV(3)+"','Invalid',0);",err='P0001')
for name,sql in [
 ('PUBLISHED-PARENT-UPDATE',"update content.course_versions set title='Invalid' where id='"+CV(1)+"';"),
 ('PUBLISHED-MODULE-UPDATE',"update content.modules set title='Invalid' where id='"+M(1)+"';"),
 ('PUBLISHED-PLACEMENT-DELETE',"delete from content.module_lessons where id='"+x('83000000',1)+"';"),
 ('PUBLISHED-BLOCK-UPDATE',"update content.lesson_blocks set content='{}' where id='"+x('82000000',1)+"';"),
 ('PUBLISHED-BLOCK-DELETE',"delete from content.lesson_blocks where id='"+x('82000000',1)+"';"),
 ('PUBLISHED-CHILD-REPARENT',"update content.modules set course_version_id='"+CV(3)+"' where id='"+M(1)+"';")]:run(name,sql,err='P0001')
run('DIRECT-STUDENT-ENROLL',as_user(2,"select api.enroll_student('"+S(3)+"','"+G(4)+"');"),err='42501')
# Characterization tests: these successful operations violate proposed target requirements.
run('GAP-AAL1-PRIVILEGED-WRITE',as_user(1,"select api.enroll_student('"+S(3)+"','"+G(4)+"') is not null;",{'aal':'aal1'}),expect='t',gap=True)
run('GAP-NO-ENROLLMENT-COURSE-PROVISION',"select count(*) from delivery.enrollment_courses ec join academic.enrollments e on e.id=ec.enrollment_id where e.student_id='"+S(3)+"';",expect='0',gap=True)
run('GAP-NONIDEMPOTENT-ENROLL',as_user(1,"select api.enroll_student('"+S(3)+"','"+G(4)+"');"),err='23505',gap=True)
run('GAP-FUTURE-RUN-SET',"update delivery.course_runs set start_at=now()+interval '10 days',end_at=now()+interval '20 days' where id='"+R(1)+"';")
run('GAP-FUTURE-RUN-LISTED',as_user(2,'select count(*) from api.my_course_runs();'),expect='1',gap=True)
run('RESTORE-RUN-WINDOW',"update delivery.course_runs set start_at=null,end_at=null where id='"+R(1)+"';")
run('GAP-GROUP-ARCHIVE',"update academic.groups set status='archived' where id='"+G(1)+"';")
run('GAP-ARCHIVED-GROUP-LISTED',as_user(2,'select count(*) from api.my_course_runs();'),expect='1',gap=True)
run('RESTORE-GROUP',"update academic.groups set status='active' where id='"+G(1)+"';")
run('GAP-EMPTY-COURSE-PUBLISH',as_user(8,"select api.publish_course('"+CV(3)+"');"),expect='',gap=True)
run('GAP-EMPTY-LESSON-CREATE',"insert into content.lesson_versions(id,lesson_id,version_number,title,created_by) values('"+x('81000000',2)+"','"+x('80000000',1)+"',2,'Empty synthetic','"+uid(1)+"');")
run('GAP-EMPTY-LESSON-PUBLISH',"update content.lesson_versions set status='published',published_at=now(),published_by='"+uid(1)+"' where id='"+x('81000000',2)+"';",gap=True)
run('GAP-CURRICULUM-DRIFT',"delete from academic.program_courses where course_id='"+x('50000000',1)+"';")
run('GAP-EXISTING-RUN-UPDATE-BROKEN',"update delivery.course_runs set title='Unrelated title update' where id='"+R(1)+"';",err='P0001',gap=True)
run('RESTORE-CURRICULUM',"insert into academic.program_courses(program_id,course_id,position) values('20000000-0000-4000-8000-000000000001','"+x('50000000',1)+"',1);")
# DB transaction rollback on a failing cross-context child write.
run('TRANSACTION-FAILURE',"begin;insert into academic.enrollments(id,student_id,group_id,status,enrolled_by) values('"+E(99)+"','"+S(4)+"','"+G(4)+"','active','"+uid(1)+"');insert into delivery.enrollment_courses(enrollment_id,course_run_id,group_id) values('"+E(99)+"','"+R(2)+"','"+G(4)+"');commit;",err='23503')
run('TRANSACTION-ROLLED-BACK',"select count(*) from academic.enrollments where id='"+E(99)+"';",expect='0')
# Last-place race, separate connections; the successful transaction holds group lock for 1s.
def race(i):return execsql('begin;'+as_user(1,"select api.enroll_student('"+S(i)+"','"+G(3)+"');")+'select pg_sleep(1);commit;')
t=time.monotonic()
with concurrent.futures.ThreadPoolExecutor(2) as pool:rs=list(pool.map(race,[4,5]))
count=execsql("select count(*) from academic.enrollments where group_id='"+G(3)+"';")
ok=sum(r.returncode==0 for r in rs)==1 and sum('Group full' in r.stderr for r in rs)==1 and count.stdout.strip()=='1'
results.append({'id':'CONCURRENCY-LAST-PLACE','status':'PASS' if ok else 'UNEXPECTED_FAILURE','seconds':round(time.monotonic()-t,3),'connections':[{'exit_code':r.returncode,'stdout':r.stdout,'stderr':r.stderr} for r in rs],'count':count.stdout.strip()})
print('CONCURRENCY-LAST-PLACE',results[-1]['status'],flush=True)
# Publication/child edit race: child obtains parent lock; publish waits and freezes it afterwards.
run('RACE-CONTENT-SETUP',"insert into content.course_versions(id,course_id,version_number,title,created_by) values('"+CV(4)+"','"+x('50000000',2)+"',2,'Race version','"+uid(1)+"');insert into content.modules(id,course_version_id,title,position) values('"+M(4)+"','"+CV(4)+"','Before',0);insert into content.module_lessons(module_id,course_version_id,lesson_version_id,position) values('"+M(4)+"','"+CV(4)+"','"+x('81000000',1)+"',0);")
edit="begin;update content.modules set title='Committed edit' where id='"+M(4)+"';select pg_sleep(1);commit;"
with concurrent.futures.ThreadPoolExecutor(2) as pool:
 f=pool.submit(execsql,edit);time.sleep(.15);g=pool.submit(execsql,as_user(1,"select api.publish_course('"+CV(4)+"');")); r1,r2=f.result(),g.result()
row=execsql("select cv.status||':'||m.title from content.modules m join content.course_versions cv on cv.id=m.course_version_id where m.id='"+M(4)+"';")
results.append({'id':'CONCURRENCY-EDIT-PUBLISH','status':'PASS' if r1.returncode==r2.returncode==0 and row.stdout.strip()=='published:Committed edit' else 'UNEXPECTED_FAILURE','edit_exit':r1.returncode,'publish_exit':r2.returncode,'stdout':row.stdout.strip(),'stderr':r1.stderr+r2.stderr})
run('POST-RACE-EDIT-DENIED',"update content.modules set title='Late edit' where id='"+M(4)+"';",err='P0001')
# Test future-function default privilege leak inside rolled-back transaction.
run('GAP-FUTURE-DEFAULT-EXECUTE',owner_prefix+"begin;create function api.synthetic_future_function() returns text language sql as $$select 'synthetic'::text$$;select has_function_privilege('authenticated','api.synthetic_future_function()','EXECUTE');rollback;",expect='t',gap=True)
# Full exact catalog evidence.
queries={
 'tables':"select n.nspname as schema,c.relname as name,c.relrowsecurity,c.relforcerowsecurity,pg_get_userbyid(c.relowner) as owner from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('identity','academic','content','delivery') and c.relkind='r' order by 1,2",
 'columns':"select table_schema,table_name,column_name,ordinal_position,data_type,udt_name,is_nullable,column_default,is_generated,generation_expression from information_schema.columns where table_schema in ('identity','academic','content','delivery') order by table_schema,table_name,ordinal_position",
 'constraints':"select ns.nspname as schema,cl.relname as table_name,c.conname,c.contype,pg_get_constraintdef(c.oid) as definition from pg_constraint c join pg_class cl on cl.oid=c.conrelid join pg_namespace ns on ns.oid=cl.relnamespace where ns.nspname in ('identity','academic','content','delivery') order by 1,2,3",
 'indexes':"select schemaname,tablename,indexname,indexdef from pg_indexes where schemaname in ('identity','academic','content','delivery') order by 1,2,3",
 'triggers':"select ns.nspname as schema,cl.relname as table_name,t.tgname,pg_get_triggerdef(t.oid) as definition from pg_trigger t join pg_class cl on cl.oid=t.tgrelid join pg_namespace ns on ns.oid=cl.relnamespace where not t.tgisinternal and ns.nspname in ('identity','academic','content','delivery') order by 1,2,3",
 'functions':"select n.nspname as schema,p.proname,pg_get_function_identity_arguments(p.oid) as arguments,pg_get_function_result(p.oid) as result,p.prosecdef,pg_get_userbyid(p.proowner) as owner,p.proconfig,p.proacl,pg_get_functiondef(p.oid) as definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('private','api') order by 1,2",
 'policies':"select * from pg_policies where schemaname in ('identity','academic','content','delivery')",
 'role_permissions':"select * from identity.role_permissions order by role_code,permission_code",
 'roles':"select * from identity.roles order by code",
 'acl_roles':"select rolname,rolsuper,rolbypassrls,rolinherit from pg_roles where rolname in ('postgres','anon','authenticated','lms_audit_owner') order by rolname",
 'schemas':"select nspname,pg_get_userbyid(nspowner) as owner,nspacl from pg_namespace where nspname in ('identity','academic','content','delivery','private','api') order by nspname",
 'default_acl':"select defaclrole::regrole::text,defaclnamespace::regnamespace::text,defaclobjtype,defaclacl from pg_default_acl"
}
cat={}
for name,q in queries.items():
 r=execsql('select coalesce(jsonb_agg(q),\'[]\'::jsonb)::text from ('+q+') q;');assert r.returncode==0,r.stderr;cat[name]=json.loads(r.stdout)
(OUT/'catalog.json').write_text(json.dumps(cat,ensure_ascii=False,indent=2))
ver=execsql('select version();');img=json.loads(subprocess.check_output(['docker','image','inspect',info['Image']],text=True))[0]
summary={'database':DB,'migration_owner':a.migration_owner,'environment':'PostgreSQL container + auth.uid test shim; NOT full Supabase/PostgREST/Auth integration','postgres':ver.stdout.strip(),'image_id':info['Image'],'repo_digests':img.get('RepoDigests'),'network':'none','ports':{},'memory_limit':info['HostConfig']['Memory'],'source_migrations':{m.name:hashlib.sha256(m.read_bytes()).hexdigest() for m in sorted((a.legacy/'supabase/migrations').glob('*.sql'))},'results_count':len(results),'pass':sum(r['status']=='PASS' for r in results),'observed_gaps':sum(r['status']=='OBSERVED_GAP' for r in results),'unexpected_failures':sum(r['status']=='UNEXPECTED_FAILURE' for r in results)}
(OUT/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));(OUT/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print(json.dumps(summary,indent=2),flush=True)
# Retain database in disposable container for follow-up tests; stop/remove only this owned container after evidence capture.
sys.exit(1 if summary['unexpected_failures'] else 0)
