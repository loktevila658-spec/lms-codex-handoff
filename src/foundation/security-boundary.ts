export type SecurityEvent = Readonly<{ action: 'security.access_denied'; outcome: 'deny'; surface: 'page' | 'api' }>;
/** Context MUST come from a server-side provider/DB verifier, never request JSON or decoded JWT. */
export type VerifiedContext = Readonly<{ allowed: boolean; id: string; aal: 'aal1' | 'aal2'; staff: boolean }>;
/** PostgREST verifies the bearer; security_context checks current DB status/session/AAL. */
export function createDatabaseVerifier(origin: string, appKey: string, request: typeof fetch = fetch) {
 const target=new URL(origin);
 if (target.origin!==origin || (target.protocol!=='https:' && !(target.protocol==='http:' && target.hostname==='127.0.0.1'))) throw Error('SECURITY_CONFIG');
 return async (token: string): Promise<VerifiedContext> => {
  try {
   const response=await request(origin+'/rest/v1/rpc/security_context',{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000),
    headers:{apikey:appKey,Authorization:`Bearer ${token}`,'Content-Type':'application/json','Content-Profile':'api'},body:'{}'});
   if (!response.ok || response.redirected) throw Error();
   // This fixed RPC returns fewer than 256 bytes. Bound the reader before JSON parsing.
   if (!response.body) throw Error();
   const reader=response.body.getReader(); let text=''; const decoder=new TextDecoder('utf-8',{fatal:true});let length=0;
   try { for (;;) { const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>4096)throw Error();text+=decoder.decode(value,{stream:true}); } text+=decoder.decode(); }
   catch { await reader.cancel().catch(()=>{});throw Error(); } finally {reader.releaseLock();}
   const data:unknown=JSON.parse(text);
   if (!data || typeof data!=='object' || !('allowed' in data) || data.allowed!==true) throw Error();
   const value=data as Record<string,unknown>;
   if(typeof value.id!=='string' || !/^[0-9a-f-]{36}$/i.test(value.id) || typeof value.staff!=='boolean' || (value.aal!=='aal1' && value.aal!=='aal2'))throw Error();
   return {allowed:true,id:value.id,staff:value.staff,aal:value.aal};
  } catch {throw Error('SECURITY_UNAVAILABLE_OR_DENIED');}
 };
}
export function protectSurface(deps: {
 verify: (token: string) => Promise<VerifiedContext>;
 audit: (event: SecurityEvent) => Promise<void>;
}) {
 return async (request: Request, surface: 'page' | 'api', render: (context: VerifiedContext) => Promise<Response>): Promise<Response> => {
  const headers = { 'Cache-Control': 'private, no-store', 'Vary': 'Authorization, Cookie', 'X-Content-Type-Options': 'nosniff' };
  const deny = async (status: number) => {
   await deps.audit({ action: 'security.access_denied', outcome: 'deny', surface });
   return new Response(null, { status, headers });
  };
  try {
   const authorization = request.headers.get('authorization');
   if (!authorization || !/^Bearer [A-Za-z0-9._-]+$/.test(authorization)) return await deny(401);
   const context = await deps.verify(authorization.slice(7));
   if (!context.allowed || !context.id || (context.aal !== 'aal1' && context.aal !== 'aal2') || typeof context.staff !== 'boolean' || (context.staff && context.aal !== 'aal2')) return await deny(403);
   const response = await render(context);
   for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
   return response;
  } catch { return new Response(null, { status: 503, headers }); }
 };
}
