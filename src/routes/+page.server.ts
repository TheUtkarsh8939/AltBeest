import {AUTH_TOKEN} from '$env/static/private';
export interface User {
  id: string;
  name: string | null;
  slackId: string;
}

export interface LatestSubmission {
  id: string;
  changeDescription: string | null;
  minHoursConfirmed: boolean;
  reviewerNote: string;
  status: 'approved' | 'changes_needed' | 'unreviewed' | 'fraud_pending'; // Adjust literal types based on system rules
  createdAt: string; // ISO Date String
}

export interface ProjectPayload {
  id: string;
  name: string;
  description: string;
  projectType: string; // Adjusted to common project types
  status: 'approved' | 'changes_needed' | 'unreviewed' | 'fraud_pending' | 'ban';
  codeUrl: string;
  demoUrl: string;
  readmeUrl: string;
  screenshot1Url: string;
  screenshot2Url: string;
  hackatimeProjectName: string[];
  isUpdate: boolean;
  otherHcProgram: string | null;
  aiUse: string | null;
  createdAt: string; // ISO Date String
  updatedAt: string; // ISO Date String
  user: User;
  latestSubmission: LatestSubmission;
}
interface StatusCount{
    unshipped: number;
    unreviewed: number;
    approved: number;
    changes_needed: number;
    fraud_pending: number;
}
interface APIResponse {
    projects: ProjectPayload[];
    statusCounts: StatusCount;
}
const API_URL = 'https://beest.hackclub.com/api/admin/projects';

export async function load() {
  try {
    const response = await fetch(API_URL, {
      headers: {
        'Cookie': `auth_token=${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    if (!response.ok) {
        throw new Error(`Failed to fetch projects: ${response.statusText}`);
    }
    const data: APIResponse = await response.json();
    return {
      projects: data.projects,
      statusCounts: data.statusCounts
    };
  }catch (error) {
    console.error('Error fetching projects:', error);
    return {
        projects: [],
        statusCounts: {
            unshipped: 0,
            unreviewed: 0,
            approved: 0,
            changes_needed: 0,
            fraud_pending: 0
        }
    };
  }
}
