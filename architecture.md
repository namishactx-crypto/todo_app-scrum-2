# Architecture: Basic Todo Application

## Overview

The application uses a **decoupled client-server architecture**. A Python FastAPI backend exposes a RESTful JSON API backed by a SQLite database via SQLAlchemy ORM. A vanilla-JS frontend communicates with that API over HTTP, applying **optimistic UI updates** to minimize perceived latency.

---

## Component Breakdown

### Backend (FastAPI)

| Component | Responsibility |
|-----------|---------------|
| `main.py` | App factory, CORS middleware, router registration |
| `routers/tasks.py` | Route handlers for `/tasks` and `/tasks/{id}` |
| `models.py` | SQLAlchemy `Task` model (`id`, `title`, `description`, `completed`, `created_at`) |
| `schemas.py` | Pydantic `TaskCreate`, `TaskUpdate`, `TaskOut` schemas for request/response validation |
| `database.py` | SQLite engine, `SessionLocal`, `get_db` dependency |

### Frontend (Vanilla JS)

| Component | Responsibility |
|-----------|---------------|
| `index.html` | App shell, add-task form, filter controls, task list, edit modal |
| `style.css` | Design tokens (CSS variables), layout, task cards, modal, responsive breakpoints |
| `app.js` | State management, API layer, optimistic-update CRUD handlers, DOM rendering |

---

## System Architecture Diagram

```mermaid
graph TD
    subgraph Browser["Browser (Vanilla JS)"]
        UI["UI Layer\n(index.html + style.css)"]
        STATE["State\n(tasks[], currentFilter)"]
        API_CLIENT["API Client\n(apiFetch / Fetch API)"]
        UI --> STATE
        STATE --> UI
        STATE --> API_CLIENT
    end

    subgraph Backend["Backend (FastAPI / Python)"]
        ROUTER["Routers\n/tasks  /tasks/:id"]
        SCHEMA["Pydantic Schemas\nValidation & Serialisation"]
        ORM["SQLAlchemy ORM\nTask Model"]
        DB[(SQLite Database)]
        ROUTER --> SCHEMA
        SCHEMA --> ORM
        ORM --> DB
        DB --> ORM
        ORM --> SCHEMA
        SCHEMA --> ROUTER
    end

    API_CLIENT -- "HTTP JSON\nGET POST PUT DELETE" --> ROUTER
    ROUTER -- "JSON Response" --> API_CLIENT
```

---

## API Sequence: Create Task (Optimistic UI)

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend (JS)
    participant BE as FastAPI Backend
    participant DB as SQLite

    U->>FE: Submit "Add Task" form
    FE->>FE: Insert optimistic task (temp id) into state
    FE->>FE: Re-render task list immediately
    FE->>BE: POST /tasks {title, description}
    BE->>DB: INSERT INTO tasks ...
    DB-->>BE: Saved row
    BE-->>FE: 201 Created {id, title, description, completed, created_at}
    FE->>FE: Replace temp task with real task in state
    FE->>FE: Re-render task list
```

---

## API Sequence: Toggle / Update / Delete (Optimistic UI)

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend (JS)
    participant BE as FastAPI Backend
    participant DB as SQLite

    U->>FE: Click checkbox / Edit / Delete
    FE->>FE: Snapshot current state
    FE->>FE: Apply change optimistically
    FE->>FE: Re-render immediately
    FE->>BE: PUT /tasks/{id}  OR  DELETE /tasks/{id}
    BE->>DB: UPDATE / DELETE
    DB-->>BE: OK
    BE-->>FE: 200 OK  OR  204 No Content

    alt API error
        BE-->>FE: 4xx / 5xx
        FE->>FE: Restore snapshot state
        FE->>FE: Re-render + show error banner
    end
```

---

## Data Flow

```mermaid
flowchart LR
    A([User Action]) --> B{Optimistic\nUpdate}
    B -->|Apply locally| C[State Array]
    C --> D[DOM Re-render]
    B --> E[API Request]
    E -->|Success| F[Merge real\nserver data]
    F --> C
    E -->|Failure| G[Restore snapshot]
    G --> C
    G --> H[Show error banner]
```

---

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Optimistic UI | All mutations update local state before the network round-trip so the UI feels instant |
| Stateless backend | No server-side session state; CORS enabled for `http://localhost:3000` (or any origin in dev) to support hot-reload dev servers |
| SQLite in dev | Zero-config persistence; swap the `DATABASE_URL` env var to upgrade to PostgreSQL in production |
| Vanilla JS | Avoids a build pipeline while fully satisfying the CRUD and Optimistic-UI requirements |
| Pydantic schemas | Separate `Create`, `Update`, and `Out` schemas keep the API contract explicit and prevent mass-assignment bugs |
