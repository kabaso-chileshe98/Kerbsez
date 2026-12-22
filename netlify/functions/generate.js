exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { notes, count } = JSON.parse(event.body);
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "Server API key is not configured in Netlify." })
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
        model: "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error ? data.error.message : "Groq API request failed");
    }

    let rawText = data.choices[0].message.content
      .trim()
      .replace(/^```json/i, "")
      .replace(/^```/, "")
      .replace(/```$/, "")
      .trim();

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: rawText
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message })
    };
  }
};
