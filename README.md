# Chatbot Application

Technical assignment: a simple chatbot with a React frontend, a Python (FastAPI) backend and Azure OpenAI (GPT-3.5-turbo, deployment `gpt-3`) generating the answers.

## How it works

The browser never talks to Azure directly. The React app sends the question to the Python backend, the backend calls Azure OpenAI and returns the answer:

```
React (localhost:5173)  ->  POST /api/query {"question": ...}
FastAPI (localhost:8000)  ->  Azure OpenAI chat completion (deployment gpt-3)
FastAPI  ->  {"answer": ...}  ->  React renders it in the chat
```

I set it up this way so the API key only exists on the server. If the frontend called Azure directly, the key would be visible to anyone who opens the browser dev tools.

The Vite dev server proxies `/api/*` to port 8000 (see `frontend/vite.config.js`), so the frontend code doesn't contain any backend URL and there are no CORS problems in the browser.

## Project structure

```
backend/
  app.py            the API: /query endpoint + Azure OpenAI call
  requirements.txt
  .env.example      template for the credentials file
frontend/
  src/App.jsx       chat UI, state handled with useState
  src/App.css
  vite.config.js    proxy /api -> localhost:8000
screenshots/        the app running
```

## Setup

You need Python 3.10+ (I used 3.12) and Node.js 18+.

Backend (first terminal):

```
cd backend
python -m venv .venv
.venv\Scripts\activate        (Windows)  /  source .venv/bin/activate  (Mac/Linux)
pip install -r requirements.txt
```

Copy `.env.example` to a file called `.env` in the same folder and fill in the real API key. The other values (endpoint, deployment name `gpt-3`) are already correct. The `.env` file is in `.gitignore` on purpose: the key should never end up in version control.

Then start it:

```
uvicorn app:app --port 8000
```

Frontend (second terminal):

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Testing

- Ask a question: a "Thinking..." bubble appears while the backend is working, then the answer shows up.
- Press Send with an empty input: the backend returns "Please ask a question!" (this check is on the server, so it also works when calling the API directly and it avoids a pointless Azure call).
- The Clear button wipes the conversation.
- The moon/sun button in the header switches between light and dark mode.
- http://localhost:8000/health shows whether the .env was loaded correctly.
- The backend can be tested on its own, without the frontend:

```
curl -X POST http://localhost:8000/query -H "Content-Type: application/json" -d "{\"question\": \"Hello\"}"
```

FastAPI also generates an interactive test page at http://localhost:8000/docs.

## Choices I made

FastAPI instead of Flask, mainly for the automatic request validation (the `Query`/`Answer` models define exactly what goes over the wire) and the free /docs page.

State in React: `input` for the text box, `messages` as one array holding the whole conversation, `loading` for the thinking indicator. Keeping the conversation in a single array makes the Clear button trivial (`setMessages([])`).

Errors from Azure (bad key, quota, network) are caught and returned as a normal chat message instead of a 500, so the UI never breaks and you can see what went wrong.

Dark mode: colors are CSS variables, and a class on `body` switches between the light and dark set. The toggle is the moon/sun button in the header; the initial theme follows the OS preference via `prefers-color-scheme`.

## Known limitation / next step

Each question is sent on its own, so the bot has no memory of earlier messages in the conversation. The fix would be to send the `messages` history along with each request. After that: streaming the answer token by token, and some rate limiting on the endpoint.
