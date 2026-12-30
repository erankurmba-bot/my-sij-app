import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import '../styles/assistant.css'
import { apiUrl } from '../config/api'

type Message = { from: 'bot' | 'user'; text: string; timestamp?: number }
type HistoryRange = 'history' | 'day' | 'week' | 'all'
type LeadStage = 'phoneConsent' | 'phone' | 'email' | 'name' | 'requirement' | 'technology' | 'budget' | 'idle'

const quickPrompts = ['Website development', 'Mobile app', 'AI automation', 'Create project request']
const welcomeMessage = 'Hello! I am SIJ AI. Would you like to share your phone number?'

export function AiAssistant() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([{ from: 'bot', text: welcomeMessage, timestamp: Date.now() }])
  const [historyRange, setHistoryRange] = useState<HistoryRange>('history')
  const [saving, setSaving] = useState(false)
  const [leadStage, setLeadStage] = useState<LeadStage>('phoneConsent')
  const [leadEmail, setLeadEmail] = useState('')
  const [leadPhone, setLeadPhone] = useState('')
  const [leadName, setLeadName] = useState('')
  const [leadTechnology, setLeadTechnology] = useState('')
  const [leadRequirement, setLeadRequirement] = useState('')

  const persistLocalMessages = (nextMessages: Message[]) => {
    localStorage.setItem('sij-ai-history', JSON.stringify(nextMessages))
  }

  const addMessages = (nextMessages: Message[]) => {
    setMessages((current) => {
      const updated = [...current, ...nextMessages.map((message) => ({ ...message, timestamp: Date.now() }))]
      persistLocalMessages(updated)
      return updated
    })
  }

  const saveMessage = async (sender: 'user' | 'bot', text: string) => {
    try {
      await fetch(apiUrl('/api/chat/message'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender, message: text })
      })
    } catch {
      // The current chat remains usable if the database is temporarily unavailable.
    }
  }

  const generateReply = (message: string) => {
    const text = message.toLowerCase()
    if (text.includes('suggest') || text.includes('idea') || text.includes('improve')) {
      return 'Thank you for your suggestion! Please mention the page or feature you would like us to improve.'
    }
    if (text.includes('ai') || text.includes('automation')) {
      return 'We can build AI chatbots, workflow automation, and smart business tools. Which task would you like to automate?'
    }
    if (text.includes('website') || text.includes('web')) {
      return 'We build responsive business websites, web applications, and e-commerce platforms. What features do you need?'
    }
    if (text.includes('mobile') || text.includes('app')) {
      return 'We can create Android, iOS, and cross-platform applications. Which platforms do you need?'
    }
    return 'Thank you. Please share your main goal, required features, and preferred timeline.'
  }

  const saveLead = async (budget: string) => {
    setSaving(true)
    try {
      await fetch(apiUrl('/api/chat/request'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requirement: leadRequirement,
          technology: leadTechnology,
          budget,
          email: leadEmail,
          phone: leadPhone,
          name: leadName
        })
      })
    } catch {
      // Lead saving is handled by the backend; it never changes the chat experience.
    } finally {
      const reply = 'Thank you! Our team will review your project details and contact you shortly.'
      addMessages([{ from: 'bot', text: reply }])
      void saveMessage('bot', reply)
      setLeadStage('idle')
      setLeadEmail('')
      setLeadPhone('')
      setLeadName('')
      setLeadTechnology('')
      setLeadRequirement('')
      setSaving(false)
    }
  }

  const submitMessage = (message: string) => {
    const trimmedMessage = message.trim()
    addMessages([{ from: 'user', text: trimmedMessage }])
    void saveMessage('user', trimmedMessage)

    if (leadStage === 'phoneConsent') {
      const answer = trimmedMessage.toLowerCase()
      if (answer === 'yes' || answer === 'y') {
        setLeadStage('phone')
        const reply = 'Please share your phone number.'
        addMessages([{ from: 'bot', text: reply }])
        void saveMessage('bot', reply)
        return
      }
      if (answer === 'no' || answer === 'n') {
        setLeadPhone('')
        setLeadStage('email')
        const reply = 'Thanks! Now please share your email address.'
        addMessages([{ from: 'bot', text: reply }])
        void saveMessage('bot', reply)
        return
      }
      const reply = 'Please choose Yes or No.'
      addMessages([{ from: 'bot', text: reply }])
      void saveMessage('bot', reply)
      return
    }

    if (leadStage === 'phone') {
      const phone = trimmedMessage.replace(/[\s()-]/g, '')
      if (!/^\+?[0-9]{10,15}$/.test(phone)) {
        const reply = 'Please enter a valid mobile number with 10 to 15 digits.'
        addMessages([{ from: 'bot', text: reply }])
        void saveMessage('bot', reply)
        return
      }
      setLeadPhone(phone)
      setLeadStage('email')
      const reply = 'Thanks! Now please share your email address.'
      addMessages([{ from: 'bot', text: reply }])
      void saveMessage('bot', reply)
      return
    }

    if (leadStage === 'email') {
      const email = trimmedMessage.toLowerCase()
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        const reply = 'Please enter a valid email address.'
        addMessages([{ from: 'bot', text: reply }])
        void saveMessage('bot', reply)
        return
      }
      setLeadEmail(email)
      setLeadStage('name')
      const reply = 'Thanks! Please share your name.'
      addMessages([{ from: 'bot', text: reply }])
      void saveMessage('bot', reply)
      return
    }

    if (leadStage === 'name') {
      setLeadName(message.trim())
      setLeadStage('requirement')
      const reply = 'Thanks! Now tell me what service or project do you need?'
      addMessages([{ from: 'bot', text: reply }])
      void saveMessage('bot', reply)
      return
    }

    if (leadStage === 'requirement') {
      setLeadRequirement(message.trim())
      setLeadStage('technology')
      const reply = 'Which technology would you like to use or do you need recommendations?'
      addMessages([{ from: 'bot', text: reply }])
      void saveMessage('bot', reply)
      return
    }

    if (leadStage === 'technology') {
      setLeadTechnology(message.trim())
      setLeadStage('budget')
      const reply = 'What is your approximate budget for this project?'
      addMessages([{ from: 'bot', text: reply }])
      void saveMessage('bot', reply)
      return
    }

    if (leadStage === 'budget') {
      void saveLead(message.trim())
      return
    }

    const reply = generateReply(message)
    addMessages([{ from: 'bot', text: reply }])
    void saveMessage('bot', reply)
  }

  const startProjectRequest = () => {
    setLeadStage('phoneConsent')
    const reply = 'Would you like to share your phone number?'
    addMessages([{ from: 'bot', text: reply }])
    void saveMessage('bot', reply)
  }

  const clearLocalHistory = () => {
    localStorage.removeItem('sij-ai-history')
    setMessages([{ from: 'bot', text: welcomeMessage }])
    setLeadStage('phoneConsent')
    setLeadEmail('')
    setLeadPhone('')
    setLeadName('')
    setLeadTechnology('')
    setLeadRequirement('')
  }

  const showLocalHistory = (range: HistoryRange) => {
    const savedHistory = localStorage.getItem('sij-ai-history')
    if (!savedHistory) {
      setMessages([{ from: 'bot', text: 'No local chat history is available.' }])
      return
    }

    try {
      const parsed = JSON.parse(savedHistory) as Message[]
      if (Array.isArray(parsed) && parsed.length) {
        const cutoff = range === 'day'
          ? Date.now() - 24 * 60 * 60 * 1000
          : range === 'week'
            ? Date.now() - 7 * 24 * 60 * 60 * 1000
            : 0
        const filtered = range === 'all'
          ? parsed
          : parsed.filter((message) => message.timestamp === undefined || message.timestamp >= cutoff)

        if (filtered.length) {
          setMessages(filtered)
          return
        }
        setMessages([{ from: 'bot', text: range === 'day' ? 'No chat history from the last 1 day.' : 'No chat history from the last 1 week.', timestamp: Date.now() }])
        return
      }
    } catch {
      localStorage.removeItem('sij-ai-history')
    }

    setMessages([{ from: 'bot', text: 'No local chat history is available.' }])
  }

  useEffect(() => {
    if (open) setHistoryRange('history')
  }, [open])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const message = input.trim()
    if (!message || saving) return
    setInput('')
    submitMessage(message)
  }

  const stagePrompts = leadStage === 'phoneConsent'
    ? ['Yes', 'No']
    : leadStage === 'requirement'
      ? ['Website development', 'Mobile app', 'AI automation', 'UI/UX design']
      : leadStage === 'technology'
        ? ['React / Next.js', 'React Native / Flutter', 'WordPress', 'Need recommendation']
        : leadStage === 'budget'
          ? ['Under ₹50,000', '₹50,000–₹1 lakh', '₹1 lakh–₹5 lakh', '₹5 lakh+']
          : leadStage === 'idle'
            ? quickPrompts
            : []

  return (
    <>
      <button className={`ai-agent-button ${open ? 'agent-active' : ''}`} type="button" onClick={() => setOpen(!open)} aria-label="Open SIJ AI assistant">
        <span className="agent-orb"><i /><i /><i /></span><span className="agent-label">Ask SIJ AI</span>
      </button>
      {open && <aside className="ai-agent-panel" aria-label="SIJ AI requirement assistant">
        <div className="agent-header">
          <div className="agent-title"><span className="agent-avatar">AI</span><div><strong>SIJ Assistant</strong><small><i /> Online</small></div></div>
          <div className="agent-header-actions">
            <label className="history-select">
              <span className="sr-only">History range</span>
              <select
                value={historyRange}
                aria-label="History range"
                onChange={(event) => {
                  const range = event.target.value as HistoryRange
                  setHistoryRange(range)
                  showLocalHistory(range)
                }}
              >
                <option value="history" disabled>History</option>
                <option value="day">1 day</option>
                <option value="week">1 week</option>
                <option value="all">All</option>
              </select>
            </label>
            <button type="button" onClick={clearLocalHistory} aria-label="Clear local chat history" title="Clear local history">Clear</button>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">×</button>
          </div>
        </div>
        <div className="agent-messages">{messages.map((message, index) => <div key={index} className={`agent-message ${message.from}`}>{message.text}</div>)}</div>
        {stagePrompts.length > 0 && <div className="agent-prompts">
          {stagePrompts.map((prompt) => (
            <button type="button" disabled={saving} key={prompt} onClick={() => prompt === 'Create project request' ? startProjectRequest() : submitMessage(prompt)}>
              {prompt}
            </button>
          ))}
        </div>}
        <form className="agent-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="agent-message">Tell us your requirement</label>
          <input id="agent-message" value={input} onChange={(event) => setInput(event.target.value)} placeholder={leadStage === 'phoneConsent' ? 'Choose Yes or No...' : leadStage === 'phone' ? 'Enter your phone number...' : leadStage === 'email' ? 'Enter your email...' : leadStage === 'name' ? 'Enter your name...' : leadStage === 'requirement' ? 'Describe what you need...' : leadStage === 'technology' ? 'Enter the technology or ask for recommendations...' : leadStage === 'budget' ? 'Enter your approximate budget...' : 'Describe your requirement...'} />
          <button type="submit" aria-label="Send message" disabled={saving}>↑</button>
        </form>
      </aside>}
    </>
  )
}
