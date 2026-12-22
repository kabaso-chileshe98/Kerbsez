exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const notes = (body.notes || "").slice(0, 4000);
    const count = body.count || 5;
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "GROQ_API_KEY is missing in Netlify Environment Variables." })
      };
    }

    const prompt =
      "Create " + count + " multiple-choice study questions based ONLY on the notes below. " +
      "Return ONLY a valid JSON array with no markdown formatting or extra text. " +
      'Format: [{"question": "...", "options": ["A", "B", "C", "D"], "correct": 0}] ' +
      "where 'correct' is the index (0, 1, 2, or 3) of the right option.\n\nNotes:\n" + notes;

    const groqUrl = ["https://", "api.", "groq.", "com/openai/v1/chat/completions"].join("");

    const response = await fetch(groqUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + apiKey
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3
      })
    });

    const rawApiText = await response.text();
    if (!rawApiText) {
      throw new Error("Empty response from AI server. Try selecting 5 questions.");
    }

    const data = JSON.parse(rawApiText);
    if (!response.ok) {
      throw new Error(data.error ? data.error.message : "Groq API error " + response.status);
    }

    let rawText = (data.choices[0].message.content || "")
      .trim()
      .replace(/^```json/i, "")
      .replace(/^```/, "")
      .replace(/```$/, "")
      .trim();

    const parsedQuestions = JSON.parse(rawText);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedQuestions)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message })
    };
  }
};
