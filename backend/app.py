# Chatbot backend: FastAPI app with one endpoint (/query) that sends the
# user's question to Azure OpenAI (deployment "gpt-3") and returns the answer.
# Config comes from environment variables, see .env.example.

import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from openai import AzureOpenAI
from pydantic import BaseModel

load_dotenv()

ENDPOINT = os.getenv("AZURE_OPENAI_ENDPOINT", "")
API_KEY = os.getenv("AZURE_OPENAI_API_KEY", "")
DEPLOYMENT = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-3")
API_VERSION = os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-15-preview")

app = FastAPI(title="Chatbot API")

# The React dev server runs on another port (5173), so the browser treats it
# as a different origin. Without this the browser blocks the requests.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = AzureOpenAI(
    azure_endpoint=ENDPOINT,
    api_key=API_KEY,
    api_version=API_VERSION,
)


class Query(BaseModel):
    question: str = ""


class Answer(BaseModel):
    answer: str


def ask_azure_openai(question: str) -> str:
    response = client.chat.completions.create(
        model=DEPLOYMENT,  # deployment name on Azure, not the model name
        messages=[
            {"role": "system", "content": "You are a helpful, concise assistant."},
            {"role": "user", "content": question},
        ],
        temperature=0.7,
        max_tokens=500,
    )
    return response.choices[0].message.content


@app.get("/health")
def health():
    # Quick way to check the .env was picked up (never shows the key itself).
    return {
        "status": "ok",
        "endpoint_configured": bool(ENDPOINT),
        "key_configured": bool(API_KEY),
        "deployment": DEPLOYMENT,
    }


@app.post("/query", response_model=Answer)
def query(q: Query):
    question = q.question.strip()

    # Validate on the server (not only in the UI), so an empty
    # question never triggers an Azure call.
    if not question:
        return Answer(answer="Please ask a question!")

    try:
        answer = ask_azure_openai(question)
    except Exception as exc:
        # Show the error as a chat reply instead of a 500, so the UI
        # stays usable and the problem is visible.
        answer = f"Sorry, something went wrong talking to Azure OpenAI: {exc}"

    return Answer(answer=answer)
