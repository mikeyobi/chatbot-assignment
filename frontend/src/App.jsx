import { useState, useRef, useEffect } from 'react'
import './App.css'

// The Vite dev server proxies /api/* to the FastAPI backend (see vite.config.js),
// so the frontend never needs to know the backend's host/port.
const API_URL = '/api/query'

function App() {
  const [input, setInput] = useState('')            // current text in the box
  const [messages, setMessages] = useState([])      // conversation history
  const [loading, setLoading] = useState(false)     // "Thinking..." indicator
  // Dark mode: start from the OS preference, toggle with the button.
  const [dark, setDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  )
  const chatEndRef = useRef(null)

  // The page background lives on <body>, outside this component,
  // so sync a class onto it whenever the theme changes.
  useEffect(() => {
    document.body.classList.toggle('dark', dark)
  }, [dark])

  // Auto-scroll to the newest message.
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendQuestion = async () => {
    if (loading) return
    const question = input.trim()

    // Empty submits still go to the backend so its
    // "Please ask a question!" check can answer.
    setMessages((prev) => [...prev, { role: 'user', text: question || '(empty)' }])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      })
      if (!res.ok) throw new Error(`Backend returned ${res.status}`)
      const data = await res.json()
      setMessages((prev) => [...prev, { role: 'bot', text: data.answer }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: `Could not reach the backend: ${err.message}` },
      ])
    } finally {
      setLoading(false)
    }
  }

  // Erase the conversation history.
  const clearChat = () => setMessages([])

  const onKeyDown = (e) => {
    if (e.key === 'Enter') sendQuestion()
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>
            Chatbot Assignment <span className="byline">from Mike Obiekwe</span>
          </h1>
          <p className="subtitle">React · FastAPI · Azure OpenAI (gpt-35-turbo)</p>
        </div>
        <button
          className="theme"
          onClick={() => setDark((d) => !d)}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {dark ? '☀️' : '🌙'}
        </button>
      </header>

      <main className="chat-area">
        {messages.length === 0 && !loading && (
          <p className="placeholder">Ask me anything to get started!</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            <span className="who">{m.role === 'user' ? 'You' : 'Bot'}</span>
            <p>{m.text}</p>
          </div>
        ))}
        {/* Loading indicator while waiting for the backend */}
        {loading && (
          <div className="bubble bot thinking">
            <span className="who">Bot</span>
            <p>Thinking…</p>
          </div>
        )}
        <div ref={chatEndRef} />
      </main>

      <footer className="input-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type your question…"
          disabled={loading}
          autoFocus
        />
        <button className="send" onClick={sendQuestion} disabled={loading}>
          Send
        </button>
        <button className="clear" onClick={clearChat} disabled={messages.length === 0}>
          Clear
        </button>
      </footer>
    </div>
  )
}

export default App
