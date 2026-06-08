<script lang="ts">
  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
  import DotIcon from "@lucide/svelte/icons/dot";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import * as Field from "$lib/components/ui/field/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  interface User {
    id: string;
    name: string | null;
    slackId: string;
  }

  interface LatestSubmission {
    id: string;
    changeDescription: string | null;
    minHoursConfirmed: boolean;
    reviewerNote: string;
    status: "approved" | "changes_needed" | "unreviewed" | "fraud_pending"; // Adjust literal types based on system rules
    createdAt: string; // ISO Date String
  }

  interface ProjectPayload {
    id: string;
    name: string;
    description: string;
    projectType: string; // Adjusted to common project types
    status: "approved" | "changes_needed" | "unreviewed" | "fraud_pending";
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
  interface StatusCount {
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
   interface HackatimeProject {
    name: string;
    hours: number;
    languages: string[];
    firstHeartbeat: number;
  }

   interface DebugInfo {
    infoStatus: number;
    projectsStatus: number;
    totalProjectsReturned: number;
    linkedNames: string[];
    availableNames: string[];
  }

   interface ProjectData {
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
  import { Badge } from "$lib/components/ui/badge/index.js";
  const { data } = $props();
  const projects = data.projects;
  const statusCounts = data.statusCounts;
  let currentProject: ProjectPayload | null = $state(null);
  let currentHackatimeProjects: ProjectData | null = $state(null);
  const selectProject = async (project: ProjectPayload) => {
    currentProject = project;
    const [hackatime, aiSummary] = await Promise.all([
      fetch(`/hackatime`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          
        },
        body: JSON.stringify({
          projectId: project.id,
        }),
      }).then((res) =>
        res.json()

      ) as Promise<ProjectData>,
    fetch(`/genJust`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description: project.description,
        }),
      }).then((res) =>
        res.json()

      ) as Promise<{ justification: string }>,
    ]);
            console.log(hackatime)
    currentHackatimeProjects = hackatime;
  };
  	function buildJustification(adjustedHours: number, label: string, hackatimeData: ProjectData | null, currentProject: ProjectPayload | null) {
		if (!hackatimeData) return;
		

		const proj = currentProject;
		const updateNote = proj?.isUpdate ? ' (this is an update to an existing project)' : '';
		const htNames = (hackatimeData.hackatimeProjects ?? []).map(p => p.name).join(', ');
		const htNamesNote = htNames ? `\nHackatime projects: ${htNames}` : '';
		const prevHours = hackatimeData.previousApprovedHours ?? 0;
		
		const deltaNote = prevHours > 0 ? `\nPreviously approved: ${prevHours}h — this ship's delta: ${adjustedHours}h (project total after: ${Math.round((prevHours + adjustedHours) * 10) / 10}h)` : '';
		const next = `the user tracked ${hackatimeData.totalHours} hours on the project through hackatime (${label} to ${adjustedHours}h of new work)${updateNote}${htNamesNote}${deltaNote}\n`;
		return next;
	}
</script>

<main class="dark h-screen w-screen bg-background">
  <Sidebar.Provider>
    <Sidebar.Root>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.GroupLabel
            >Pending ({statusCounts.unreviewed})</Sidebar.GroupLabel
          >
          <Sidebar.GroupContent>
            <Sidebar.Menu>
              {#each projects as project (project.id)}
                {#if project.status === "unreviewed"}
                  <Sidebar.MenuItem>
                    <Sidebar.MenuButton onclick={() => selectProject(project)}>
                      <DotIcon />
                      <span>{project.name}</span>
                    </Sidebar.MenuButton>
                  </Sidebar.MenuItem>
                {/if}
              {/each}
            </Sidebar.Menu>
          </Sidebar.GroupContent>
        </Sidebar.Group>
      </Sidebar.Content>
    </Sidebar.Root>
    <main
      class="h-screen w-full p-4 dark bg-background text-foreground m-0 p-0"
    >
      <div class="flex w-full justify-between">
        <h1 class="text-2xl font-bold mb-4">
          {currentProject?.name}
          <ul class=" text-xs font-light text-muted-foreground flex gap-4">
            <li>Type:{currentProject?.projectType}</li>
            <li>Created At:{currentProject?.createdAt}</li>
            <li>Update:{currentProject?.otherHcProgram}</li>
          </ul>
        </h1>
        <div class="linkGroup">
          <Button variant="outline" class="ml-auto">Demo Link</Button>
          <Button variant="outline" class="ml-auto">Code Link</Button>
          <Button variant="outline" class="ml-auto">Readme Link</Button>
          <Button variant="outline" class="ml-auto">Introspect</Button>
        </div>
      </div>
      <div class="project-details justify-between flex w-full items-center">
        <div
          class="description font-sans text-sm text-muted-foreground flex w-1/2"
        >
          <div class="w-full">
            {currentProject?.description}
          </div>
        </div>
        <div
          class="other-info w-[calc(50%-250px)] text-sm text-muted-foreground font-sans"
        >
          <ul>
            <li>
              Hackatime Project: {currentProject?.hackatimeProjectName.join(
                ", ",
              )}
            </li>
            <li>AI Usage: {currentProject?.aiUse}</li>
            <li>
              Note To Reviewers: {currentProject?.latestSubmission.reviewerNote}
            </li>
          </ul>
        </div>
        <img
          src="https://picsum.photos/1600/900"
          alt=""
          class="screenshot w-60"
        />
      </div>
      <Badge variant="outline" class="text-lg p-3 mb-4 rounded-full"
        >Hackatime: {currentHackatimeProjects?.totalHours || 0}h</Badge
      >
      <Field.Set class="w-1/2">
        <Field.Legend>Review</Field.Legend>

        <Field.Group>
          <Field.Field>
            <Field.Label for="name">User External</Field.Label>
            <Input id="name" autocomplete="off" placeholder="Evil Rabbit" />
          </Field.Field>
          <Field.Field>
            <Field.Label for="username">Internal Note</Field.Label>
            <Input id="internal-note" autocomplete="off" />
          </Field.Field>
          <Field.Field>
            <Field.Label for="username w-full flex items-center justify-around"
              >Override Hours <Input
                id="override"
                placeholder="Override"
                type="number"
                class="w-20"
              /></Field.Label
            >
            <Input
              id="override"
              autocomplete="off"
              placeholder="Reason for Override"
            />
          </Field.Field>
          <Field.Field orientation="horizontal"></Field.Field>
          <Field.Field>
            <Field.Label for="comment">Justification</Field.Label>
            <div class="item flex">
              <Checkbox id="github" />
              <label for="github" class="ml-2 text-sm"
                >The project commits justify the hours</label
              >
            </div>
            <div class="item flex">
              <Checkbox id="github" />
              <label for="github" class="ml-2 text-sm"
                >The Readme provides comprehensive documentation.</label
              >
            </div>
            <div class="item flex">
              <Checkbox id="github" />
              <label for="github" class="ml-2 text-sm"
                >The project meets the guidelines.</label
              >
            </div>
          </Field.Field>
          <Field.Field>
            <Button class="" variant="outline">Reject</Button>
            <Button class="" variant="outline">Approve</Button>
          </Field.Field>
        </Field.Group>
      </Field.Set>
    </main>
  </Sidebar.Provider>
</main>
