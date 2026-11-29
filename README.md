# 🎯 GapFinder AI

### Find what you don't know before the exam.

**GapFinder AI** is an AI-powered study diagnostic and personalized revision planning platform that helps students identify knowledge gaps, understand their learning progress, and prepare more effectively for examinations.

Upload your syllabus, notes, and previous year question papers. GapFinder AI analyzes your study materials, evaluates your understanding through AI-generated diagnostic quizzes, identifies weak topics, and creates a personalized day-by-day revision plan.

🌐 **Live Application:** [https://gapfinder-ai-gold.vercel.app](https://gapfinder-ai-gold.vercel.app)

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [How It Works](#-how-it-works)
- [AI and RAG Architecture](#-ai-and-rag-architecture)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Available Scripts](#-available-scripts)
- [Deployment](#-deployment)
- [Demo Access](#-demo-access)
- [Future Improvements](#-future-improvements)

---

## 🚀 Overview

Preparing for examinations is not just about studying more; it is about understanding what you know, identifying what you don't know, and focusing on the right topics.

GapFinder AI addresses this problem through an intelligent, material-grounded learning system.

Instead of generating generic study recommendations, the platform uses students' uploaded academic materials to generate relevant questions, provide contextual explanations, track topic-wise performance, and prioritize revision.

**The main objective is to help students study smarter, identify weaknesses early, and make better use of their available preparation time.**

---

## ✨ Key Features

### 1. 📚 Study Material Upload and Processing
- Upload PDF documents and text files.
- Support for syllabi, lecture notes, and previous year question papers.
- Extract text from PDF documents page by page.
- Split extracted content into searchable chunks.
- Store processed materials securely using Supabase.

### 2. 🧠 Intelligent Topic Mapping
- Organizes syllabus content into units and individual topics.
- Tracks topic-wise mastery levels.
- Assigns exam-frequency weights.
- Displays source references with page-level citations.
- Categorizes topics into Weak, Medium, Strong, and Untested.

### 3. 📝 AI-Powered Diagnostic Quizzes
- Generate 3–20 multiple-choice questions.
- Questions are grounded in uploaded study materials.
- Provides answers and explanations.
- Includes relevant source page references.
- Evaluates student understanding topic by topic.

### 4. 📊 Performance Dashboard and Gap Analysis
- Visualizes learning progress through interactive charts and heatmaps.
- Identifies weak subjects, units, and topics.
- Highlights knowledge gaps.
- Helps students understand their preparation level.

### 5. 📅 Personalized Revision Planner
- Generates a prioritized day-by-day study schedule.
- Considers available preparation days and daily study hours.
- Prioritizes weak topics, followed by medium and untested topics.
- Considers topic performance and examination weight.
- Skips topics already marked as Strong.

### 6. 🎙️ AI Tutor with Voice Support
- Ask questions based on uploaded academic materials.
- Receive context-aware AI-generated explanations.
- Supports browser-based speech synthesis.
- Displays synchronized subtitles while the tutor speaks.

### 7. 🔍 RAG Transparency
- Dedicated section explaining Retrieval-Augmented Generation.
- Demonstrates how relevant study content is retrieved.
- Shows how retrieved information is used to generate grounded answers.
- Helps users understand how the AI produces contextual responses.

### 8. 👤 Student Profile and Subject Management
- Manage student profile information.
- Switch between enrolled subjects.
- Maintain subject-specific learning progress and diagnostics.

### 9. ⚡ Instant Demo Mode
- Try the application without manually creating an account.
- Automatically provisions a demo account when needed.
- Includes sample study materials for Big Data Analytics and Operating Systems.
- Provides pre-seeded topic scores and diagnostic data.

---

## 🔄 How It Works

GapFinder AI follows a simple learning workflow:

1. **Upload Materials:** Add your syllabus, notes, and previous year question papers.
2. **Extract Content:** The system extracts text and organizes it into searchable chunks.
3. **Generate Topic Map:** Your syllabus is structured into units and topics.
4. **Take Diagnostic Quiz:** Attempt AI-generated questions based on your uploaded materials.
5. **Identify Knowledge Gaps:** Review topic-wise performance and mastery levels.
6. **Generate Revision Plan:** Get a prioritized study schedule based on your weaknesses and available time.
7. **Learn with AI Tutor:** Ask questions and revise using the voice-enabled AI Tutor.

---

## 🏗️ AI and RAG Architecture

GapFinder AI uses a Retrieval-Augmented Generation (RAG) approach to make AI responses more relevant to the student's own study materials.

### Retrieval Process

The retrieval module uses BM25-style keyword scoring to identify relevant content from stored document chunks.

**File:** `src/lib/rag.server.ts`

Core responsibilities:
- `splitPage` – Splits extracted page content into searchable chunks.
- `retrieve` – Finds relevant chunks using keyword-based scoring.
- `cite` – Formats source references and page citations.

### AI Generation

**File:** `src/lib/ai.server.ts`

- Uses retrieved content as context for AI responses.
- Generates structured responses using JSON-schema-based output.
- Supports Groq API and Lovable AI Gateway.
- Keeps retrieval and generation logic separate.

### Mastery Evaluation and Revision Planning

**File:** `src/lib/mastery.ts`

Topic mastery is determined using the following thresholds:

| Performance | Mastery Level |
|---|---|
| Below 50% | Weak |
| 50% to below 80% | Medium |
| 80% and above | Strong |
| No assessment | Untested |

The revision planner prioritizes topics based on mastery, examination weight, and available preparation time.

### Architecture Flow

```text
Student
   |
   v
Upload Study Materials
   |
   v
PDF / Text Extraction
   |
   v
Text Chunking and Storage
   |
   v
Supabase Database
   |
   v
BM25-Based Retrieval
   |
   v
Relevant Context Chunks
   |
   v
AI Generation (Groq / AI Gateway)
   |
   v
Quizzes / Explanations / AI Tutor
   |
   v
Mastery Evaluation
   |
   v
Personalized Revision Plan
```

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend Framework | React 19 |
| Application Framework | TanStack Start |
| Routing | TanStack Router |
| State and Data Management | TanStack Query |
| Programming Language | TypeScript |
| Build Tool | Vite 8 |
| Server Runtime | Nitro |
| Styling | Tailwind CSS v4 |
| UI Components | Radix UI |
| Animations | Framer Motion |
| Icons | Lucide React |
| Charts | Recharts |
| Backend and Database | Supabase |
| Authentication | Supabase Auth |
| File Storage | Supabase Storage |
| PDF Processing | unpdf |
| AI Integration | Groq API / Lovable AI Gateway |
| Testing | Vitest, Testing Library |
| Code Quality | ESLint, Prettier |
| Deployment | Vercel |
| Package Management | npm / Bun |

---

## 📂 Project Structure

```text
GapFinder-AI/
│
├── public/
│   ├── favicon.png
│   ├── favicon.svg
│   └── robots.txt
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │   ├── app/
│   │   └── ui/
│   │
│   ├── hooks/
│   │
│   ├── integrations/
│   │   └── supabase/
│   │
│   ├── lib/
│   │   ├── rag.server.ts
│   │   ├── ai.server.ts
│   │   ├── mastery.ts
│   │   ├── demo.server.ts
│   │   └── study.functions.ts
│   │
│   ├── routes/
│   │   ├── __root.tsx
│   │   ├── auth.tsx
│   │   └── _authenticated/
│   │
│   └── test/
│
├── .gitignore
├── AGENTS.md
├── drizzle.config.ts
├── package.json
├── vercel.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

---

## ⚙️ Getting Started

Follow these steps to run GapFinder AI locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- A Supabase project
- A Groq API key (optional if using the configured AI Gateway)

### 1. Clone the Repository

```bash
git clone https://github.com/Pranjal002-arch/Gapfinder--AI.git
```

### 2. Navigate to the Project

```bash
cd Gapfinder--AI
```

### 3. Install Dependencies

```bash
npm install --legacy-peer-deps
```

### 4. Configure Environment Variables

Create a `.env.local` file in the root directory and configure the required environment variables.

See the [Environment Variables](#-environment-variables) section below.

### 5. Start the Development Server

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:8080
```

---

## 🔐 Environment Variables

Create a `.env.local` file in the root directory.

```env
SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

GROQ_API_KEY=your_groq_api_key
```

**Important Security Notes:**

- Never commit `.env`, `.env.local`, or actual API keys to GitHub.
- Keep `SUPABASE_SERVICE_ROLE_KEY` strictly server-side.
- Never expose service role credentials in frontend code.
- Use appropriate Supabase Row Level Security (RLS) policies.
- Configure production environment variables through Vercel project settings.

The Groq API key is used by the AI generation module when configured. Otherwise, the application can use the configured Lovable AI Gateway fallback.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the application for production |
| `npm run preview` | Previews the production build locally |
| `npm test` | Runs the Vitest test suite |
| `npm run lint` | Runs ESLint |
| `npm run format` | Formats code using Prettier |

---

## ☁️ Deployment

GapFinder AI is deployed using **Vercel**.

### Deploy Using Vercel CLI

Install Vercel CLI:

```bash
npm install -g vercel
```

Log in:

```bash
vercel login
```

Deploy to production:

```bash
vercel deploy . --prod --yes --archive=tgz
```

### Production Configuration

The `vercel.json` file contains the deployment configuration.

- Install Command: `npm install --legacy-peer-deps`
- Build Command: `NITRO_PRESET=vercel npm run build`

Remember to configure all required environment variables in your Vercel project settings before deployment.

**Live Application:** [https://gapfinder-ai-gold.vercel.app](https://gapfinder-ai-gold.vercel.app)

---

## 🧪 Demo Access

Want to explore the application before creating your own account?

Use the **Try the demo account** option on the authentication page.

The demo environment includes:

- Big Data Analytics study materials.
- Operating Systems study materials.
- Sample topic mastery scores.
- Pre-seeded diagnostic information.

The demo account is provisioned on demand by the application.

---

## 🔮 Future Improvements

Potential areas for future development include:

- Personalized learning recommendations using historical performance.
- More advanced semantic and hybrid document retrieval.
- Additional document formats and improved OCR support.
- Adaptive quizzes based on individual mastery levels.
- Progress tracking across multiple examination cycles.
- More detailed learning analytics and performance reports.

---

## 🎯 Project Goal

GapFinder AI aims to transform traditional exam preparation into a more structured, personalized, and data-driven learning experience.

By combining document-based AI, diagnostic assessments, knowledge-gap analysis, and intelligent revision planning, the platform helps students focus on what matters most.

**Study smarter. Identify your gaps. Prepare with confidence.**

---

## 👨‍💻 Author

**Pranjal Singh**

B.Tech – Computer Science and Engineering (Data Science)

- GitHub: [@Pranjal002-arch](https://github.com/Pranjal002-arch)
- LinkedIn: [Pranjal Singh](https://linkedin.com/in/pranjal-singh-442450328)

---

⭐ If you find GapFinder AI useful, consider giving this repository a star!
