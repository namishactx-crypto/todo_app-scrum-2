# Software Requirements Specification (SRS)
## Project: Basic Todo Application (FastAPI + React)

### 1. Introduction
This document outlines the requirements for a full-stack Todo Application. The application will feature a modern decoupled architecture using a Python-based backend and a JavaScript-based frontend.

### 2. Functional Requirements

#### 2.1 Task Management
- **FR1: Create Task**: Users shall be able to add tasks with a title and optional description.
- **FR2: Read Tasks**: Users shall be able to view a list of all tasks fetched from the backend.
- **FR3: Update Task**: Users shall be able to edit task content.
- **FR4: Delete Task**: Users shall be able to remove tasks permanently.
- **FR5: Toggle Status**: Users shall be able to mark tasks as completed or pending.

#### 2.2 Data Persistence
- **FR6: Persistent Storage**: All tasks must be stored in a database (SQLAlchemy/SQLite) so they are available across different sessions and devices.

### 3. Technical Stack

#### 3.1 Backend
- **Framework**: **FastAPI** (Python 3.9+)
- **Database**: **SQLite** (for development) or PostgreSQL.
- **ORM**: **SQLAlchemy** or **SQLModel** for database interactions.
- **API Style**: RESTful API with JSON exchange.
- **Documentation**: Automatic Swagger/OpenAPI documentation (accessible via `/docs`).

#### 3.2 Frontend
- **Library**: **React.js** (Functional components with Hooks).
- **State Management**: React `useState` and `useEffect` (or Redux/Zustand if scaled).
- **HTTP Client**: **Axios** or Fetch API to communicate with the FastAPI backend.
- **Styling**: Tailwind CSS or CSS Modules for a modern look.

### 4. Non-Functional Requirements

#### 4.1 Performance
- API response time for basic CRUD operations should be under 100ms.
- The frontend should implement "Optimistic UI" updates for a snappier feel.

#### 4.2 Scalability
- The backend should be stateless to allow for horizontal scaling.
- CORS (Cross-Origin Resource Sharing) must be configured in FastAPI to allow requests from the React frontend.

### 5. API Endpoints (Planned)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/tasks` | Retrieve all tasks |
| POST | `/tasks` | Create a new task |
| PUT | `/tasks/{id}` | Update an existing task |
| DELETE | `/tasks/{id}` | Delete a task |

---
*Last Updated: May 2026*
