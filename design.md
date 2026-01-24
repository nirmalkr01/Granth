# Granth - AI-Powered Learning Assistant
## Design Document

### Executive Summary
Granth is designed as a comprehensive AI-powered learning assistant that transforms how people learn technology. By combining conversational AI with multi-modal document processing, real-time web search, and intelligent project management, Granth creates an adaptive learning environment that helps users learn faster, work smarter, and become more productive.

### Design Philosophy

#### Core Principles
1. **Conversational Learning**: Natural language interactions make complex concepts accessible
2. **Multi-Modal Understanding**: Support for text, images, documents, and code
3. **Context Preservation**: Maintain learning context across sessions and projects
4. **Adaptive Intelligence**: Adjust explanations based on user level and preferences
5. **Productivity Focus**: Streamline the learning-to-building pipeline

#### User Experience Goals
- **Intuitive**: Feel like chatting with a knowledgeable mentor
- **Responsive**: Real-time feedback and streaming responses
- **Organized**: Clear separation of projects and learning contexts
- **Accessible**: Work across devices and accessibility needs
- **Engaging**: Encourage exploration and deeper understanding

### System Architecture

#### High-Level Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │  External APIs  │
│   (Next.js)     │◄──►│   (FastAPI)     │◄──►│  Groq, Google   │
│                 │    │                 │    │  Vision, Search │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   User Device   │    │   Firebase      │    │   Cloud Storage │
│   (Browser)     │    │   (Auth + DB)   │    │   (Files)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

#### Component Architecture

##### Frontend Components
```typescript
App
├── Layout
│   ├── Header (Auth, Theme, Navigation)
│   ├── Sidebar (Chats, Projects, Settings)
│   └── Main Content Area
├── Chat Interface
│   ├── ChatArea (Messages, Streaming)
│   ├── InputBox (Text, File Upload)
│   ├── CodeBlock (Syntax Highlighting)
│   └── MessageBranching (Conversation Trees)
├── Project Management
│   ├── ProjectDashboard
│   ├── ProjectWorkspace
│   └── ProjectSettings
└── Shared Components
    ├── AnimatedBackground
    ├── ThemeProvider
    └── SearchStatus
```

##### Backend Services
```python
FastAPI Application
├── Routers
│   ├── auth.py (Authentication)
│   ├── chat.py (Conversations)
│   ├── project_router.py (Projects)
│   ├── history.py (Chat History)
│   └── user_profile.py (User Management)
├── Services
│   ├── vision_analyzer.py (Document Processing)
│   ├── search_tool.py (Web Search)
│   └── ai_service.py (Groq Integration)
├── Models
│   ├── user.py
│   ├── chat.py
│   ├── message.py
│   └── project.py
└── Utils
    ├── auth_middleware.py
    ├── file_processor.py
    └── response_streamer.py
```

### User Interface Design

#### Design System

##### Color Palette
```css
/* Light Theme */
--primary: #3B82F6      /* Blue */
--secondary: #10B981    /* Green */
--accent: #F59E0B       /* Amber */
--background: #FFFFFF   /* White */
--surface: #F9FAFB      /* Light Gray */
--text: #111827         /* Dark Gray */

/* Dark Theme */
--primary: #60A5FA      /* Light Blue */
--secondary: #34D399    /* Light Green */
--accent: #FBBF24       /* Light Amber */
--background: #111827   /* Dark Gray */
--surface: #1F2937      /* Medium Gray */
--text: #F9FAFB         /* Light Gray */
```

##### Typography
```css
/* Font Stack */
font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;

/* Scale */
--text-xs: 0.75rem      /* 12px */
--text-sm: 0.875rem     /* 14px */
--text-base: 1rem       /* 16px */
--text-lg: 1.125rem     /* 18px */
--text-xl: 1.25rem      /* 20px */
--text-2xl: 1.5rem      /* 24px */
--text-3xl: 1.875rem    /* 30px */
```

#### Layout Design

##### Desktop Layout (1200px+)
```
┌─────────────────────────────────────────────────────────────┐
│ Header (Logo, User, Theme Toggle)                           │
├─────────────┬───────────────────────────────────────────────┤
│             │                                               │
│  Sidebar    │            Main Chat Area                     │
│             │                                               │
│ - Chats     │  ┌─────────────────────────────────────────┐  │
│ - Projects  │  │         Message History                 │  │
│ - Settings  │  │                                         │  │
│             │  │  User: How does React work?             │  │
│             │  │  AI: React is a JavaScript library...   │  │
│             │  │                                         │  │
│             │  └─────────────────────────────────────────┘  │
│             │                                               │
│             │  ┌─────────────────────────────────────────┐  │
│             │  │     Input Box (Text + File Upload)     │  │
│             │  └─────────────────────────────────────────┘  │
└─────────────┴───────────────────────────────────────────────┘
```

##### Mobile Layout (< 768px)
```
┌─────────────────────────────────────┐
│ Header (Menu, Logo, User)           │
├─────────────────────────────────────┤
│                                     │
│         Full-Width Chat             │
│                                     │
│  ┌─────────────────────────────────┐ │
│  │      Message History            │ │
│  │                                 │ │
│  │ User: Explain async/await       │ │
│  │ AI: Async/await is a way to...  │ │
│  │                                 │ │
│  └─────────────────────────────────┘ │
│                                     │
│  ┌─────────────────────────────────┐ │
│  │        Input Box                │ │
│  └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

### Data Models

#### User Model
```typescript
interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  preferences: {
    theme: 'light' | 'dark' | 'system';
    explanationLevel: 'beginner' | 'intermediate' | 'advanced';
    codeLanguage: string[];
    learningGoals: string[];
  };
  createdAt: Date;
  lastActiveAt: Date;
}
```

#### Chat Model
```typescript
interface Chat {
  id: string;
  userId: string;
  title: string;
  messages: Message[];
  projectId?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}
```

#### Message Model
```typescript
interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'ai';
  content: string;
  metadata?: {
    fileAttachments?: FileAttachment[];
    toolsUsed?: ('search' | 'vision' | 'code_analysis')[];
    branchInfo?: BranchInfo;
    processingTime?: number;
  };
  createdAt: Date;
  editedAt?: Date;
}
```

#### Project Model
```typescript
interface Project {
  id: string;
  userId: string;
  name: string;
  description: string;
  techStack: string[];
  status: 'active' | 'completed' | 'archived';
  chatIds: string[];
  resources: ProjectResource[];
  createdAt: Date;
  updatedAt: Date;
}
```

### AI Integration Design

#### Conversation Flow
```mermaid
graph TD
    A[User Input] --> B{Input Type?}
    B -->|Text| C[Process Text]
    B -->|File| D[Analyze File]
    B -->|Mixed| E[Process Both]
    
    C --> F[Context Analysis]
    D --> G[Content Extraction]
    E --> H[Multi-modal Processing]
    
    F --> I[Generate Response]
    G --> I
    H --> I
    
    I --> J{Need Web Search?}
    J -->|Yes| K[Search Web]
    J -->|No| L[Stream Response]
    
    K --> L
    L --> M[Update UI]
    M --> N[Save to History]
```

#### Learning Adaptation Logic
```python
class LearningAdapter:
    def adapt_explanation(self, user_level: str, concept: str, context: str) -> str:
        """Adapt explanation based on user's learning level"""
        if user_level == "beginner":
            return self.generate_simple_explanation(concept, context)
        elif user_level == "intermediate":
            return self.generate_detailed_explanation(concept, context)
        else:
            return self.generate_technical_explanation(concept, context)
    
    def suggest_next_steps(self, conversation_history: List[Message]) -> List[str]:
        """Suggest logical next learning steps"""
        concepts_covered = self.extract_concepts(conversation_history)
        return self.generate_progression_path(concepts_covered)
```

### Multi-Modal Processing Design

#### Document Processing Pipeline
```python
class DocumentProcessor:
    def process_file(self, file: UploadFile) -> ProcessedContent:
        """Process uploaded file based on type"""
        file_type = self.detect_file_type(file)
        
        if file_type == "image":
            return self.process_image(file)
        elif file_type == "pdf":
            return self.process_pdf(file)
        elif file_type == "code":
            return self.process_code(file)
        else:
            return self.process_document(file)
    
    def extract_learning_content(self, content: ProcessedContent) -> LearningMaterial:
        """Extract key learning points from processed content"""
        return {
            "key_concepts": self.identify_concepts(content),
            "code_examples": self.extract_code(content),
            "explanations": self.generate_explanations(content),
            "practice_questions": self.create_questions(content)
        }
```

#### Image Analysis Workflow
```mermaid
graph LR
    A[Image Upload] --> B[Google Vision API]
    B --> C{Content Type?}
    C -->|Text| D[OCR Extraction]
    C -->|Diagram| E[Visual Analysis]
    C -->|Code| F[Code Recognition]
    
    D --> G[Text Processing]
    E --> H[Concept Extraction]
    F --> I[Syntax Analysis]
    
    G --> J[Generate Explanation]
    H --> J
    I --> J
    
    J --> K[Return to User]
```

### Performance Optimization

#### Frontend Optimizations
```typescript
// Code splitting for better loading
const ChatArea = lazy(() => import('./components/ChatArea'));
const ProjectDashboard = lazy(() => import('./components/ProjectDashboard'));

// Memoization for expensive operations
const MemoizedCodeBlock = memo(CodeBlock);
const MemoizedMessageList = memo(MessageList);

// Virtual scrolling for large chat histories
const VirtualizedChatHistory = ({ messages }) => {
  return (
    <FixedSizeList
      height={600}
      itemCount={messages.length}
      itemSize={100}
      itemData={messages}
    >
      {MessageItem}
    </FixedSizeList>
  );
};
```

#### Backend Optimizations
```python
# Async processing for better concurrency
async def process_chat_message(message: str, user_id: str) -> AsyncGenerator[str, None]:
    """Stream AI response in chunks"""
    async for chunk in ai_service.generate_response(message, user_id):
        yield f"data: {chunk}\n\n"

# Caching for frequently accessed data
@lru_cache(maxsize=1000)
def get_user_preferences(user_id: str) -> UserPreferences:
    """Cache user preferences to reduce database calls"""
    return db.collection('users').document(user_id).get()

# Connection pooling for database efficiency
async def get_db_connection():
    """Reuse database connections"""
    return await asyncpg.create_pool(DATABASE_URL, min_size=10, max_size=20)
```

### Security Design

#### Authentication Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant G as Google OAuth
    participant B as Backend
    participant FB as Firebase
    
    U->>F: Click Login
    F->>G: Initiate OAuth
    G->>U: Show Consent
    U->>G: Grant Permission
    G->>F: Return ID Token
    F->>B: Send Token
    B->>FB: Verify Token
    FB->>B: Token Valid
    B->>F: Session Cookie
    F->>U: Redirect to Chat
```

#### Data Protection
```python
class SecurityMiddleware:
    def __init__(self):
        self.rate_limiter = RateLimiter()
        self.input_validator = InputValidator()
        self.content_filter = ContentFilter()
    
    async def process_request(self, request: Request) -> Request:
        """Apply security checks to incoming requests"""
        # Rate limiting
        await self.rate_limiter.check_limit(request.client.host)
        
        # Input validation
        validated_data = self.input_validator.validate(request.body)
        
        # Content filtering
        safe_content = self.content_filter.filter(validated_data)
        
        return request.replace(body=safe_content)
```

### Accessibility Design

#### WCAG 2.1 AA Compliance
```css
/* High contrast ratios */
.text-primary { color: #1F2937; } /* 16.94:1 ratio */
.text-secondary { color: #4B5563; } /* 9.74:1 ratio */

/* Focus indicators */
.focus-visible {
  outline: 2px solid #3B82F6;
  outline-offset: 2px;
}

/* Screen reader support */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

#### Keyboard Navigation
```typescript
const useKeyboardNavigation = () => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl/Cmd + K: Focus search
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        focusSearchInput();
      }
      
      // Escape: Close modals
      if (event.key === 'Escape') {
        closeActiveModal();
      }
      
      // Arrow keys: Navigate messages
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        navigateMessages(event.key);
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
};
```

### Testing Strategy

#### Frontend Testing
```typescript
// Component testing with React Testing Library
describe('ChatArea', () => {
  test('renders messages correctly', () => {
    const messages = [
      { role: 'user', content: 'Hello' },
      { role: 'ai', content: 'Hi there!' }
    ];
    
    render(<ChatArea messages={messages} />);
    
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.getByText('Hi there!')).toBeInTheDocument();
  });
  
  test('handles file upload', async () => {
    const onSend = jest.fn();
    render(<InputBox onSend={onSend} />);
    
    const file = new File(['test'], 'test.txt', { type: 'text/plain' });
    const input = screen.getByLabelText('Upload file');
    
    await userEvent.upload(input, file);
    
    expect(onSend).toHaveBeenCalledWith(expect.any(String), file);
  });
});
```

#### Backend Testing
```python
# API testing with pytest
@pytest.mark.asyncio
async def test_chat_endpoint():
    """Test chat message processing"""
    async with AsyncClient(app=app, base_url="http://test") as client:
        response = await client.post(
            "/api/chat",
            json={"message": "Explain React hooks"},
            headers={"Authorization": "Bearer test-token"}
        )
        
        assert response.status_code == 200
        assert "hooks" in response.text.lower()

@pytest.mark.asyncio
async def test_file_upload():
    """Test file processing"""
    test_file = ("test.pdf", b"PDF content", "application/pdf")
    
    async with AsyncClient(app=app, base_url="http://test") as client:
        response = await client.post(
            "/api/chat/upload",
            files={"file": test_file},
            data={"message": "Analyze this document"}
        )
        
        assert response.status_code == 200
        assert "analysis" in response.json()["response"]
```

### Deployment Architecture

#### Production Environment
```yaml
# docker-compose.yml
version: '3.8'
services:
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_BASE_URL=https://api.granth.dev
    
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - GROQ_API_KEY=${GROQ_API_KEY}
      - FIREBASE_CREDENTIALS_PATH=/app/credentials.json
    volumes:
      - ./credentials.json:/app/credentials.json:ro
    
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
```

#### Monitoring and Analytics
```python
# Application monitoring
import structlog
from prometheus_client import Counter, Histogram, generate_latest

# Metrics collection
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP requests', ['method', 'endpoint'])
REQUEST_DURATION = Histogram('http_request_duration_seconds', 'HTTP request duration')

# Structured logging
logger = structlog.get_logger()

@app.middleware("http")
async def monitoring_middleware(request: Request, call_next):
    start_time = time.time()
    
    response = await call_next(request)
    
    duration = time.time() - start_time
    REQUEST_COUNT.labels(method=request.method, endpoint=request.url.path).inc()
    REQUEST_DURATION.observe(duration)
    
    logger.info(
        "request_processed",
        method=request.method,
        path=request.url.path,
        status_code=response.status_code,
        duration=duration
    )
    
    return response
```

### Future Enhancements

#### Phase 2: Advanced Learning Features
- **Adaptive Learning Paths**: AI-generated curriculum based on user progress
- **Collaborative Workspaces**: Shared projects and peer learning
- **Advanced Analytics**: Learning pattern analysis and optimization
- **Integration APIs**: Connect with popular development tools and platforms

#### Phase 3: Enterprise Features
- **Team Management**: Organizational accounts and user management
- **Custom Models**: Fine-tuned AI models for specific domains
- **Advanced Security**: SSO, audit logs, and compliance features
- **White-label Solutions**: Customizable branding and deployment options

### Conclusion
Granth's design prioritizes user experience, technical excellence, and educational effectiveness. By combining modern web technologies with advanced AI capabilities, the platform creates a unique learning environment that adapts to individual needs while maintaining high performance and security standards. The modular architecture ensures scalability and maintainability as the platform grows and evolves.