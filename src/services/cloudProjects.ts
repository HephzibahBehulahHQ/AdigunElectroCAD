import type { ElectricalProject } from "../types/electrical";
import { encodeProject } from "../projects/projectSerialization";
import type { Json } from "./database.types";
import { runtimeConfig, supabaseClient } from "./supabase";

export interface CloudProject { id: string; document: ElectricalProject; updatedAt: string; }

const table = () => supabaseClient().schema(runtimeConfig().supabaseSchema);
const asJson = (project: ElectricalProject) => encodeProject(project) as unknown as Json;

export async function saveCloudProject(userId: string, project: ElectricalProject, cloudProjectId?: string, isCurrent:()=>boolean=()=>true,bearer?:string): Promise<CloudProject> {
  if(!isCurrent())throw Error("Account changed.");
  if(cloudProjectId){const query=table().from("projects").select("id, document").eq("id",cloudProjectId).eq("user_id",userId).maybeSingle();if(bearer)query.setHeader("Authorization","Bearer "+bearer);const existing=await query;if(!isCurrent())throw Error("Account changed.");if(existing.error)throw existing.error;if((existing.data?.document as unknown as ElectricalProject|undefined)?.id!==project.id)cloudProjectId=undefined;}
  if(!isCurrent())throw Error("Account changed.");
  const payload = { user_id: userId, name: project.name, description: project.description, document: asJson(project), revision: project.revision, updated_at: new Date().toISOString() };
  const request = cloudProjectId
    ? table().from("projects").update(payload).eq("id", cloudProjectId).eq("user_id",userId)
    : table().from("projects").insert(payload);
  if(bearer)request.setHeader("Authorization","Bearer "+bearer);
  const { data, error } = await request.select("id, document, updated_at").single();
  if(!isCurrent())throw Error("Account changed.");
  if (error) throw error;
  return { id: data.id, document: data.document as unknown as ElectricalProject, updatedAt: data.updated_at };
}

export async function loadLatestCloudProject(userId: string, isCurrent:()=>boolean=()=>true, bearer?:string): Promise<CloudProject | null> {
  if(!isCurrent())throw Error("Account changed.");
  const request = table().from("projects").select("id, document, updated_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if(bearer)request.setHeader("Authorization","Bearer "+bearer);
  const {data,error}=await request;
  if(!isCurrent())throw Error("Account changed.");
  if (error) throw error;
  return data ? { id: data.id, document: data.document as unknown as ElectricalProject, updatedAt: data.updated_at } : null;
}

export async function saveUserPreferences(userId: string, preference: { theme: string; locale: string; favorites: string[] }, isCurrent:()=>boolean=()=>true,bearer?:string) {
  if(!isCurrent())return;
  const request = table().from("user_preferences").upsert({ user_id: userId, theme: preference.theme, locale: preference.locale, favorites: preference.favorites as Json, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if(bearer)request.setHeader("Authorization","Bearer "+bearer);
  const {error}=await request;if(!isCurrent())return;
  if (error) throw error;
}
