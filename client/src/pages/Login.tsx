import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react'
import { HourArt } from '../components/HourArt'
import { useToast } from '../components/useToast'
import { cover } from '../lib/intro'
import { reducedMotion } from '../lib/motion'
import { justSignedOut, signIn } from '../lib/session'
import './Login.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

const H1: CSSProperties = { margin: 0, fontSize: 44, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }
const SUB: CSSProperties = { margin: '10px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }

type View = 'signin' | 'reset' | 'sso'

/** Each word rises out of its own line (styles in motion.css). */
const Rise = ({ text }: { text: string }) => (
  <>
    {text.split(' ').map((w, i) => (
      <span key={i}>{i > 0 && ' '}<span className="rw"><span style={{ '--i': i } as CSSProperties}>{w}</span></span></span>
    ))}
  </>
)

/** Full-width submit button; while busy its label gives way to the turning mark. */
const Submit = ({ busy, busyLabel, children }: { busy: boolean; busyLabel: string; children: string }) => (
  <button type="submit" className={'btn solid lg go' + (busy ? ' busy' : '')} aria-disabled={busy}>
    <span className="go-t">{children}</span>
    <span className="go-b" aria-hidden={!busy}><span className="go-m" aria-hidden="true"><i /><i /><i /><i /></span>{busy ? busyLabel : ''}</span>
  </button>
)

export default function Login() {
  const toast = useToast()
  const [view, setView] = useState<View>('signin')
  const [back, setBack] = useState(false)
  // The demo account is filled in, so one click gets you in.
  const [email, setEmail] = useState('jordan@hollowpinehome.com')
  const [pw, setPw] = useState('demo-store')
  const [show, setShow] = useState(false)
  const [caps, setCaps] = useState(false)
  const [keep, setKeep] = useState(true)
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const [dom, setDom] = useState('')
  const [domTried, setDomTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lit, setLit] = useState(false)
  const [beat, setBeat] = useState(0)
  const [left] = useState(justSignedOut)
  const form = useRef<HTMLFormElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    document.title = 'Tillery — Sign in'
    window.scrollTo(0, 0)
    // Fetch the dashboard while they type, so it is ready behind the shutter.
    const t = window.setTimeout(() => { void import('./Overview') }, 1200)
    return () => {
      window.clearTimeout(t)
      window.clearTimeout(timer.current)
    }
  }, [])

  const emailOk = EMAIL_RE.test(email.trim())
  const pwOk = pw.length >= 8
  const emailErr = tried && !emailOk
  const pwErr = tried && !pwOk
  const nErr = (emailOk ? 0 : 1) + (pwOk ? 0 : 1)
  const domOk = /^[a-z0-9-]{2,}$/i.test(dom.trim())
  const emailErrText = email.trim() ? "That doesn't look like an email address." : 'Enter your work email.'

  const go = (v: View) => {
    window.clearTimeout(timer.current)
    setBusy(false)
    setBack(v === 'signin')
    setView(v)
    setTried(false)
    setSent(false)
    setDomTried(false)
  }
  /** Say no: shake the form and go to the field that needs fixing. */
  const refuse = (field: string) => {
    form.current?.querySelector<HTMLInputElement>(`[name="${field}"]`)?.focus()
    if (!reducedMotion()) form.current?.animate({ translate: ['0', '-9px', '7px', '-5px', '3px', '0'] }, { duration: 380, easing: 'ease-out' })
  }
  /** Stand in for the server: look busy for a moment, then carry on. */
  const request = (ms: number, then: () => void) => {
    setBusy(true)
    timer.current = window.setTimeout(then, ms)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (view === 'signin') {
      setTried(true)
      if (!emailOk || !pwOk) return refuse(emailOk ? 'password' : 'email')
      setLit(true)
      request(750, () => void cover('Hi, Jordan', () => signIn(keep), '.app-page'))
    } else if (view === 'reset') {
      setTried(true)
      setSent(false)
      if (!emailOk) return refuse('email')
      request(800, () => { setBusy(false); setSent(true); setTried(false) })
    } else {
      setDomTried(false)
      if (!domOk) { setDomTried(true); return refuse('domain') }
      request(900, () => { setBusy(false); setDomTried(true) })
    }
  }
  const onCaps = (e: KeyboardEvent) => setCaps(e.getModifierState('CapsLock'))
  const type = (set: (v: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value)
    setSent(false)
    setBeat((b) => b + 1)
  }

  return (
    <div className="pg-login">
      <div className="lg-page">
        <main className="lg-main">
          <div className="lg-top">
            <span className="lg-mark" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 26 26" fill="none"><rect x="3" y="3" width="9" height="9" rx="3" fill="var(--on-accent)" /><rect x="14" y="3" width="9" height="9" rx="4.5" fill="var(--on-accent)" /><rect x="3" y="14" width="9" height="9" rx="4.5" fill="var(--on-accent)" /><rect x="14" y="14" width="9" height="9" rx="3" fill="var(--on-accent)" /></svg>
            </span>
            <span style={{ fontSize: 20, fontWeight: 500, letterSpacing: '-0.01em' }}>Tillery</span>
            <span className="chip c-g" style={{ marginLeft: 'auto' }}>Demo account, just sign in</span>
          </div>
          <div className="lg-mid">
            {/* Keyed, so each view slides in from the side it lives on. */}
            <form key={view} ref={form} className={'lg-view' + (back ? ' back' : '')} noValidate onSubmit={submit} onKeyUp={onCaps}>
              {view === 'signin' && (
                <>
                  <div><h1 style={H1}><Rise text="Welcome back" /></h1><p style={SUB}>{left ? "You're signed out. Sign in again any time." : 'Sign in to run Hollow Pine Home.'}</p></div>
                  <label className="fld"><span className="lab">Work email</span><input name="email" className={emailErr ? 'inp bad' : 'inp'} type="email" autoComplete="email" aria-invalid={emailErr} value={email} onChange={type(setEmail)} placeholder="you@yourstore.com" />{emailErr && <span className="err" role="alert">{emailErrText}</span>}</label>
                  <div className="fld">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <label className="lab" htmlFor="pw">Password</label>
                      <button type="button" className="lnk" style={{ padding: 0, fontSize: 14 }} onClick={() => go('reset')}>Forgot password?</button>
                    </div>
                    <span style={{ position: 'relative', display: 'block' }}>
                      <input id="pw" name="password" className={pwErr ? 'inp bad' : 'inp'} type={show ? 'text' : 'password'} autoComplete="current-password" aria-invalid={pwErr} value={pw} onChange={type(setPw)} placeholder="At least 8 characters" style={{ paddingRight: 76 }} />
                      <button type="button" className="lg-show" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
                    </span>
                    {pwErr ? <span className="err" role="alert">{pw ? 'Passwords are at least 8 characters.' : 'Enter your password.'}</span> : caps && <span className="hint rise">Caps Lock is on.</span>}
                  </div>
                  <label className="cbx"><input type="checkbox" checked={keep} onChange={() => setKeep((k) => !k)} />Keep me signed in on this computer for 30 days</label>
                  <Submit busy={busy} busyLabel="Signing in">{tried && nErr > 0 ? 'Try again' : 'Sign in'}</Submit>
                  <div className="lg-or"><span />or<span /></div>
                  <button type="button" className="btn lg" style={{ justifyContent: 'center', width: '100%' }} onClick={() => go('sso')}>Sign in with single sign-on</button>
                  <p className="hint" style={{ margin: 0, textAlign: 'center' }}>No account yet? Ask the store owner to invite you from Settings › Team.</p>
                </>
              )}

              {view === 'reset' && (
                <>
                  <div><h1 style={H1}><Rise text="Reset your password" /></h1><p style={SUB}>We'll email you a link that works for 30 minutes.</p></div>
                  {sent && (
                    <div role="status" className="lg-sent rise">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" pathLength="1" /><path d="M7.8 12.4l2.9 2.9 5.6-6" pathLength="1" /></svg>
                      <span>{'If ' + email.trim() + " has an account, a reset link is on its way. Check spam if it hasn't arrived in 2 minutes."}</span>
                    </div>
                  )}
                  <label className="fld"><span className="lab">Work email</span><input name="email" className={emailErr ? 'inp bad' : 'inp'} type="email" autoComplete="email" aria-invalid={emailErr} value={email} onChange={type(setEmail)} />{emailErr && <span className="err" role="alert">{emailErrText}</span>}</label>
                  <Submit busy={busy} busyLabel="Sending">{sent ? 'Send it again' : 'Send reset link'}</Submit>
                  <button type="button" className="lnk" style={{ alignSelf: 'center' }} onClick={() => go('signin')}>Back to sign in</button>
                </>
              )}

              {view === 'sso' && (
                <>
                  <div><h1 style={H1}><Rise text="Single sign-on" /></h1><p style={SUB}>Enter your company's domain and we'll send you to its sign-in page.</p></div>
                  <label className="fld"><span className="lab">Company domain</span>
                    <span style={{ position: 'relative', display: 'block' }}>
                      <input name="domain" className={domTried && !domOk ? 'inp bad' : 'inp'} autoCapitalize="none" spellCheck={false} aria-invalid={domTried && !domOk} value={dom} onChange={(e) => { type(setDom)({ target: { value: e.target.value.toLowerCase() } }); setDomTried(false) }} placeholder="yourcompany" style={{ paddingRight: 110 }} />
                      <span style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--c-6b6b6b)' }}>.tillery.app</span>
                    </span>
                    <span key={String(domTried)} role={domTried ? 'alert' : undefined} className={(domTried && !domOk ? 'err' : 'hint') + (domTried ? ' rise' : '')}>
                      {domTried ? (domOk ? 'No single sign-on is set up for ' + dom.trim() + '.tillery.app. Ask your admin, or sign in with email.' : 'Use letters, numbers and hyphens only.') : 'Your admin set this up in Settings › Security.'}
                    </span>
                  </label>
                  <Submit busy={busy} busyLabel="Looking it up">Continue</Submit>
                  <button type="button" className="lnk" style={{ alignSelf: 'center' }} onClick={() => go('signin')}>Sign in with email instead</button>
                </>
              )}
            </form>
          </div>
          <div className="lg-foot">
            <span>© 2026 Tillery</span>
            <span style={{ display: 'flex', gap: 18 }}>
              {['Privacy', 'Terms', 'System status: all running'].map((t) => (
                <button key={t} type="button" onClick={() => toast('Not part of this demo')}>{t}</button>
              ))}
            </span>
          </div>
        </main>

        <aside className="lg-aside" aria-label="About Tillery">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="chip" style={{ background: 'var(--c-2a2a2a)', color: 'var(--c-e8e8e8)' }}>For independent shops</span>
            <span className="chip" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}>Holiday mode on</span>
          </div>
          <HourArt beat={beat} lit={lit} />
          <div>
            <h2 className="lg-h2"><Rise text="Orders, stock and campaigns on one calm screen." /></h2>
            <div className="lg-points">
              <div><b>Hour by hour</b><p>See today's orders against last week, and spot a checkout problem in minutes.</p></div>
              <div><b>Stock that warns you</b><p>Products that will run out before more arrives are flagged in time to reorder.</p></div>
              <div><b>Only what needs you</b><p>Normal days stay quiet. Colour only shows up when something needs a decision.</p></div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
