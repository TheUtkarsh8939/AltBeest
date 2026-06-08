

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, fetch }) => {
	const repoUrl = decodeURIComponent(url.searchParams.get('repo') || '');

	if (!repoUrl) {
		return json({ error: 'Missing repo parameter' }, { status: 400 });
	}

	const match = repoUrl.match(
		/github\.com\/([^/]+)\/([^/]+?)(?:\.git|\/)?$/
	);

	if (!match) {
		return json({ error: 'Invalid GitHub repo URL' }, { status: 400 });
	}

	const [, owner, repo] = match;

	const response = await fetch(
		`https://api.github.com/repos/${owner}/${repo}/commits?per_page=1`
	);

	if (!response.ok) {
		return json({ error: 'Failed to fetch commits' }, { status: response.status });
	}

	const link = response.headers.get('link');

	if (!link) {
		const commits = await response.json();
		return json({ totalCommits: commits.length });
	}

	const lastPageMatch = link.match(/page=(\d+)>; rel="last"/);

	if (!lastPageMatch) {
		return json({ totalCommits: 1 });
	}

	return json({
		totalCommits: Number(lastPageMatch[1])
	});
};