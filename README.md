# CycleWell

CycleWell is a full-stack health and menstrual cycle wellness tracking web application designed as an AP college capstone project.

---

## Project Structure Overview

```text
cyclewell/
├── backend/                  # Server-side application (REST API & Database logic)
│   ├── src/
│   │   ├── config/           # Environment variables, database connection, constants
│   │   ├── controllers/      # Request handlers/controllers extracting parameters and invoking services
│   │   ├── middlewares/      # Express middlewares (auth, error handler, validation)
│   │   ├── models/           # Database schemas / entity models
│   │   ├── routes/           # Express API endpoint definitions & route mapping
│   │   ├── services/         # Core business logic separated from HTTP transport
│   │   ├── utils/            # Helper functions, formatters, and utilities
│   │   └── app.js            # Express app configuration & middleware pipeline
│   ├── .env.example          # Sample environment variables for local development
│   └── server.js             # Application entry point (server listener)
│
├── frontend/                 # Client-side single page application
│   ├── public/               # Static assets served as-is (e.g. index.html, favicon)
│   └── src/
│       ├── assets/           # Media files (images, icons, vectors, illustrations)
│       ├── components/       # Reusable UI components (buttons, navbar, modal, cards)
│       ├── context/          # React Context providers for global state (e.g., Auth, Theme)
│       ├── hooks/            # Custom React hooks (e.g., useAuth, useFetch)
│       ├── pages/            # Page-level screen components matching application routes
│       ├── routes/           # Client-side router configuration and protected route guards
│       ├── services/         # Client API integration layer (Axios/fetch client and endpoint calls)
│       ├── styles/           # Global styles, variables, CSS modules, or theme config
│       ├── utils/            # Client utility functions (date formatters, validators)
│       ├── App.jsx           # Root layout and component tree definition
│       └── index.jsx         # Client entry point mounting the React app to the DOM
│
├── .gitignore                # Root gitignore excluding dependencies, logs, and secrets
└── README.md                 # Project documentation and architectural overview
```

---

## Directory & File Descriptions

### Backend (`/backend`)
- **`src/config/`**: Configuration modules, such as database connection initialization (`db.js`) and environment variable validation.
- **`src/controllers/`**: Handles incoming HTTP requests, input validation, and delegates business logic to services, returning HTTP responses.
- **`src/middlewares/`**: Reusable middlewares such as authentication token verification (`auth.middleware.js`) and centralized error handling (`error.middleware.js`).
- **`src/models/`**: Defines data structures and database models (e.g., User, CycleLog, Symptom).
- **`src/routes/`**: Route definitions matching URL endpoints to specific controller actions (e.g., `auth.routes.js`, `cycle.routes.js`).
- **`src/services/`**: Business logic layer decoupled from HTTP request/response objects, keeping controllers clean and code testable.
- **`src/utils/`**: Helper methods, calculation utilities (e.g., period cycle calculators), and response formatters.
- **`src/app.js`**: Express application setup, security headers, CORS, parsing middlewares, and routing mount points.
- **`server.js`**: Starts the HTTP server and handles server-level events (graceful shutdowns, listening port).
- **`.env.example`**: Documents required backend environment variables (PORT, DB_URI, JWT_SECRET).

### Frontend (`/frontend`)
- **`public/`**: Public static resources such as the base `index.html` file, site favicon, and manifest.
- **`src/assets/`**: Static media files (SVG icons, brand imagery, background illustrations).
- **`src/components/`**: Modular, reusable UI components (e.g., `Navbar`, `Button`, `CalendarView`, `CycleCard`).
- **`src/context/`**: Global state management providers using React Context (e.g., `AuthContext`).
- **`src/hooks/`**: Reusable custom hooks encapsulating logic (e.g., `useCycleData`, `useLocalStorage`).
- **`src/pages/`**: Primary view components corresponding to router views (e.g., `Dashboard`, `CycleTracker`, `Login`, `Profile`).
- **`src/routes/`**: Application routing declarations, router setup, and Route Guards (e.g., `ProtectedRoute`).
- **`src/services/`**: HTTP clients and API call functions communicating with the backend.
- **`src/styles/`**: Global stylesheets, design tokens, and CSS resets.
- **`src/utils/`**: Shared helper functions (date parsing, cycle length calculations, form validations).
- **`src/App.jsx`**: Root application component hosting providers and routes.
- **`src/index.jsx`**: Frontend entry point rendering `App` into the DOM.

---

## Getting Started

*(Feature implementation and dependency installation will follow upon approval.)*
