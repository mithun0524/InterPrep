# 🎯 InterPrep - AI-Powered Interview Preparation Platform

InterPrep is an intelligent, real-time voice interview preparation application that helps you ace your job interviews with AI-powered practice sessions and instant feedback.

## ✨ Features

- 🤖 **AI-Powered Interviews**: Practice with intelligent AI that simulates real interview scenarios
- 🎙️ **Voice-Based Interaction**: Real-time voice conversations for authentic interview practice
- 📊 **Instant Feedback**: Get detailed feedback and scores on your performance
- 🎯 **Multiple Interview Types**: Technical, Behavioral, and Mixed interviews, set up by role, level and tech stack
- 📚 **Interview History**: Track your progress and review past interviews
- 🔐 **Secure Authentication**: Firebase-based authentication system

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Firebase account

### Installation

1. Clone the repository
```bash
git clone https://github.com/mithun0524/InterPrep.git
cd InterPrep
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env.local
```
Fill in the Firebase web config, a Firebase Admin service account, a Google AI Studio key and the Vapi public key. Each variable is described in `.env.example`.

4. Deploy the Firestore index and rules (once per Firebase project)
```bash
npx firebase-tools deploy --only firestore
```
The dashboard query needs the `interviews (userId, createdAt desc)` index. The rules deny direct client access; all data goes through the server.

5. Run the development server
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## Vapi setup

1. Create a Vapi private key and run the sync script once. On Node 26 it runs as is. On Node 22 add `--experimental-strip-types`.
```bash
VAPI_PRIVATE_KEY=... node scripts/sync-assistant.mjs
```
   It creates the interview (15 min) and practice (8 min) assistants and prints their ids. To update existing ones, pass `--interview-id` and `--practice-id`. `--dry-run` prints the configs without calling the API.
2. Put the ids in `.env.local`: `NEXT_PUBLIC_VAPI_ASSISTANT_ID` and `NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID`.
3. In the Vapi dashboard, lock the public key to your site's origin so it cannot be used elsewhere.

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **Backend**: Firebase Admin SDK, Firestore
- **Authentication**: Firebase Auth
- **AI/Voice**: Vapi AI SDK, Google AI SDK
- **Form Handling**: React Hook Form, Zod
- **UI Components**: Radix UI, Lucide Icons

## 📝 License

This project is open source and available under the MIT License.

## 👨‍💻 Author

**Mithun**
- GitHub: [@mithun0524](https://github.com/mithun0524)
