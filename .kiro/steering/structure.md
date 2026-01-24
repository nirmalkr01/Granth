# Project Structure & Organization

## Repository Layout
```
granth/
├── frontend/          # Next.js React application
├── backend/           # FastAPI Python application
├── .kiro/            # Kiro configuration and specs
└── docs/             # Project documentation
```

## Frontend Structure (`/frontend`)
```
frontend/
├── app/              # Next.js App Router pages
│   ├── chat/         # Chat interface pages
│   ├── project/      # Project management pages
│   ├── layout.tsx    # Root layout with providers
│   ├── page.tsx      # Landing page
│   └── globals.css   # Global styles
├── components/       # Reusable React components
│   ├── ChatArea.tsx
│   ├── InputBox.tsx
│   ├── Header.tsx
│   └── providers.tsx # Theme and context providers
├── public/           # Static assets
└── types.d.ts        # TypeScript type definitions
```

## Backend Structure (`/backend`)
```
backend/
├── app/
│   ├── routers/      # FastAPI route handlers
│   ├── services/     # Business logic services
│   │   ├── search_tool.py
│   │   └── vision_analyzer.py
│   ├── utils/        # Utility functions
│   ├── config.py     # Configuration and setup
│   └── main.py       # FastAPI application entry
├── requirements.txt  # Python dependencies
└── *.json           # Service account credentials
```

## Key Conventions

### File Naming
- **Frontend**: PascalCase for components (`ChatArea.tsx`)
- **Backend**: snake_case for Python files (`search_tool.py`)
- **Pages**: kebab-case for routes (`/chat/[chatId]`)

### Component Organization
- **Pages**: In `app/` directory following Next.js App Router
- **Components**: Reusable UI components in `components/`
- **Services**: Business logic separated from API routes
- **Types**: Centralized in `types.d.ts`

### API Structure
- **Routes**: Organized by feature in `routers/`
- **Prefix**: All API routes use `/api` prefix
- **Services**: Business logic extracted to `services/`
- **Config**: Centralized configuration in `config.py`

### Authentication Flow
- **Frontend**: Firebase Auth with Google OAuth
- **Backend**: Firebase Admin SDK for token verification
- **Session**: Cookie-based session management
- **Routes**: Protected routes use middleware

### State Management
- **Themes**: next-themes for dark/light mode
- **Auth**: Firebase Auth state
- **Chat**: Local component state with API integration
- **Projects**: Firebase Firestore for persistence

### Styling Conventions
- **Framework**: Tailwind CSS with utility classes
- **Themes**: CSS variables for dark/light mode
- **Typography**: Tailwind typography plugin for content
- **Fonts**: Geist Sans/Mono + Inter fonts

### Code Quality
- **TypeScript**: Strict mode enabled
- **ESLint**: Next.js recommended configuration
- **Formatting**: Consistent code style enforcement
- **Imports**: Absolute imports with `@/` alias for components