# Granth - Use Case Diagram

## System Overview
This use case diagram illustrates the interactions between different user types and the Granth AI-powered learning assistant system.

## Use Case Diagram

```mermaid
graph TB
    %% Actors
    Student[👨‍🎓 Student]
    Developer[👩‍💻 Developer]
    Educator[👨‍🏫 Educator]
    Admin[👤 System Admin]
    
    %% External Systems
    GroqAPI[🤖 Groq AI API]
    GoogleVision[👁️ Google Vision API]
    GoogleSearch[🔍 Google Search API]
    Firebase[🔥 Firebase]
    
    %% System Boundary
    subgraph "Granth Learning Assistant System"
        %% Authentication Use Cases
        Login[Login with Google OAuth]
        Logout[Logout]
        ManageProfile[Manage User Profile]
        
        %% Core Learning Use Cases
        StartChat[Start New Chat Session]
        SendMessage[Send Text Message]
        UploadFile[Upload Document/Image/Code]
        ReceiveAIResponse[Receive AI Response]
        SearchWeb[Search Web for Information]
        
        %% Multi-Modal Processing
        AnalyzeDocument[Analyze PDF/DOCX/PPTX]
        ProcessImage[Process Image with OCR]
        ExplainCode[Explain Code Syntax]
        ExtractText[Extract Text from Files]
        
        %% Conversation Management
        ViewChatHistory[View Chat History]
        EditMessage[Edit Previous Message]
        BranchConversation[Branch Conversation]
        NavigateBranches[Navigate Between Branches]
        DeleteChat[Delete Chat Session]
        
        %% Project Management
        CreateProject[Create New Project]
        ManageProjects[Manage Project Workspaces]
        OrganizeChats[Organize Chats by Project]
        ViewProjectHistory[View Project Learning History]
        DeleteProject[Delete Project]
        
        %% Learning Features
        GetExplanation[Get Concept Explanation]
        RequestCodeHelp[Request Code Debugging Help]
        AskQuestions[Ask Technical Questions]
        GetTutoring[Get Personalized Tutoring]
        
        %% Customization
        SetLearningLevel[Set Learning Level Preference]
        ChooseTheme[Choose UI Theme]
        ConfigureSettings[Configure User Settings]
        
        %% Advanced Features
        CollaborateOnProject[Collaborate on Shared Project]
        ExportConversation[Export Chat History]
        IntegrateWithTools[Integrate with Dev Tools]
        
        %% Admin Functions
        ManageUsers[Manage User Accounts]
        MonitorSystem[Monitor System Performance]
        ConfigureAI[Configure AI Models]
        ViewAnalytics[View Usage Analytics]
    end
    
    %% Primary Actor Relationships
    Student --> Login
    Student --> StartChat
    Student --> SendMessage
    Student --> UploadFile
    Student --> GetExplanation
    Student --> AskQuestions
    Student --> ViewChatHistory
    Student --> CreateProject
    Student --> SetLearningLevel
    Student --> ChooseTheme
    
    Developer --> Login
    Developer --> SendMessage
    Developer --> UploadFile
    Developer --> ExplainCode
    Developer --> RequestCodeHelp
    Developer --> ManageProjects
    Developer --> BranchConversation
    Developer --> IntegrateWithTools
    Developer --> ExportConversation
    
    Educator --> Login
    Educator --> CreateProject
    Educator --> ManageProjects
    Educator --> CollaborateOnProject
    Educator --> ViewProjectHistory
    Educator --> GetTutoring
    Educator --> ConfigureSettings
    
    Admin --> ManageUsers
    Admin --> MonitorSystem
    Admin --> ConfigureAI
    Admin --> ViewAnalytics
    
    %% System Interactions
    ReceiveAIResponse --> GroqAPI
    ProcessImage --> GoogleVision
    AnalyzeDocument --> GoogleVision
    SearchWeb --> GoogleSearch
    Login --> Firebase
    ManageProfile --> Firebase
    ViewChatHistory --> Firebase
    CreateProject --> Firebase
    
    %% Include Relationships
    SendMessage -.->|includes| ReceiveAIResponse
    UploadFile -.->|includes| ExtractText
    UploadFile -.->|includes| AnalyzeDocument
    UploadFile -.->|includes| ProcessImage
    GetExplanation -.->|includes| SearchWeb
    RequestCodeHelp -.->|includes| ExplainCode
    StartChat -.->|includes| CreateProject
    
    %% Extend Relationships
    ReceiveAIResponse -.->|extends| SearchWeb
    SendMessage -.->|extends| BranchConversation
    ViewChatHistory -.->|extends| NavigateBranches
    
    %% Styling
    classDef actor fill:#e1f5fe,stroke:#01579b,stroke-width:2px
    classDef usecase fill:#f3e5f5,stroke:#4a148c,stroke-width:1px
    classDef system fill:#fff3e0,stroke:#e65100,stroke-width:2px
    classDef primary fill:#e8f5e8,stroke:#2e7d32,stroke-width:2px
    
    class Student,Developer,Educator,Admin actor
    class GroqAPI,GoogleVision,GoogleSearch,Firebase system
    class Login,StartChat,SendMessage,UploadFile,GetExplanation primary
```

## Detailed Use Case Descriptions

### Primary Use Cases

#### UC-001: Start Learning Session
- **Actor**: Student, Developer, Educator
- **Description**: User initiates a new chat session to begin learning
- **Preconditions**: User is authenticated
- **Main Flow**:
  1. User clicks "New Chat" or navigates to chat interface
  2. System creates new chat session
  3. System displays welcome message and input interface
  4. User can begin asking questions or uploading files

#### UC-002: Multi-Modal Learning
- **Actor**: Student, Developer
- **Description**: User uploads various file types for AI analysis
- **Preconditions**: Active chat session exists
- **Main Flow**:
  1. User selects file upload option
  2. User chooses file (PDF, image, code, document)
  3. System processes file using appropriate service
  4. System extracts relevant content
  5. AI provides explanation and analysis
  6. User can ask follow-up questions

#### UC-003: Conversational Learning
- **Actor**: All Users
- **Description**: User engages in natural language conversation with AI
- **Preconditions**: Active chat session
- **Main Flow**:
  1. User types question or request
  2. System processes input and context
  3. AI generates streaming response
  4. System displays response in real-time
  5. User can continue conversation or branch discussion

#### UC-004: Project-Based Learning
- **Actor**: Developer, Educator
- **Description**: User organizes learning around specific projects
- **Preconditions**: User is authenticated
- **Main Flow**:
  1. User creates new project workspace
  2. System sets up project context
  3. User associates chats with project
  4. System maintains project-specific learning history
  5. User can switch between projects

### Secondary Use Cases

#### UC-005: Code Analysis and Debugging
- **Actor**: Developer
- **Description**: User gets help with code understanding and debugging
- **Preconditions**: Code file uploaded or pasted
- **Main Flow**:
  1. User provides code snippet or file
  2. System analyzes code structure and syntax
  3. AI explains functionality and identifies issues
  4. System provides suggestions and improvements
  5. User can ask specific questions about code

#### UC-006: Document Learning
- **Actor**: Student, Educator
- **Description**: User learns from uploaded documents
- **Preconditions**: Document uploaded successfully
- **Main Flow**:
  1. User uploads PDF, DOCX, or presentation
  2. System extracts text and structure
  3. AI summarizes key concepts
  4. User can ask questions about content
  5. System provides detailed explanations

#### UC-007: Web-Enhanced Learning
- **Actor**: All Users
- **Description**: AI searches web for current information
- **Preconditions**: User asks question requiring current data
- **Main Flow**:
  1. AI determines need for web search
  2. System searches using Google Custom Search
  3. AI incorporates search results into response
  4. User receives comprehensive, up-to-date answer

### Administrative Use Cases

#### UC-008: System Monitoring
- **Actor**: System Admin
- **Description**: Admin monitors system performance and usage
- **Main Flow**:
  1. Admin accesses monitoring dashboard
  2. System displays performance metrics
  3. Admin reviews user activity and system health
  4. Admin can take corrective actions if needed

#### UC-009: User Management
- **Actor**: System Admin
- **Description**: Admin manages user accounts and permissions
- **Main Flow**:
  1. Admin accesses user management interface
  2. Admin can view, edit, or disable user accounts
  3. Admin can adjust user permissions and settings
  4. System logs all administrative actions

## Use Case Relationships

### Include Relationships
- **Send Message** includes **Receive AI Response**
- **Upload File** includes **Extract Text**, **Analyze Document**, **Process Image**
- **Get Explanation** includes **Search Web** (when needed)

### Extend Relationships
- **Receive AI Response** extends **Search Web** (when current information needed)
- **Send Message** extends **Branch Conversation** (when user wants to explore alternatives)
- **View Chat History** extends **Navigate Branches** (when conversation has branches)

### Generalization Relationships
- **Student**, **Developer**, **Educator** are specializations of **User**
- **Analyze Document**, **Process Image**, **Explain Code** are specializations of **Multi-Modal Processing**

## System Boundaries

### Internal System Functions
- Chat management and history
- User authentication and profiles
- Project workspace organization
- File processing and analysis
- Response streaming and UI updates

### External System Dependencies
- **Groq API**: AI model inference and response generation
- **Google Vision API**: Image processing and OCR
- **Google Search API**: Web search capabilities
- **Firebase**: Authentication, database, and file storage

## Non-Functional Requirements Addressed

### Performance
- Real-time streaming responses (< 2 seconds)
- Concurrent user support (100+ simultaneous sessions)
- File processing optimization (< 10 seconds for 50MB files)

### Security
- OAuth authentication flow
- Secure file upload and processing
- Data encryption and privacy protection
- Rate limiting and abuse prevention

### Usability
- Intuitive chat interface
- Mobile-responsive design
- Accessibility compliance (WCAG 2.1 AA)
- Dark/light theme support

This use case diagram provides a comprehensive view of how different users interact with the Granth system and demonstrates the platform's capability to address the AI-powered learning assistant requirements.