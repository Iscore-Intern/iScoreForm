# iScoreForm Backend

Express.js + MongoDB backend API for the iScoreForm application — a form builder supporting **Questionnaires** and **Prize Draws**.

## Architecture

Modular Monolith with strict 3-layer separation per module:

```
Controller → Service → Repository → MongoDB
```

- **Controller** — HTTP request/response only
- **Service** — business logic, validation rules
- **Repository** — database queries (Mongoose)

## Quick Start (Docker)

```bash
# From the project root (where docker-compose.yml lives)
docker compose up -d

# Backend:  http://localhost:3000
# MongoDB:  mongodb://localhost:27017/iscoreform
```

## Quick Start (Local)

```bash
cd Backend
cp .env.example .env
# Edit .env with your MongoDB URI
npm install
npm run dev
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `MONGODB_URI` | — | MongoDB connection string (required) |
| `CORS_ORIGIN` | `*` | Allowed CORS origin |
| `NODE_ENV` | `development` | Node environment |

## API Endpoints

### Health

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | API status |
| `GET` | `/api/health` | Health check with timestamp |

### Questionnaires

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/questionnaires` | Create a questionnaire |
| `GET` | `/api/questionnaires` | List (paginated, `?page=1&limit=10&status=published`) |
| `GET` | `/api/questionnaires/:id` | Get by ID |
| `PUT` | `/api/questionnaires/:id` | Update |
| `DELETE` | `/api/questionnaires/:id` | Soft-delete (sets status → `closed`) |
| `POST` | `/api/questionnaires/:id/responses` | Submit a response |
| `GET` | `/api/questionnaires/:id/responses` | List responses (paginated) |

### Prize Draws

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/prize-draws` | Create a prize draw |
| `GET` | `/api/prize-draws` | List (paginated, `?page=1&limit=10&status=active`) |
| `GET` | `/api/prize-draws/:id` | Get by ID |
| `PUT` | `/api/prize-draws/:id` | Update |
| `DELETE` | `/api/prize-draws/:id` | Soft-delete (sets status → `closed`) |
| `POST` | `/api/prize-draws/:id/entries` | Enter a prize draw |
| `GET` | `/api/prize-draws/:id/entries` | List entries (paginated) |

## Sample curl Requests

### Create a Questionnaire

```bash
curl -X POST http://localhost:3000/api/questionnaires \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Customer Satisfaction Survey",
    "description": "Help us improve our service",
    "questions": [
      { "text": "How was your experience?", "type": "rating", "options": [] },
      { "text": "What did you like most?", "type": "short", "options": [] },
      { "text": "Any additional feedback?", "type": "long", "options": [] },
      {
        "text": "Would you recommend us?",
        "type": "multipleChoice",
        "options": ["Definitely", "Maybe", "No"]
      }
    ]
  }'
```

### List Questionnaires

```bash
curl http://localhost:3000/api/questionnaires?page=1&limit=5&status=published
```

### Submit a Questionnaire Response

```bash
curl -X POST http://localhost:3000/api/questionnaires/<ID>/responses \
  -H "Content-Type: application/json" \
  -d '{
    "responses": [
      { "question": "How was your experience?", "type": "rating", "answer": 4 },
      { "question": "What did you like most?", "type": "short", "answer": "The fast service" },
      { "question": "Any additional feedback?", "type": "long", "answer": "Keep up the good work!" },
      { "question": "Would you recommend us?", "type": "multipleChoice", "answer": "Definitely" }
    ]
  }'
```

### Create a Prize Draw

```bash
curl -X POST http://localhost:3000/api/prize-draws \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Summer Giveaway",
    "description": "Win exciting prizes this summer!",
    "prizeDetails": "iPhone 15 Pro + AirPods",
    "entryMethod": "automatic",
    "startDate": "2026-08-01",
    "endDate": "2026-09-01"
  }'
```

### Enter a Prize Draw

```bash
curl -X POST http://localhost:3000/api/prize-draws/<ID>/entries \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "consent": true
  }'
```

### Soft-delete a Questionnaire

```bash
curl -X DELETE http://localhost:3000/api/questionnaires/<ID>
```

## Response Format

### Success
```json
{
  "success": true,
  "data": {},
  "message": "string"
}
```

### Paginated
```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 },
  "message": "Success"
}
```

### Error
```json
{
  "success": false,
  "message": "string",
  "errors": ["detail 1", "detail 2"]
}
```

## Project Structure

```
Backend/
  src/
    config/          # env validation, DB connection
    middlewares/      # error handler, validation, async wrapper
    utils/           # ApiError, response helpers
    modules/
      questionnaire/             # CRUD for questionnaires
      questionnaire-response/    # Submit & list responses
      prize-draw/                # CRUD for prize draws
      prize-draw-entry/          # Enter & list entries
    app.js           # Express app setup
    server.js        # Entry point
```