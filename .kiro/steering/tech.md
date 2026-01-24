# Technology Stack & Build System

## Architecture
Full-stack application with separate frontend and backend services:
- **Frontend**: Next.js 15 with TypeScript
- **Backend**: FastAPI with Python
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth with Google OAuth
- **AI**: Groq API for language models
- **Vision**: Google Cloud Vision API
- **Search**: Google Custom Search API + Serper API

## Frontend Stack
- **Framework**: Next.js 15 with App Router and Turbopack
- **Language**: TypeScript 5 + React 19
- **Styling**: Tailwind CSS 4 with typography plugin
- **Code Editor**: CodeMirror with syntax highlighting
- **Themes**: next-themes for dark/light mode switching
- **Markdown**: react-markdown with KaTeX math support
- **Icons**: Lucide React

## Backend Stack
- **Framework**: FastAPI (Python)
- **Runtime**: uvicorn ASGI server
- **Dependencies**: 
  - `groq` - AI model integration
  - `firebase-admin` - Database and auth
  - `python-multipart` - File upload handling
  - `python-dotenv` - Environment configuration

## Development Commands

### Frontend (from `/frontend`)
```bash
# Development server with Turbopack
npm run dev

# Production build with Turbopack
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

### Backend (from `/backend`)
```bash
# Install dependencies
pip install -r requirements.txt

# Development server with auto-reload
uvicorn app.main:app --reload

# Production server
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Testing
```bash
# Frontend tests
cd frontend && npm test

# Backend tests
cd backend && pytest
```

## Environment Configuration
- Frontend: `.env.local` for Firebase config and API URLs
- Backend: `.env` for API keys (Groq, Google services, Serper)
- Service account JSON files for Google Cloud services

## Build Tools
- **Frontend**: Next.js with Turbopack for fast builds
- **Backend**: Standard Python packaging with pip
- **Linting**: ESLint for frontend, Python standards for backend
- **Type Checking**: TypeScript for frontend, Python type hints for backend

## Deployment
- **Frontend**: Optimized for Vercel/Netlify deployment
- **Backend**: ASGI-compatible (Railway, Render, AWS)
- **Database**: Firebase (cloud-hosted)
- **Docker**: Docker Compose configuration available