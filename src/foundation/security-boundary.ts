export type SecurityEvent = Readonly<{ action: 'security.access_denied'; outcome: 'deny'; surface: 'page' | 'api' }>;
/** Context MUST come from a server-side provider/DB verifier, never request JSON or decoded JWT. */
export type VerifiedContext = Readonly<{ allowed: boolean; id: string; aal: 'aal1' | 'aal2'; staff: boolean }>;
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
