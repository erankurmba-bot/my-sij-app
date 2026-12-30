import { useEffect, useState } from 'react'
import '../App.css'

interface HeaderProps {
  t: typeof import('../i18n/translations').translations.en
}

export function Header({ t }: HeaderProps) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <header className="site-header">
      <a className="brand" href="#home" aria-label="SIJ home" onClick={() => setOpen(false)}>
        <img className="brand-logo" src={`${import.meta.env.BASE_URL}sij_logo.jpg`} alt="SIJ" />
      </a>
      <nav className={open ? 'nav-links nav-open' : 'nav-links'} aria-label="Main navigation">
        <a href="#home" onClick={() => setOpen(false)}>{t.navHome}</a>
        <a href="#about" onClick={() => setOpen(false)}>{t.navAbout}</a>
        <a href="#vision-mission" onClick={() => setOpen(false)}>{t.navPurpose}</a>
        <a href="#services" onClick={() => setOpen(false)}>{t.navServices}</a>
        <a href="#work" onClick={() => setOpen(false)}>{t.navWork}</a>
        <a href="#team" onClick={() => setOpen(false)}>Team</a>
        <a href="#contact" onClick={() => setOpen(false)}>{t.navContact}</a>
      </nav>
      <div className="header-actions">
        <button className="menu-button" type="button" aria-label={t.menu} aria-expanded={open} onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
      </div>
    </header>
  )
}
