import type { RequestHandler } from "@sveltejs/kit";
import { HCAI } from "$env/static/private";

export const GET: RequestHandler = async ({ url, params }) => {
    const description = params.description || url.searchParams.get("description") || "";

    try {
        const response = await fetch("https://ai.hackclub.com/proxy/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                // Hack Club's proxy maps this directly to the OpenRouter/OpenAI token
                "Authorization": `Bearer ${HCAI}`
            },
            body: JSON.stringify({
                model: "deepseek/deepseek-v4-flash", 
                messages: [
                    { 
                        role: "user", 
                        content: `Given is a project description. Convert it to a 1-2 line description in the format DO NOT USE PUNCTUATION "The User made a.... It does.....": ${description}.` 
                    }
                ],
                reasoning: {enabled: false},
                stream: false
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error("Proxy Error Response:", errorText);
            return new Response(JSON.stringify({ error: "Failed to fetch from AI proxy" }), { status: response.status });
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || "";

        return new Response(JSON.stringify({
            justification: content
        }), {
            headers: { 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error("Server Error:", error);
        return new Response(JSON.stringify({ error: "Internal Server Error" }), { status: 500 });
    }
};
