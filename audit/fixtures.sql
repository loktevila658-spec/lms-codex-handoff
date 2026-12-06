-- Completely synthetic fixtures, no provider accounts or email delivery.
insert into auth.users select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid from generate_series(1,8) i;
insert into identity.profiles(id,first_name,last_name,status) select id,'Synthetic','User-'||right(id::text,2),'active' from auth.users;
insert into identity.global_roles(user_id,role_code) values('00000000-0000-4000-8000-000000000001','super_admin');
insert into academic.organizations(id,name) values('10000000-0000-4000-8000-000000000001','Synthetic Center');
insert into academic.programs(id,code,title,status) values('20000000-0000-4000-8000-000000000001','P1','Synthetic Program','active');
insert into academic.groups(id,program_id,code,name,start_date,status,learning_mode,capacity)
select ('30000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'20000000-0000-4000-8000-000000000001','G'||i,'Synthetic Group '||i,current_date,'active','blended',case when i=3 then 1 else 20 end from generate_series(1,4) i;
insert into academic.students(id,profile_id,student_number,first_name,last_name)
select ('40000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('00000000-0000-4000-8000-'||lpad((i+1)::text,12,'0'))::uuid,'S'||i,'Synthetic','Student-'||i from generate_series(1,5) i;
insert into identity.group_roles(user_id,role_code,group_id) values('00000000-0000-4000-8000-000000000007','teacher','30000000-0000-4000-8000-000000000001');
insert into content.courses(id,code,title,created_by) select ('50000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'C'||i,'Synthetic Course '||i,'00000000-0000-4000-8000-000000000001' from generate_series(1,3) i;
insert into academic.program_courses(program_id,course_id,position) select '20000000-0000-4000-8000-000000000001',id,row_number() over(order by id)::int from content.courses;
insert into content.course_versions(id,course_id,version_number,title,created_by) select ('60000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('50000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,1,'Synthetic Version '||i,'00000000-0000-4000-8000-000000000001' from generate_series(1,3) i;
insert into content.modules(id,course_version_id,title,position) select ('70000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('60000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'Synthetic Module '||i,0 from generate_series(1,3) i;
insert into content.lessons(id,code,title,created_by) values('80000000-0000-4000-8000-000000000001','L1','Synthetic Lesson','00000000-0000-4000-8000-000000000001');
insert into content.lesson_versions(id,lesson_id,version_number,title,created_by) values('81000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000001',1,'Synthetic Lesson v1','00000000-0000-4000-8000-000000000001');
insert into content.lesson_blocks(id,lesson_version_id,block_type,content,position) values('82000000-0000-4000-8000-000000000001','81000000-0000-4000-8000-000000000001','rich_text','{"schemaVersion":1,"text":"Synthetic"}',0);
update content.lesson_versions set status='published',published_at=now(),published_by='00000000-0000-4000-8000-000000000001' where id='81000000-0000-4000-8000-000000000001';
insert into content.module_lessons(id,module_id,course_version_id,lesson_version_id,position) select ('83000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('70000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('60000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'81000000-0000-4000-8000-000000000001',0 from generate_series(1,2) i;
update content.course_versions set status='published',published_at=now(),published_by='00000000-0000-4000-8000-000000000001' where id in('60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000002');
insert into delivery.course_runs(id,group_id,course_version_id,title,position,status) select ('90000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('30000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('60000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'Synthetic Run '||i,0,'active' from generate_series(1,2) i;
insert into academic.enrollments(id,student_id,group_id,status,enrolled_by) select ('a0000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('40000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('30000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'active','00000000-0000-4000-8000-000000000001' from generate_series(1,2) i;
insert into delivery.enrollment_courses(id,enrollment_id,course_run_id,group_id,status) select ('b0000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('a0000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('90000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,('30000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'active' from generate_series(1,2) i;
insert into identity.course_roles(user_id,role_code,course_id) values('00000000-0000-4000-8000-000000000008','methodologist','50000000-0000-4000-8000-000000000003');
