# Granth - AI-Powered Learning Assistant

<div align="center">
  <img src="frontend/public/logo.png" alt="Granth Logo" width="120" height="120">
  
  **Helping People Learn Technology Faster & Smarter**
  
  [![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
  [![FastAPI](https://img.shields.io/badge/FastAPI-Latest-green)](https://fastapi.tiangolo.com/)
  [![Python](https://img.shields.io/badge/Python-3.9+-blue)](https://python.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://typescriptlang.org/)
</div>

## 🚀 Overview

Granth is an AI-powered learning assistant that transforms how people learn technology. By combining conversational AI with multi-modal document processing, real-time web search, and intelligent project management, Granth creates an adaptive learning environment for developers, students, and tech enthusiasts.

### ✨ Key Features

- **🤖 Conversational AI**: Natural language interactions with streaming responses
- **📄 Multi-Modal Processing**: Analyze PDFs, images, code files, presentations
- **🔍 Smart Search**: Real-time web search integration for current information
- **💻 Code Understanding**: Syntax highlighting and intelligent code explanations
- **📁 Project Workspaces**: Organized learning contexts for different subjects
- **🌙 Modern UI**: Dark/light themes with responsive design
- **🔐 Secure Auth**: Google OAuth integration with Firebase

## 🎯 Problem Solved

Traditional learning methods for technology are:
- **Overwhelming**: Too much information without personalization
- **Static**: No interaction or adaptation to learning style
- **Fragmented**: Separate tools for different content types
- **Slow**: No real-time assistance when stuck

**Granth solves this** by providing an AI tutor that understands your code, documents, and questions in real-time.

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │  External APIs  │
│   (Next.js)     │◄──►│   (FastAPI)     │◄──►│ Groq, Google    │
│                 │    │                 │    │ Vision, Search  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   User Device   │    │   Firebase      │    │   File Storage  │
│   (Browser)     │    │   (Auth + DB)   │    │   (Secure)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript + React 19
- **Styling**: Tailwind CSS 4
- **Code Editor**: CodeMirror with syntax highlighting
- **Auth**: Firebase Authentication
- **Markdown**: React-markdown with KaTeX math support

### Backend
- **Framework**: FastAPI (Python)
- **AI**: Groq API for language models
- **Database**: Firebase Firestore
- **Vision**: Google Cloud Vision API
- **Search**: Google Custom Search API
- **Processing**: Multi-format document analysis

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.9+
- Firebase project
- API keys (Groq, Google Vision, Google Search)

### 1. Clone Repository
```bash
git clone https://github.com/yourusername/granth.git
cd granth
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.local.example .env.local
# Edit .env.local with your Firebase config
npm run dev
```

### 3. Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API keys
uvicorn app.main:app --reload
```

### 4. Access Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## ⚙️ Environment Variables

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
# ... other Firebase config
```

### Backend (.env)
```env
GROQ_API_KEY=your_groq_api_key
FIREBASE_CREDENTIALS_PATH=path/to/firebase-credentials.json
GOOGLE_APPLICATION_CREDENTIALS=path/to/google-service-account.json
GOOGLE_SEARCH_API_KEY=your_google_search_api_key
GOOGLE_SEARCH_ENGINE_ID=your_search_engine_id
SERPER_API_KEY=your_serper_api_key
```

## 📖 Usage Examples

### Basic Chat
```
User: "Explain how React hooks work"
AI: "React hooks are functions that let you use state and lifecycle features in functional components..."
```

### File Analysis
```
User: [Uploads React component file]
AI: "This component uses useState and useEffect hooks. Let me explain each part..."
```

### Code Debugging
```
User: "Why is my async function not working?"
AI: "I can see the issue. You're missing 'await' before the Promise. Here's the fix..."
```

## 🎨 Features in Detail

### Multi-Modal Learning
- **Images**: OCR text extraction and visual analysis
- **PDFs**: Text extraction and content summarization
- **Code Files**: Syntax analysis and explanation
- **Documents**: DOCX, PPTX, XLSX processing

### Intelligent Conversations
- **Streaming Responses**: Real-time AI responses
- **Context Awareness**: Remembers conversation history
- **Branch Navigation**: Explore different conversation paths
- **Web Search**: Fetch current information when needed

### Project Management
- **Workspaces**: Separate contexts for different learning topics
- **History**: Persistent conversation storage
- **Organization**: Tag and categorize learning sessions

## 🧪 Testing

### Frontend Tests
```bash
cd frontend
npm test
npm run test:e2e
```

### Backend Tests
```bash
cd backend
pytest
pytest --cov=app tests/
```

## 📦 Deployment

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up --build

# Production deployment
docker-compose -f docker-compose.prod.yml up -d
```

### Manual Deployment
1. **Frontend**: Deploy to Vercel/Netlify
2. **Backend**: Deploy to Railway/Render/AWS
3. **Database**: Firebase (already cloud-hosted)

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Workflow
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style
- **Frontend**: ESLint + Prettier
- **Backend**: Black + isort
- **Commits**: Conventional Commits format

## 📊 Project Status

- ✅ **Core Chat Interface**: Complete
- ✅ **Multi-Modal Processing**: Complete
- ✅ **Authentication**: Complete
- ✅ **Project Workspaces**: Complete
- 🚧 **Advanced Analytics**: In Progress
- 📋 **Collaborative Features**: Planned
- 📋 **Mobile App**: Planned

## 🎯 Roadmap

### Phase 1 (Current)
- [x] Basic chat functionality
- [x] File upload and processing
- [x] User authentication
- [x] Project management

### Phase 2 (Next 3 months)
- [ ] Advanced learning analytics
- [ ] Collaborative workspaces
- [ ] API integrations
- [ ] Performance optimizations

### Phase 3 (6+ months)
- [ ] Mobile applications
- [ ] Enterprise features
- [ ] Custom AI model training
- [ ] Marketplace integrations

## 📄 Documentation

- [Requirements Document](requirements.md) - Detailed project requirements
- [Design Document](design.md) - Technical design and architecture
- [API Documentation](http://localhost:8000/docs) - Interactive API docs
- [Contributing Guidelines](CONTRIBUTING.md) - How to contribute

## 🐛 Known Issues

- File upload size limited to 50MB
- Some PDF formats may not extract text properly
- Mobile responsiveness needs improvement in chat area

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/granth/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/granth/discussions)
- **Email**: support@granth.dev

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Groq](https://groq.com/) for fast AI inference
- [Google Cloud](https://cloud.google.com/) for Vision API
- [Firebase](https://firebase.google.com/) for authentication and database
- [Next.js](https://nextjs.org/) and [FastAPI](https://fastapi.tiangolo.com/) teams
- Open source community for amazing tools and libraries

## 📈 Stats

![GitHub stars](https://img.shields.io/github/stars/yourusername/granth?style=social)
![GitHub forks](https://img.shields.io/github/forks/yourusername/granth?style=social)
![GitHub issues](https://img.shields.io/github/issues/yourusername/granth)
![GitHub license](https://img.shields.io/github/license/yourusername/granth)

---

<div align="center">
  <strong>Built with ❤️ for learners everywhere</strong>
  <br>
  <sub>Making technology education accessible through AI</sub>
</div>