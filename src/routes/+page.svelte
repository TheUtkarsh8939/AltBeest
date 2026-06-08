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
    status: "approved" | "changes_needed" | "unreviewed" | "fraud_pending" | "ban"; // Adjust literal types based on system rules
    createdAt: string; // ISO Date String
  }

  interface ProjectPayload {
    id: string;
    name: string;
    description: string;
    projectType: string; // Adjusted to common project types
    status: "approved" | "changes_needed" | "unreviewed" | "fraud_pending" | "ban";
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
  import { maxDate } from "@internationalized/date";
  import Textarea from "$lib/components/ui/textarea/textarea.svelte";
  const { data } = $props();
  const projects = data.projects;
  const statusCounts = data.statusCounts;
  let userExternal = $state('');
  let internalNote = $state('');
  let justification = $state('');
  let subtractHours = $state(0);
  let rejectedJusti: any = $state('');
  let currentProject: ProjectPayload | null = $state(null);
  let currentHackatimeProjects: ProjectData | null = $state(null);
  const selectProject = async (project: ProjectPayload) => {
    currentProject = project;
    const [hackatime, aiSummary, commits] = await Promise.all([
      fetch(`/hackatime`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectId: project.id,
        }),
      }).then((res) => res.json()) as Promise<ProjectData>,
      fetch(`/genJust?description=${project.description}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      
      }).then((res) => res.json()) as Promise<{ justification: string }>,
      fetch("/commits?repo=" + encodeURIComponent(currentProject.codeUrl)).then(
        (res) => res.json(),
      ) as Promise<{ totalCommits: number }>,
    ]);
    console.log(hackatime);
    currentHackatimeProjects = hackatime;
    console.log(hackatime, aiSummary, commits);
    console.log(commits)
    rejectedJusti = buildJustification(hackatime, currentProject)
    justification = rejectedJusti + "\n" + buildMoreJustification(aiSummary.justification, commits.totalCommits, hackatime.totalHours)
  };
  function buildJustification(
    hackatimeData: ProjectData | null,
    currentProject: ProjectPayload | null,
  ) {
    if (!hackatimeData) return;
    const label = "Adjusted to";

    const proj = currentProject;
    const updateNote = proj?.isUpdate
      ? " (this is an update to an existing project)"
      : "";
    const htNames = (hackatimeData.hackatimeProjects ?? [])
      .map((p) => p.name)
      .join(", ");
    const htNamesNote = htNames ? `\nHackatime projects: ${htNames}` : "";
    const prevHours = hackatimeData.previousApprovedHours ?? 0;
    let adjustedHours = $derived(
      hackatimeData.totalHours - prevHours - subtractHours,
    );
    const deltaNote =
      prevHours > 0
        ? `\nPreviously approved: ${prevHours}h — this ship's delta: ${adjustedHours}h (project total after: ${Math.round((prevHours + adjustedHours) * 10) / 10}h)`
        : "";
    const next = `the user tracked ${hackatimeData.totalHours} hours on the project through hackatime (${label} to ${adjustedHours}h of new work)${updateNote}${htNamesNote}${deltaNote}\n`;
    return next;
  }
  function buildMoreJustification(
    summary: string,
    commit: number,
    totalTime: number,
  ) {
    let userMade = summary + "\n";
    let commitLine = `The repo has ${commit} commits and a ${Math.floor(commit / totalTime)}commits/hr rate\n`;
    let readmeLine = `The readme explains the project and justifies it well\n`;
    let signed = `Signed By Utkarsh Chandel`;
    return userMade + commitLine + readmeLine + signed;
  }
  	async function reviewProject(status: 'approved' | 'changes_needed' | 'ban') {
		if (!currentProject ) return;

		try {
			const res = await fetch(`/review`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					status,
          projectId: currentProject.id,
					feedback: userExternal.trim() || null,
					internalNote: internalNote.trim() || null,
					overrideJustification: status === 'changes_needed' ? rejectedJusti : justification,
					overrideHours: currentHackatimeProjects?.totalHours? currentHackatimeProjects?.totalHours - currentHackatimeProjects?.previousApprovedHours - subtractHours : 0,
					internalHours: currentHackatimeProjects?.totalHours? currentHackatimeProjects?.totalHours - currentHackatimeProjects?.previousApprovedHours - subtractHours : 0,
				}),
			});
			if (res.ok) {
				const proj = projects.find(p => p.id === currentProject?.id);
				if (proj) proj.status = status;
        alert('Review submitted successfully');
				
			}
		} finally {
			
		}
	}

</script>

<main class="dark min-h-[200vh] h-auto w-[calc(100vw)] bg-background overflow-x-hidden">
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
        <a href={currentProject?.demoUrl} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" class="ml-auto">Demo Link</Button>

        </a>
          <a href={currentProject?.codeUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" class="ml-auto">Code Link</Button>
          </a>
          <a href={currentProject?.readmeUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" class="ml-auto">Readme Link</Button>
          </a>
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
          src={currentProject?.screenshot1Url}
          alt=""
          class="screenshot w-60"
        />
      </div>
      <Badge variant="outline" class="text-lg p-3 mb-4 rounded-full"
        >Hackatime: {currentHackatimeProjects?.totalHours || 0}h</Badge
      >
      <div class="flex w-[100%]">
        <Field.Set class="w-[50%]">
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
              <Field.Label
                for="username w-full flex items-center justify-around"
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
              <Button class="" variant="outline" onclick={() => reviewProject('changes_needed')}>Reject</Button>
              <Button class="" variant="outline" onclick={() => reviewProject('approved')}>Approve</Button>
            </Field.Field>
          </Field.Group>
        </Field.Set>
        <Textarea bind:value={justification as string} class="h-70 mt-16 w-2/5 ml-10"/>
      </div>
    </main>
  </Sidebar.Provider>
</main>
