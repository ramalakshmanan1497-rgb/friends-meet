# Quiz Meet — Complete Team Quiz Video Platform

A Zoom-style video & audio meeting app built with **Next.js 14** and **LiveKit** tailored for team quizzes.

## Features
- **Single-Room Team Whisper & All-Talk**: Teams discuss privately in the same room and toggle **Live to Everyone** (or press `T`) to answer.
- **Dynamic Team Creation & Assignment**: The Quiz Host can create/delete teams and assign or move participants between teams live during the call.
- **Screen Sharing Presentation Stage**: When the host shares their screen to display quiz questions, the layout automatically switches to a large presentation view with participants on the side.
- **Lockable Common Chat**: Real-time meeting chat that the Host can lock/unlock at any time.
- **Host Mute / Unmute Controls**: The Host can mute or unmute individual participants—or Mute All / Unmute All—with one click.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your LiveKit Cloud credentials.
3. `npm run dev`
