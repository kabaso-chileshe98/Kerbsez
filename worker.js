export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/generate" && request.method === "POST") {
      try {
        const body = await request.json();
        const notes = (body.notes || "").slice(0, 6000);
        const topic = (body.topic || "").trim();
        const count = body.count || 5;
        const apiKey = env.GROQ_API_KEY;

        if (!apiKey) {
          return new Response(JSON.stringify({ error: "GROQ_API_KEY is missing in Cloudflare Variables and Secrets." }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          });
        }

        let sourceInstruction = "";
        if (notes && topic) {
          sourceInstruction = 'Create ' + count + ' self-contained multiple-choice study questions focusing specifically on the topic "' + topic + '" using the notes below. ';
        } else if (topic) {
          sourceInstruction = 'Create ' + count + ' self-contained high-school/college level multiple-choice study questions about the topic "' + topic + '". ';
        } else {
          sourceInstruction = "Create " + count + " self-contained multiple-choice study questions based ONLY on the notes below, picking varied concepts across the text. ";
        }

        const prompt =
          sourceInstruction +
          "IMPORTANT: Do NOT write questions that refer to a diagram, graph, table, figure, or image (such as 'Section AB' or 'in the figure above') because images are not shown to the student. Every question must be completely understandable from text alone. " +
          "Return ONLY a valid JSON array with no markdown formatting or extra text. " +
          'Format: [{"question": "...", "options": ["A", "B", "C", "D"], "correct": 0}] ' +
          "where 'correct' is the index (0, 1, 2, or 3) of the right option." +
          (notes ? "\n\nNotes:\n" + notes : "");

        const groqUrl = ["https://", "api.", "groq.", "com/openai/v1/chat/completions"].join("");

        const response = await fetch(groqUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + apiKey
          },
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.65
          })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error ? data.error.message : "Groq API error");
        }

        let rawText = (data.choices[0].message.content || "")
          .trim()
          .replace(/^```json/i, "")
          .replace(/^```/, "")
          .replace(/```$/, "")
          .trim();

        return new Response(rawText, {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
