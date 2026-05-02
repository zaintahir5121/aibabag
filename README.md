# AiBabaG (Astro) – Fun DOB Insight App

A playful Astro web app concept inspired by "Baba" style personality/insight generators.

## What you asked for (interpreted)
- Domain: `aibabag.com`
- Tech: **Astro** frontend, dynamic and attractive UI
- Input: Date of birth (DOB)
- Engine: Use a **free AI API** + rule-based DOB knowledge
- Output ideas:
  - Personality insights
  - Similar famous people
  - Career hints
  - Travel suggestions
  - Health/lifestyle reminders
- Preference: avoid a static/hard-coded site
- Deployment: IIS
- Your background: ASP.NET MVC / .NET 8 with SQL Server and migrations

## Recommended architecture

### 1) Frontend (Astro)
- Astro pages + components for fast UX
- TailwindCSS for a modern look
- Motion effects (Framer Motion via React island, or simple CSS animation)
- Interactive form (DOB + optional country/timezone)

### 2) Backend API (small .NET 8 service)
Since you already use .NET, keep business logic in ASP.NET Core Web API:
- Endpoint: `POST /api/insights`
- Request: DOB + optional profile data
- Response: structured JSON categories (personality, travel, career, etc.)

Why this split?
- Astro handles beauty + speed
- .NET handles logic, DB, and AI API integration cleanly

### 3) Insight generation strategy
Use hybrid approach:
1. **DOB rule engine** (deterministic):
   - zodiac, numerology-lite, seasonality tags
2. **AI enhancer** (free model/API):
   - turns raw tags into fun narrative text
3. **Safety filter**:
   - avoid medical diagnosis claims
   - include "for entertainment" disclaimer

### 4) Data model (.NET / SQL Server)
- `Users` (optional anonymous token)
- `InsightRequests` (dob, timezone, createdAt)
- `InsightResults` (json blob + model version)
- `Feedback` (like/dislike)

### 5) Dynamic UI experience
- Animated star/constellation background
- Category cards that reveal progressively
- "People born on your date" slider
- Share image card (social preview)

## Free/low-cost AI options to start
- Local or free-tier LLM endpoint (depending on availability)
- Cache results by DOB to reduce calls
- Fallback to pure rule-based output when AI unavailable

## Basic API contract

### Request
```json
{
  "dob": "1998-07-14",
  "timezone": "Asia/Kolkata",
  "country": "IN"
}
```

### Response
```json
{
  "summary": "You are a creative, practical optimist...",
  "personality": ["empathetic", "driven", "adaptable"],
  "famous_people": [
    { "name": "Example Person", "note": "shared birth date" }
  ],
  "career": ["product design", "teaching", "entrepreneurship"],
  "travel": ["mountain retreat", "historic cities"],
  "health": ["prioritize sleep routine", "hydration consistency"],
  "disclaimer": "For entertainment purposes only."
}
```

## Step-by-step build plan
1. Create Astro app (`npm create astro@latest`)
2. Build animated landing page + DOB form
3. Build .NET 8 API with one `/api/insights` endpoint
4. Add rule engine for DOB metadata
5. Add AI prompt composer + free API integration
6. Persist request/results in SQL Server
7. Add retry + caching + fallback logic
8. Deploy Astro static output + .NET API behind IIS reverse proxy

## IIS deployment notes
- Host .NET API on IIS (AspNetCoreModuleV2)
- Serve Astro output as static site (or via Node adapter if SSR needed)
- Configure CORS between frontend domain and API domain
- Enable compression + response caching

## Prompt template (AI enhancer)
Use this as system prompt seed:

"You generate playful DOB-based personality insights for entertainment. Avoid deterministic life predictions and avoid medical/legal/financial advice. Keep language warm, concise, and positive. Return JSON with keys: summary, personality, famous_people, career, travel, health, disclaimer."

## Important compliance and UX notes
- Always show: **"Entertainment only"**
- Never claim guaranteed outcomes
- Keep health section as wellness habits, not diagnosis
- Add consent checkbox before generating insights

---
If you want, next I can scaffold:
1. Astro frontend structure,
2. .NET 8 API project,
3. SQL tables + EF Core migrations,
4. first working end-to-end demo payload.
