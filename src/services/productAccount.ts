
import { supabaseClient } from "./supabase";

type AccountResult = { step: string; mode?: "sign-in" | "register" | "reset-password"; error?: string; remainingMs?: number; session?: {access_token: string; refresh_token: string} };

export async function accountRequest(body: object): Promise<AccountResult> {
  const response = await fetch("/api/account", {
    method: "POST", credentials: "same-origin", headers: {"Content-Type": "application/json"},
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
  });
  const result: AccountResult | null = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const messages: Record<string, string> = {
      "invalid-email-or-password": "Enter an email and a password of at least 12 characters.",
      "invalid-product-credentials": "That email and password did not match an ElectroCAD account.",
      "invalid-or-expired-email-code": "The code is incorrect or expired.",
      "email-code-request-required": "Request a fresh code in this tab.",
      "product-account-not-authorized": "Could not complete this request. If you already registered, sign in or reset your password.",
      "wait-and-retry": "Wait before requesting another code.",
    };
    throw new Error(messages[result?.error ?? ""] ?? "ElectroCAD account service is unavailable.");
  }
  return result;
}

// Keep accessToken in operation-local memory only; never put it in a native project or log.
export interface VerifiedSessionAuthority {userId:string;sessionEpoch:string;expiresAt:number;serverNow:number;observedAt:number;accessToken:string;}
export async function verifiedAccount():Promise<{user:import('@supabase/supabase-js').User;authority:VerifiedSessionAuthority}|null>{
 const client=supabaseClient();const cached=await client.auth.getSession(),token=cached.data.session?.access_token;
 if(cached.error||!token)return null;
 const identity=await client.auth.getUser(token);if(identity.error||!identity.data.user?.email_confirmed_at||identity.data.user.is_anonymous)return null;
 const observedAt=performance.now();
 const checked=await client.schema('public').rpc('adigunelectrocad_session_info').setHeader('Authorization','Bearer '+token);
 const info=checked.data as unknown as Partial<VerifiedSessionAuthority>|null;
 if(checked.error||!info||info.userId!==identity.data.user.id||typeof info.sessionEpoch!=='string'||!Number.isSafeInteger(info.expiresAt)||!Number.isSafeInteger(info.serverNow)||(info.expiresAt as number)<=(info.serverNow as number))return null;
 return{user:identity.data.user,authority:{userId:info.userId,sessionEpoch:info.sessionEpoch,expiresAt:info.expiresAt!,serverNow:info.serverNow!,observedAt,accessToken:token}};
}
export async function revokeCapturedSession(authority:VerifiedSessionAuthority){
 const result=await supabaseClient().schema('public').rpc('adigunelectrocad_revoke_product_session').setHeader('Authorization','Bearer '+authority.accessToken);
 if(result.error||typeof result.data!=='boolean')throw Error('Session revocation could not be confirmed.');return result.data;
}
