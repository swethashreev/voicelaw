
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Allow only POST requests
    if (req.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405, headers: corsHeaders }
      );
    }

    // Get Gemini API key
    const apiKey = Deno.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      return Response.json(
        { error: "Gemini API key is not configured" },
        { status: 503, headers: corsHeaders }
      );
    }

    // Read user question
    const { question } = await req.json();

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 10000
    ) {
      return Response.json(
        { error: "Please provide a valid question" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Send request to Gemini
let geminiResponse: Response | null = null;

for (let attempt = 0; attempt < 3; attempt++) {
  geminiResponse = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text:
              "You are Lexora AI, an Indian legal information assistant. " +
              "Explain legal concepts in simple language. " +
              "Never invent laws, sections, cases, or citations. " +
              "Recommend a qualified advocate for case-specific decisions."
          }]
        },
        contents: [{
          role: "user",
          parts: [{ text: question.trim() }]
        }]
      })
    }
  );

  if (geminiResponse.ok) break;

  if (
    ![429, 500, 502, 503, 504].includes(geminiResponse.status) ||
    attempt === 2
  ) {
    break;
  }

  await new Promise(resolve =>
    setTimeout(resolve, 1000 * Math.pow(2, attempt))
  );
}

const result = await geminiResponse!.json();

    // Handle Gemini API errors
    if (!geminiResponse.ok) {
  console.error("Gemini API error:", {
    status: geminiResponse.status,
    message: result.error?.message,
    statusText: result.error?.status
  });

  return Response.json(
    {
      error: "Gemini request failed",
      details: result.error?.message ?? "Unknown Gemini error",
      providerStatus: geminiResponse.status
    },
    { status: 502, headers: corsHeaders }
  );
}
    // Extract Gemini response
    const answer =
      result.candidates?.[0]?.content?.parts
        ?.map((part: any) => part.text ?? "")
        .join("\n") ?? "";

    if (!answer.trim()) {
      return Response.json(
        { error: "Gemini returned an empty response" },
        { status: 502, headers: corsHeaders }
      );
    }

    // Return successful response
    return Response.json(
      {
        success: true,
        answer: answer
      },
      { headers: corsHeaders }
    );

  } catch (error) {
    console.error("Lexora AI error:", error);

    return Response.json(
      { error: "Unable to process your request" },
      { status: 500, headers: corsHeaders }
    );
  }
});
