import { useEffect } from 'react'
import './App.css'
import './styles/ai.css'
import './styles/depth.css'
import './styles/immersive-ai.css'
import './styles/neural-motion.css'
import './styles/cinematic.css'
import { Header } from './components/Header'
import { AiAssistant } from './components/AiAssistant'
import { ContactForm } from './components/ContactForm'
import { NeuralMotion } from './components/NeuralMotion'
import { projects, services } from './data/content'
import { apiUrl } from './config/api'
import { teamMembers } from './data/team'
import { translations } from './i18n/translations'

function App() {
  const t = translations.en

  useEffect(() => {
    if (sessionStorage.getItem('sij-visit-recorded')) return

    const recordVisit = async (coordinates?: GeolocationCoordinates) => {
      try {
        await fetch(apiUrl('/api/visit'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            latitude: coordinates?.latitude,
            longitude: coordinates?.longitude,
            page: window.location.pathname
          })
        })
        sessionStorage.setItem('sij-visit-recorded', 'true')
      } catch (error) {
        console.error('Unable to record website visit:', error)
      }
    }

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => void recordVisit(position.coords),
        () => void recordVisit(),
        { maximumAge: 300000, timeout: 5000 }
      )
      return
    }

    void recordVisit()
  }, [])

  useEffect(() => {
    const updateDepth = (event: PointerEvent) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const x = (event.clientX / window.innerWidth - 0.5) * 2
      const y = (event.clientY / window.innerHeight - 0.5) * 2
      document.documentElement.style.setProperty('--pointer-x', x.toFixed(3))
      document.documentElement.style.setProperty('--pointer-y', y.toFixed(3))
      document.documentElement.style.setProperty('--pointer-left', `${event.clientX}px`)
      document.documentElement.style.setProperty('--pointer-top', `${event.clientY}px`)
    }
    window.addEventListener('pointermove', updateDepth, { passive: true })
    return () => window.removeEventListener('pointermove', updateDepth)
  }, [])

  return (
    <div className="app">
      <Header t={t} />
      <main>
        <section className="hero-section" id="home">
          <div className="hero-glow" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow"><span />{t.tagline}</p>
              <h1>{t.heroTitle}</h1>
              <p className="hero-text">{t.heroText}</p>
              <div className="hero-buttons">
                <a className="button button-primary" href="#contact">{t.getStarted}<span>↗</span></a>
                <a className="button button-text" href="#work">{t.viewWork}<span>→</span></a>
              </div>
            </div>
            <div className="hero-visual ai-visual" aria-label="SIJ artificial intelligence robot illustration">
              <NeuralMotion />
              <div className="ai-grid" /><div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="hologram-floor" /><div className="neural-ring neural-ring-one" /><div className="neural-ring neural-ring-two" /><div className="neural-ring neural-ring-three" />
              {Array.from({ length: 12 }, (_, index) => <i key={index} className={`ai-particle particle-${index + 1}`} />)}
              <div className="data-pill data-pill-top"><i /> SIJ INTELLIGENCE <span>ONLINE</span></div>
              <div className="robot-head">
                <div className="robot-antenna"><i /></div><div className="robot-ear robot-ear-left" /><div className="robot-ear robot-ear-right" />
                <div className="robot-face"><div className="robot-scan" /><div className="robot-eyes"><i /><i /></div><div className="robot-mouth"><span /><span /><span /><span /></div></div>
                <div className="robot-neck" />
              </div>
              <div className="neural-node node-one" /><div className="neural-node node-two" /><div className="neural-node node-three" />
              <div className="data-pill data-pill-bottom"><span>98.4%</span> Neural intelligence</div>
            </div>
          </div>
          <div className="container stats-row">
            <div><strong>10+</strong><span>{t.stats[0]}</span></div>
            <div><strong>600+</strong><span>{t.stats[1]}</span></div>
            <div><strong>120+</strong><span>{t.stats[2]}</span></div>
            <div className="trusted">Trusted by growing teams<span>◆ &nbsp; NORTHSTAR &nbsp;◆ &nbsp; ORBIT &nbsp;◆ &nbsp; vertex</span></div>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="container">
            <div className="section-heading split-heading"><div><p className="eyebrow">{t.servicesEyebrow}</p><h2>{t.servicesTitle}</h2></div><p>{t.servicesText}</p></div>
            <div className="service-grid">
              {services.map((service) => <article className="service-card" key={service.titleKey}><div className="service-icon">{service.icon}</div><h3>{service.titleKey}</h3><p>{service.text}</p><a href="#contact" aria-label={`Learn more about ${service.titleKey}`}>↗</a></article>)}
            </div>
          </div>
        </section>

        <section className="section about-section" id="about">
          <div className="container about-grid">
            <div className="about-art"><div className="code-window"><div className="window-bar"><i /><i /><i /></div><code><span>01</span> const future = create();<br/><span>02</span> future.build(<b>"with purpose"</b>);</code></div><div className="about-badge"><strong>10+</strong><span>Years building<br/>digital products</span></div></div>
            <div className="about-copy"><p className="eyebrow">{t.aboutEyebrow}</p><h2>{t.aboutTitle}</h2><p>{t.aboutText}</p><ul>{t.aboutPoints.map((point) => <li key={point}><span>✓</span>{point}</li>)}</ul><a className="button button-dark" href="#contact">{t.getStarted}<span>↗</span></a></div>
          </div>
        </section>

        <section className="section purpose-section" id="vision-mission">
          <div className="container">
            <div className="purpose-heading"><p className="eyebrow">{t.purposeEyebrow}</p></div>
            <div className="purpose-grid">
              <article className="purpose-card vision-card">
                <span className="purpose-number">01</span>
                <div className="purpose-icon" aria-hidden="true">◎</div>
                <h2>{t.visionTitle}</h2>
                <p>{t.visionText}</p>
              </article>
              <article className="purpose-card mission-card">
                <span className="purpose-number">02</span>
                <div className="purpose-icon" aria-hidden="true">⌁</div>
                <h2>{t.missionTitle}</h2>
                <p>{t.missionText}</p>
              </article>
            </div>
          </div>
        </section>

        <section className="section work-section" id="work">
          <div className="container"><div className="section-heading split-heading"><div><p className="eyebrow">{t.workEyebrow}</p><h2>{t.workTitle}</h2></div><p>{t.workText}</p></div>
            <div className="project-grid">{projects.map((project, index) => <article className={`project-card project-${project.color}`} key={project.title}><div className={`project-preview preview-${index + 1}`}><span className="preview-panel" /><span className="preview-phone" /></div><div className="project-meta"><small>{project.label}</small><h3>{project.title}</h3><strong>{project.metric}</strong></div></article>)}</div>
          </div>
        </section>

        <section className="section team-section" id="team">
          <div className="container"><div className="section-heading split-heading"><div><p className="eyebrow">Our people</p><h2>Meet the team building your future</h2></div><p>Designers, engineers and strategists working together to deliver thoughtful digital solutions.</p></div></div>
          <div className="team-marquee"><div className="team-track">
            {[...teamMembers, ...teamMembers].map((member, index) => <article className="team-card" key={`${member.name}-${index}`}><div className="team-photo"><img src={member.image} alt={member.name} loading="lazy" /><span className="team-status">Available</span></div><div className="team-info"><h3>{member.name}</h3><p>{member.role}</p><a href="#contact" aria-label={`Contact ${member.name}`}>↗</a></div></article>)}
          </div></div>
        </section>

        <section className="contact-page-section" id="contact"><div className="container"><ContactForm /></div></section>
      </main>
      <AiAssistant />
      <footer>
        <div className="container footer-inner">
          <a className="brand" href="#home" aria-label="SIJ home"><img className="brand-logo footer-logo" src={`${import.meta.env.BASE_URL}SIJ-logo.jpg`} alt="SIJ" /></a>
          <div className="footer-addresses" aria-label="Our office addresses">
            <address><strong>Aligarh Office</strong><span>19/386, Indra Sadan, Gambhir Pura, Aligarh</span></address>
            <address><strong>Greater Noida Office</strong><span>C1 1201, Panchsheel, Greater Noida, Sector 16B</span></address>
            <address><strong>Scotland Office</strong><span>Scotland</span></address>
          </div>
          <small>© 2027 SIJ. {t.rights}</small>
        </div>
      </footer>
    </div>
  )
}

export default App
