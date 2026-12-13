import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import './Login.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
const ORD = [2, 2, 1, 1, 0, 1, 3, 5, 8, 12, 3, 14, 15, 14, 6, 12, 11, 10, 10, 11, 11, 10, 8, 5]

const H1: React.CSSProperties = { margin: 0, fontSize: 44, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }
const SUB: React.CSSProperties = { margin: '10px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }
const FULL: React.CSSProperties = { justifyContent: 'center', width: '100%' }

type View = 'signin' | 'reset' | 'sso'

export default function Login() {
  useEffect(() => {
    document.title = 'Tillery — Sign in'
  }, [])
  const [view, setView] = useState<View>('signin')
  const [email, setEmail] = useState('jordan@hollowpinehome.com')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [keep, setKeep] = useState(true)
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const [dom, setDom] = useState('')
  const [domTried, setDomTried] = useState(false)

  const emailOk = EMAIL_RE.test(email.trim())
  const pwOk = pw.length >= 8
  const emailErr = tried && !emailOk
  const pwErr = tried && !pwOk
  const nErr = (emailOk ? 0 : 1) + (pwOk ? 0 : 1)
  const art = ORD.map((n, h) => {
    const dots: string[] = []
    for (let r = 0; r < 12; r++) {
      const k = 11 - r
      dots.push(h === 14 && k < n ? 'var(--accent)' : h === 10 && k >= n && k < 11 ? '#F0357A' : k < n ? (h < 14 ? 'var(--c-ffffff)' : 'var(--c-4a4a4a)') : 'var(--c-262626)')
    }
    return dots
  })
  const domOk = /^[a-z0-9-]{2,}$/i.test(dom.trim())
  const emailErrText = email.trim() ? "That doesn't look like an email address." : 'Enter your work email.'

  return (
    <div className="pg-login">
      <div style={{ minHeight: '100vh', background: 'var(--c-f2f2f2)', fontFamily: "'Inter Tight', Inter, system-ui, sans-serif", color: 'var(--c-141414)', padding: 'clamp(14px, 2vw, 24px)', display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        <main style={{ flex: '1 1 520px', minHeight: 'calc(100vh - 48px)', background: 'var(--c-ffffff)', borderRadius: 32, display: 'flex', flexDirection: 'column', padding: 'clamp(24px, 4vw, 44px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: 16, background: 'var(--accent)' }} aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 26 26" fill="none"><rect x="3" y="3" width="9" height="9" rx="3" fill="var(--on-accent)" /><rect x="14" y="3" width="9" height="9" rx="4.5" fill="var(--on-accent)" /><rect x="3" y="14" width="9" height="9" rx="4.5" fill="var(--on-accent)" /><rect x="14" y="14" width="9" height="9" rx="3" fill="var(--on-accent)" /></svg>
            </span>
            <span style={{ fontSize: 20, fontWeight: 500, letterSpacing: '-0.01em' }}>Tillery</span>
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>
            <div style={{ width: 'min(420px, 100%)', display: 'flex', flexDirection: 'column', gap: 22 }}>
              {view === 'signin' && (
                <>
                  <div><h1 style={H1}>Welcome back</h1><p style={SUB}>Sign in to run Hollow Pine Home.</p></div>
                  {tried && nErr > 0 && (
                    <div role="alert" style={{ padding: '14px 16px', borderRadius: 16, background: 'var(--c-ffe5ef)', color: 'var(--c-b8154f)', fontSize: 14.5, lineHeight: 1.4 }}>{nErr === 2 ? 'Check the two fields below.' : 'Check the field below.'}</div>
                  )}
                  <label className="fld"><span className="lab">Work email</span><input className={emailErr ? 'inp bad' : 'inp'} type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setSent(false) }} placeholder="you@yourstore.com" />{emailErr && <span className="err">{emailErrText}</span>}</label>
                  <div className="fld">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <label className="lab" htmlFor="pw">Password</label>
                      <button className="lnk" style={{ padding: 0, fontSize: 14 }} onClick={() => { setView('reset'); setTried(false); setSent(false) }}>Forgot password?</button>
                    </div>
                    <span style={{ position: 'relative', display: 'block' }}>
                      <input id="pw" className={pwErr ? 'inp bad' : 'inp'} type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 8 characters" style={{ paddingRight: 76 }} />
                      <button onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', height: 34, padding: '0 12px', border: 0, borderRadius: 999, background: 'var(--c-f1f1f1)', font: 'inherit', fontSize: 13.5, cursor: 'pointer', color: 'var(--c-141414)' }}>{show ? 'Hide' : 'Show'}</button>
                    </span>
                    {pwErr && <span className="err">{pw ? 'Passwords are at least 8 characters.' : 'Enter your password.'}</span>}
                  </div>
                  <label className="cbx"><input type="checkbox" checked={keep} onChange={() => setKeep((k) => !k)} />Keep me signed in on this computer for 30 days</label>
                  {emailOk && pwOk ? (
                    <Link className="btn solid lg" to="/" style={FULL}>Sign in</Link>
                  ) : (
                    <button className="btn solid lg" style={FULL} onClick={() => setTried(true)}>Sign in</button>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--c-6b6b6b)', fontSize: 13.5 }}><span style={{ flex: 1, borderTop: '1px solid var(--c-ececec)' }} />or<span style={{ flex: 1, borderTop: '1px solid var(--c-ececec)' }} /></div>
                  <button className="btn lg" style={FULL} onClick={() => setView('sso')}>Sign in with single sign-on</button>
                  <p className="hint" style={{ margin: 0, textAlign: 'center' }}>No account yet? Ask the store owner to invite you from Settings › Team.</p>
                </>
              )}

              {view === 'reset' && (
                <>
                  <div><h1 style={H1}>Reset your password</h1><p style={SUB}>We'll email you a link that works for 30 minutes.</p></div>
                  {sent && (
                    <div role="status" style={{ padding: 16, borderRadius: 16, background: 'var(--c-e3f5ea)', color: 'var(--c-137a45)', fontSize: 14.5, lineHeight: 1.45 }}>{'If ' + email.trim() + " has an account, a reset link is on its way. Check spam if it hasn't arrived in 2 minutes."}</div>
                  )}
                  <label className="fld"><span className="lab">Work email</span><input className={emailErr ? 'inp bad' : 'inp'} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setSent(false) }} />{emailErr && <span className="err">{emailErrText}</span>}</label>
                  <button className="btn solid lg" style={FULL} onClick={() => { if (!EMAIL_RE.test(email.trim())) { setTried(true); return } setSent(true); setTried(false) }}>{sent ? 'Send it again' : 'Send reset link'}</button>
                  <button className="lnk" style={{ alignSelf: 'center' }} onClick={() => { setView('signin'); setTried(false) }}>Back to sign in</button>
                </>
              )}

              {view === 'sso' && (
                <>
                  <div><h1 style={H1}>Single sign-on</h1><p style={SUB}>Enter your company's domain and we'll send you to its sign-in page.</p></div>
                  <label className="fld"><span className="lab">Company domain</span>
                    <span style={{ position: 'relative', display: 'block' }}>
                      <input className={domTried && !domOk ? 'inp bad' : 'inp'} value={dom} onChange={(e) => { setDom(e.target.value.toLowerCase()); setDomTried(false) }} placeholder="yourcompany" style={{ paddingRight: 150 }} />
                      <span style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--c-6b6b6b)' }}>.tillery.app</span>
                    </span>
                    <span className={domTried ? (domOk ? 'hint' : 'err') : 'hint'}>
                      {domTried ? (domOk ? 'No single sign-on is set up for ' + dom.trim() + '.tillery.app. Ask your admin, or sign in with email.' : 'Use letters, numbers and hyphens only.') : 'Your admin set this up in Settings › Security.'}
                    </span>
                  </label>
                  <button className="btn solid lg" style={FULL} onClick={() => setDomTried(true)}>Continue</button>
                  <button className="lnk" style={{ alignSelf: 'center' }} onClick={() => { setView('signin'); setTried(false) }}>Sign in with email instead</button>
                </>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, fontSize: 13.5, color: 'var(--c-6b6b6b)' }}>
            <span>© 2026 Tillery</span>
            <span style={{ display: 'flex', gap: 18 }}>
              <a href="#privacy" style={{ color: 'var(--c-6b6b6b)' }}>Privacy</a>
              <a href="#terms" style={{ color: 'var(--c-6b6b6b)' }}>Terms</a>
              <a href="#status" style={{ color: 'var(--c-6b6b6b)' }}>System status: all running</a>
            </span>
          </div>
        </main>

        <aside className="lg-aside" style={{ flex: '1 1 520px', minHeight: 'calc(100vh - 48px)', background: 'var(--c-141414)', color: 'var(--c-ffffff)', borderRadius: 32, padding: 'clamp(24px, 4vw, 44px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 36, overflow: 'hidden' }} aria-label="About Tillery">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="chip" style={{ background: 'var(--c-2a2a2a)', color: 'var(--c-e8e8e8)' }}>For independent shops</span>
            <span className="chip" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}>Holiday mode on</span>
          </div>
          <div className="lg-art" style={{ display: 'grid', gridTemplateColumns: 'repeat(24, minmax(0, 1fr))', gap: 'clamp(3px, 0.5vw, 7px)', alignItems: 'end' }} aria-hidden="true">
            {art.map((dots, h) => (
              <span key={h} style={{ display: 'grid', gridTemplateRows: 'repeat(12, 1fr)', gap: 'clamp(3px, 0.5vw, 7px)', justifyItems: 'center' }}>
                {dots.map((d, i) => (
                  <span key={i} style={{ width: '100%', maxWidth: 10, aspectRatio: '1 / 1', borderRadius: '50%', background: d }} />
                ))}
              </span>
            ))}
          </div>
          <div>
            <h2 className="lg-h2" style={{ margin: 0, fontSize: 40, fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.1 }}>Orders, stock and campaigns on one calm screen.</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 20, marginTop: 30 }}>
              <div><div style={{ fontSize: 15 }}>Hour by hour</div><div style={{ fontSize: 14, color: 'var(--c-a8a8a8)', marginTop: 4, lineHeight: 1.45 }}>See today's orders against last week, and spot a checkout problem in minutes.</div></div>
              <div><div style={{ fontSize: 15 }}>Stock that warns you</div><div style={{ fontSize: 14, color: 'var(--c-a8a8a8)', marginTop: 4, lineHeight: 1.45 }}>Products that will run out before more arrives are flagged in time to reorder.</div></div>
              <div><div style={{ fontSize: 15 }}>Only what needs you</div><div style={{ fontSize: 14, color: 'var(--c-a8a8a8)', marginTop: 4, lineHeight: 1.45 }}>Normal days stay quiet. Colour only shows up when something needs a decision.</div></div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
