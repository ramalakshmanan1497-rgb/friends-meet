# Quiz Meet — Team Whisper + All-Talk Video Platform

A Zoom-style video meeting app built with **Next.js** and **LiveKit** for team quizzes. Everyone stays in one video room, but teams can whisper privately to their teammate and toggle **Live to Everyone** when answering a question.

## Quick Start (Local)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and add your LiveKit Cloud credentials:
   ```env
   LIVEKIT_API_KEY=...
   LIVEKIT_API_SECRET=...
   NEXT_PUBLIC_LIVEKIT_URL=wss://...
   ```

3. Run the dev server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` in 2–3 browser tabs (or incognito windows) to test Team vs. All-Talk audio routing.

## Tips for Quiz Night
- Ask everyone to wear **earphones/headphones** so audio doesn't leak into microphones.
- Use the **Host** role for the quizmaster (always heard by everyone).
- Press the **M** key (or click the big button) to toggle between Team Whisper and Live to Everyone.
