import { createMfaClient } from '../../src/foundation/mfa-client.ts';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomUUID, createHmac } from 'node:crypto';
import assert from 'node:assert/strict';
if (process.env.GITHUB_ACTIONS !== 'true') throw Error('CI_ONLY');
const config = JSON.parse(readFileSync(process.env.SECURITY_CI_STATUS, 'utf8'));
const origin = config.API_URL;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const sql = text => execFileSync('docker', ['exec', '-i', process.env.SECURITY_CI_CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const cases = [];
function pass(id) { cases.push(id); console.log(JSON.stringify({ id, outcome: 'PASS' })); }
async function call(path, token, body, schema) {
 const response = await fetch(origin + path, { method: body === undefined ? 'GET' : 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
  headers: { apikey: config.ANON_KEY, Authorization: `Bearer ${token}`, ...(schema ? { 'Content-Profile': schema, 'Accept-Profile': schema } : {}), 'Content-Type': 'application/json' }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
 const raw = await response.text(); let data; try { data = JSON.parse(raw); } catch { data = null; }
 return { status: response.status, data };
}
const rpc = (name, token, args = {}) => call('/rest/v1/rpc/' + name, token, args, 'api');
function totp(secret) {
 const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
 for (const c of secret.toUpperCase().replace(/=+$/, '')) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
 const key = Buffer.from(bits.match(/.{8}/g).map(b => parseInt(b, 2)));
 const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
 const mac = createHmac('sha1', key).update(counter).digest(); const offset = mac.at(-1) & 15;
 return ((mac.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6, '0');
}
let phase = 'CREATE_SYNTHETIC_USERS';
try {
 const users = [];
 for (let i = 0; i < 2; i++) {
  const email = `security-${i}@tests.invalid`, password = randomUUID() + 'aA1!';
  const created = await call('/auth/v1/admin/users', config.SERVICE_ROLE_KEY, { email, password, email_confirm: true });
  assert.equal(created.status, 200); const id = created.data.id; assert.match(id, /^[0-9a-f-]{36}$/);
  sql(`insert into identity.profiles(id,first_name,last_name,status) values('${id}','Synthetic','Test','active');`);
  const login = await call('/auth/v1/token?grant_type=password', config.ANON_KEY, { email, password }); assert.equal(login.status, 200);
  users.push({ id, token: login.data.access_token });
 }
 const [a,b] = users;
 phase='UNPROFILED_PROVIDER_USER';
 const pendingPassword=randomUUID()+'aA1!';
 assert.equal((await call('/auth/v1/admin/users',config.SERVICE_ROLE_KEY,{email:'pending@tests.invalid',password:pendingPassword,email_confirm:true})).status,200);
 const pendingLogin=await call('/auth/v1/token?grant_type=password',config.ANON_KEY,{email:'pending@tests.invalid',password:pendingPassword});
 assert.equal(pendingLogin.status,200);
 const pendingContext=await rpc('security_context',pendingLogin.data.access_token);
 assert.equal(pendingContext.status,200);assert.equal(pendingContext.data.allowed,false);pass(phase);
 phase = 'STUDENT_CONTEXT'; assert.equal((await rpc('security_context', a.token)).data.allowed, true); pass(phase);
 phase = 'MFA_ENROLL';
 const mfa = createMfaClient(origin, config.ANON_KEY);
 const factor = {data: await mfa.enroll(a.token)};
 phase = 'MFA_CHALLENGE';
 const challenge = {data: await mfa.challenge(a.token, factor.data.id)};
 phase = 'MFA_VERIFY';
 const verified = {data: await mfa.verify(a.token, factor.data.id, challenge.data.id, totp(factor.data.totp.secret))};
 const strong = verified.data.access_token; pass(phase);
 const program=randomUUID(), own=randomUUID(), foreign=randomUUID(), sa=randomUUID(), sb=randomUUID();
 const course=randomUUID(), otherCourse=randomUUID(), version=randomUUID(), otherVersion=randomUUID();
 sql(`insert into academic.programs(id,code,title) values('${program}','ci','Synthetic');
 insert into academic.groups(id,program_id,code,name,start_date,status,learning_mode) values
 ('${own}','${program}','ci-own','Synthetic',current_date,'active','online'),('${foreign}','${program}','ci-other','Synthetic',current_date,'active','online');
 insert into academic.students(id,profile_id,student_number,first_name,last_name) values ('${sa}','${a.id}','a','Synthetic','A'),('${sb}','${b.id}','b','Synthetic','B');
 insert into academic.enrollments(student_id,group_id,status,enrolled_by) values ('${sa}','${own}','active','${a.id}'),('${sb}','${own}','active','${a.id}'),('${sb}','${foreign}','active','${a.id}');
 insert into content.courses(id,code,title,created_by) values ('${course}','ci-own','Synthetic','${a.id}'),('${otherCourse}','ci-other','Synthetic','${a.id}');
 insert into content.course_versions(id,course_id,version_number,title,created_by) values ('${version}','${course}',1,'Synthetic','${a.id}'),('${otherVersion}','${otherCourse}',1,'Synthetic','${a.id}');
 insert into content.modules(course_version_id,title,position) values ('${version}','Synthetic',0),('${otherVersion}','Synthetic',0);`);
 phase='STUDENT_OWN_FOREIGN';
 assert.equal((await rpc('list_enrollments',a.token,{p_group:own})).data.length,1);
 assert.equal((await rpc('list_enrollments',a.token,{p_group:foreign})).data.length,0); pass(phase);
 phase='TEACHER_SCOPES';
 sql(`insert into identity.group_roles(user_id,role_code,group_id) values('${a.id}','teacher','${own}');`);
 assert.equal((await rpc('security_context',a.token)).data.allowed,false);
 assert.equal((await rpc('list_enrollments',strong,{p_group:own})).data.length,2);
 assert.equal((await rpc('list_enrollments',strong,{p_group:foreign})).data.length,0);
 sql(`update identity.group_roles set expires_at=now()-interval '1 hour' where user_id='${a.id}';`);
 assert.equal((await rpc('list_enrollments',strong,{p_group:own})).data.length,1);
 sql(`delete from identity.group_roles where user_id='${a.id}';`); pass(phase);
 phase='METHODOLOGIST_SCOPES';
 sql(`insert into identity.course_roles(user_id,role_code,course_id) values('${a.id}','methodologist','${course}');`);
 assert.equal((await rpc('security_context',a.token)).data.allowed,false);
 assert.equal((await rpc('publish_course',strong,{p_version:otherVersion})).status,403);
 assert.equal((await rpc('publish_course',strong,{p_version:version})).status,204);
 sql(`delete from identity.course_roles where user_id='${a.id}';`); pass(phase);
 phase = 'ROLES_AAL';
 for (const role of ['super_admin','admin','director']) {
  sql(`delete from identity.global_roles where user_id='${a.id}'; insert into identity.global_roles(user_id,role_code) values('${a.id}','${role}');`);
  assert.equal((await rpc('security_context', a.token)).data.allowed, false);
  assert.equal((await rpc('security_context', strong)).data.allowed, true);
 }
 pass(phase);
 phase = 'SESSION_TIME_BOUNDARIES';
 for (const [staff,absolute,idle] of [[true,'12 hours','30 minutes'],[false,'30 days','24 hours']]) {
  assert.equal(sql(`select private.session_time_allowed(now()-interval '${absolute}',now(),${staff},now());`),'f');
  assert.equal(sql(`select private.session_time_allowed(now()-interval '1 minute',now()-interval '${idle}',${staff},now());`),'f');
  assert.equal(sql(`select private.session_time_allowed(now()-interval '${absolute}'+interval '1 microsecond',now(),${staff},now());`),'t');
  assert.equal(sql(`select private.session_time_allowed(now()-interval '1 minute',now()-interval '${idle}'+interval '1 microsecond',${staff},now());`),'t');
 }
 pass(phase);
 phase = 'STAFF_IDLE_NO_REVIVAL';
 const sessionA = JSON.parse(Buffer.from(strong.split('.')[1],'base64url').toString()).session_id;
 sql(`update private.session_activity set last_seen_at=now()-interval '31 minutes' where session_id='${sessionA}';`);
 const denial = await Promise.all([rpc('security_context',strong),rpc('security_context',strong)]);
 assert.ok(denial.every(result=>result.data.allowed===false));
 assert.equal(sql(`select last_seen_at<now()-interval '30 minutes' from private.session_activity where session_id='${sessionA}';`),'t');
 // Fixture repair only, not an application endpoint. Restore so unrelated tests can run.
 sql(`update private.session_activity set last_seen_at=now() where session_id='${sessionA}';`); pass(phase);
 phase='LEARNER_IDLE_NO_REVIVAL';
 assert.equal((await rpc('security_context',b.token)).data.allowed,true);
 const sessionB=JSON.parse(Buffer.from(b.token.split('.')[1],'base64url').toString()).session_id;
 sql(`update private.session_activity set last_seen_at=now()-interval '25 hours' where session_id='${sessionB}';`);
 assert.equal((await rpc('security_context',b.token)).data.allowed,false);
 assert.equal(sql(`select last_seen_at<now()-interval '24 hours' from private.session_activity where session_id='${sessionB}';`),'t');
 sql(`update private.session_activity set last_seen_at=now() where session_id='${sessionB}';`); pass(phase);
 sql(`delete from identity.global_roles where user_id='${a.id}'; insert into identity.global_roles(user_id,role_code) values('${a.id}','super_admin');`);
 phase = 'SUSPENSION_OLD_TOKEN';
 assert.equal((await rpc('suspend_user', strong, { p_user: b.id })).status, 204);
 assert.equal((await rpc('security_context', b.token)).data.allowed, false); pass(phase);
 phase = 'REVOKE_OLD_TOKEN';
 const claims = JSON.parse(Buffer.from(strong.split('.')[1], 'base64url').toString()); // Test only: never used as identity verification.
 assert.equal((await rpc('revoke_session', strong, { p_session: claims.session_id })).status, 204);
 assert.equal((await rpc('security_context', strong)).data.allowed, false); pass(phase);
 phase = 'AUDIT_AND_CLOSED_TABLES';
 assert.ok(Number(sql("select count(*) from system.audit_logs where action='security.access_denied'")) > 0);
 assert.equal(sql("select count(*) from information_schema.role_table_grants where grantee in ('anon','authenticated') and table_schema in ('identity','academic','content','delivery','system','private')"), '0');
 pass(phase);
 console.log(JSON.stringify({ status: 'PASS', cases: cases.length }));
} catch (error) { const reason = /^MFA_[A-Z_0-9]+$/.test(error.message) ? error.message : 'ASSERTION_OR_PROVIDER_FAILURE'; console.log(JSON.stringify({ status: 'FAIL', phase, reason })); process.exitCode = 1; }
