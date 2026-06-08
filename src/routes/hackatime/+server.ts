import { AUTH_TOKEN } from '$env/static/private';
import type { RequestHandler } from '@sveltejs/kit';
export interface HackatimeProject {
  name: string;
  hours: number;
  languages: string[];
  firstHeartbeat: number;
}

export interface DebugInfo {
  infoStatus: number;
  projectsStatus: number;
  totalProjectsReturned: number;
  linkedNames: string[];
  availableNames: string[];
}

export interface ProjectData {
  projectId: string;
  hackatimeProjects: HackatimeProject[];
  categories: any[]; // Replace 'any' with a specific type if categories contain data later (e.g., string[])
  totalHours: number;
  earliestHeartbeat: number;
  previousApprovedHours: number;
  previousInternalHours: number;
  trustLevel: string; // Could be a union type like 'blue' | 'green' | 'red' if you have a fixed set of levels
  linkedBanned: boolean;
  linkedEmail: string | null;
  linkedSlackUid: string;
  beestEmail: string | null;
  beestSlackId: string;
  emailMismatch: boolean;
  unifiedDuplicate: boolean;
  unifiedError: boolean;
  debug: DebugInfo;
}
export const POST: RequestHandler = async ({ request }) => {
    const { projectId } = await request.json();
    const res = await fetch(`https://beest.hackclub.com/api/admin/projects/${projectId}/hackatime`,{
        method: "GET",
        headers: {
            'Cookie': `auth_token=${AUTH_TOKEN}`,
            'Content-Type': 'application/json'
        }
    });
    const json = await res.json() as ProjectData;
    return new Response(JSON.stringify(json));
}