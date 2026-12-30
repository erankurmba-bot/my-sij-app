import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import '../styles/contact.css'
import { apiUrl } from '../config/api'

const initialForm = { name: '', email: '', phone: '', company: '', service: '', budget: '', timeline: '', message: '' }

export function ContactForm() {
  const [form, setForm] = useState(initialForm)
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const update = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setStatus('sending')
    try {
      const response = await fetch(apiUrl('/api/contact'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to submit request.')
      setStatus('success')
      setMessage('Thank you! Your request has been received by our team.')
      setForm(initialForm)
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Unable to submit your request.')
    }
  }

  return <div className="contact-page-grid">
    <div className="contact-info-panel"><p className="eyebrow">Contact SIJ</p><h2>Let’s build something remarkable.</h2><p>Share your requirement and our team will respond within one business day.</p>
      <div className="contact-details"><div><span>⌖</span><div><small>Working hours</small><strong>Mon–Sat, 10:00–18:00</strong></div></div></div>
    </div>
    <form className="dynamic-contact-form" onSubmit={submit}>
      <div className="form-row"><label>Full name *<input name="name" value={form.name} onChange={update} required placeholder="Your name" /></label><label>Work email *<input name="email" type="email" value={form.email} onChange={update} required placeholder="name@company.com" /></label></div>
      <div className="form-row"><label>Phone<input name="phone" value={form.phone} onChange={update} placeholder="+91 00000 00000" /></label><label>Company<input name="company" value={form.company} onChange={update} placeholder="Company name" /></label></div>
      <div className="form-row"><label>Service required *<select name="service" value={form.service} onChange={update} required><option value="">Select a service</option><option>Website Development</option><option>Mobile App Development</option><option>AI & Automation</option><option>UI/UX Design</option><option>Cloud & DevOps</option><option>IT Consulting</option></select></label><label>Budget<select name="budget" value={form.budget} onChange={update}><option value="">Select budget range</option><option>Under ₹50,000</option><option>₹50,000–₹1,00,000</option><option>₹1,00,000–₹5,00,000</option><option>₹5,00,000+</option></select></label></div>
      <label>Expected timeline<select name="timeline" value={form.timeline} onChange={update}><option value="">Select timeline</option><option>As soon as possible</option><option>1–2 months</option><option>3–6 months</option><option>Planning phase</option></select></label>
      <label>Project details *<textarea name="message" value={form.message} onChange={update} required rows={5} placeholder="Tell us about your goals, features, and requirements..." /></label>
      {message && <div className={`form-status ${status}`}>{message}</div>}
      <button className="contact-submit" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send project request'} <span>↗</span></button>
    </form>
  </div>
}
