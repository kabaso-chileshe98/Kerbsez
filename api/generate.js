export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const notes = (req.body.notes || "").slice(0, 6000);
    const count = req.body.count || 5;
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "GROQ_API_KEY is missing in Vercel Environment Variables." });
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

    return res.status(200).json(JSON.parse(rawText));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
