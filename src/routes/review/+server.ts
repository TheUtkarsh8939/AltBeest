import { AUTH_TOKEN } from '$env/static/private';
export const POST = async ({ request }) => {
    const { projectId, status, userExternal, internalNote, justification, subtractHours } = await request.json();
    try {
        const res = await fetch(`https://beest.hackclub.com/api/admin/projects/${projectId}/review`, {
            method: 'POST',
            headers: {
                'Cookie': `auth_token=${AUTH_TOKEN}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status,
                userExternal,
                internalNote,
                justification,
                subtractHours
            })
        });
        const data = await res.json();
        return new Response(JSON.stringify(data), {
            headers: {
                'Content-Type': 'application/json'
            }
        });
    } catch (error) {
        console.error('Error reviewing project:', error);
        return new Response(JSON.stringify({ error: 'Failed to review project' }), {
            status: 500,
            headers: {
                'Content-Type': 'application/json'
            }
        });
    }
};