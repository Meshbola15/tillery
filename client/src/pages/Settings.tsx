import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { PageShell } from '../components/PageShell'
import { useToast } from '../components/useToast'
import { ACCENTS, useThemePrefs } from '../lib/theme'
import { setThemePrefsAnimated } from '../lib/themeTransition'
import type { Accent, ThemeMode } from '../lib/theme'
import {
  COURIERS, CURRENCIES, EVENTS, METHODS, REGS, ROLES, SECTIONS, SHIP_SEED, STORE_SEED, TEAM_SEED, WAVE_OPTIONS, ZONES,
} from '../data/pages/settings'
import type { Member, SettingsForm } from '../data/pages/settings'
import './Settings.css'
import { scrollToEl } from '../lib/motion'

const KEY = 'tillery.settings'
const seed = (): SettingsForm => ({
  store: { ...STORE_SEED },
  ship: { ...SHIP_SEED, waves: [...SHIP_SEED.waves] },
  notif: Object.fromEntries(EVENTS.map((e) => [e[0], [e[3], e[4]] as [boolean, boolean]])),
  pay: Object.fromEntries(METHODS.map((m) => [m[0], m[3]])),
  chargeTax: true,
})
const load = (): { form: SettingsForm; team: Member[]; at: string } => {
  const base = seed()
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (v?.form) return { form: { ...base, ...v.form, store: { ...base.store, ...v.form.store }, ship: { ...base.ship, ...v.form.ship } }, team: v.team ?? TEAM_SEED, at: v.at ?? '' }
  } catch { /* ignore bad JSON */ }
  return { form: base, team: TEAM_SEED, at: '' }
}
const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o))
const isNum = (s: string) => s.trim() !== '' && !isNaN(Number(s)) && Number(s) >= 0
const initialsOf = (n: string) => n.replace(/\(.*\)/, '').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

const MODES: [ThemeMode, string, string][] = [
  ['light', 'Light', 'Bright cards on a soft grey page'],
  ['dark', 'Dark', 'Easier on the eyes at night'],
  ['system', 'Match system', 'Follows your device, day and night'],
]

function Mock({ kind }: { kind: 'mk-light' | 'mk-dark' }) {
  return (
    <div className={'mock ' + kind} aria-hidden="true">
      <div className="mk-top"><span className="mk-logo" /><span className="mk-pill" /><span className="mk-pill s" /><span className="mk-pill s" /></div>
      <div className="mk-card">
        <span className="mk-ln w40" />
        <span className="mk-big" />
        <div className="mk-row"><span className="mk-ln w60" /><span className="mk-ln w20" /></div>
        <div className="mk-row hi"><span className="mk-ln w50" /><span className="mk-ln w20" /></div>
        <div className="mk-row"><span className="mk-ln w55" /><span className="mk-ln w20" /></div>
        <span className="mk-btn" />
      </div>
    </div>
  )
}

function Sw({ on, label, set }: { on: boolean; label: string; set: (v: boolean) => void }) {
  return <button type="button" className={on ? 'swt on' : 'swt'} role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} />
}

export default function Settings() {
  const toast = useToast()
  const prefs = useThemePrefs()
  const init = useState(load)[0]
  const [f, setF] = useState<SettingsForm>(() => clone(init.form))
  const [saved, setSaved] = useState<SettingsForm>(() => clone(init.form))
  const [savedAt, setSavedAt] = useState(init.at)
  const [tried, setTried] = useState(false)
  const [team, setTeam] = useState<Member[]>(init.team)
  const [inviting, setInviting] = useState(false)
  const [invEmail, setInvEmail] = useState('')
  const [invRole, setInvRole] = useState(ROLES[1])
  const [invTried, setInvTried] = useState(false)
  const [sec, setSec] = useState('appearance')

  const dirty = JSON.stringify(f) !== JSON.stringify(saved)
  const st = f.store, sh = f.ship
  const nameOk = st.name.trim().length > 1
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(st.email.trim())
  const prefixOk = st.prefix.length <= 3
  const priceOk = isNum(sh.freeOver) && isNum(sh.flat) && isNum(sh.express)
  const valid = nameOk && emailOk && prefixOk && priceOk && /^\d{2}:\d{2}$/.test(sh.cutoff)

  const setStore = (k: keyof SettingsForm['store'], v: string) => setF((c) => ({ ...c, store: { ...c.store, [k]: v } }))
  const setShip = (k: keyof SettingsForm['ship'], v: string) => setF((c) => ({ ...c, ship: { ...c.ship, [k]: v } }))

  const persist = (form: SettingsForm, t: Member[], at: string) => localStorage.setItem(KEY, JSON.stringify({ form, team: t, at }))
  const save = () => {
    setTried(true)
    if (!valid) { toast('Fix the highlighted fields first'); return }
    const d = new Date(2026, 11, 13)
    const at = 'Sunday ' + d.getDate() + ' Dec, ' + new Date().toTimeString().slice(0, 5)
    persist(f, team, at)
    setSaved(clone(f)); setSavedAt(at); setTried(false)
    toast('Saved in this browser only')
  }
  const discard = () => { setF(clone(saved)); setTried(false); toast('Changes discarded') }

  const pick = (mode: ThemeMode) => { if (mode !== prefs.mode) { setThemePrefsAnimated({ mode }); toast('Theme saved in this browser') } }
  const pickAccent = (accent: Accent) => { if (accent !== prefs.accent) { setThemePrefsAnimated({ accent }); toast('Theme saved in this browser') } }

  const invite = () => {
    setInvTried(true)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(invEmail.trim())) return
    if (team.some((m) => m[1].toLowerCase() === invEmail.trim().toLowerCase())) { toast('That person is already on the team'); return }
    const next: Member[] = [...team, [invEmail.trim().split('@')[0], invEmail.trim(), invRole, 'Never', false, 'Pending']]
    setTeam(next); persist(saved, next, savedAt)
    setInviting(false); setInvEmail(''); setInvTried(false)
    toast('Invite added here. No email is sent from this demo')
  }
  const removeMember = (email: string) => {
    const next = team.filter((m) => m[1] !== email)
    setTeam(next); persist(saved, next, savedAt)
    toast('Member removed')
  }

  // keep the section nav in step with scrolling
  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById('sec-' + id)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver((es) => {
      const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (vis) setSec(vis.target.id.slice(4))
    }, { rootMargin: '-120px 0px -60% 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
  const go = (id: string) => {
    setSec(id)
    scrollToEl(document.getElementById('sec-' + id), 'start')
  }

  const accent = ACCENTS.find((a) => a.id === prefs.accent)
  const secHead = (title: string, sub: string) => <div><h2 className="ctitle">{title}</h2><p className="csub">{sub}</p></div>

  return (
    <PageShell scope="pg-settings" title="Settings">
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}>
            <Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link><span aria-hidden="true">/</span><span>Settings</span>
          </div>
          <h1 className="h1"><span className="rw"><span>Settings</span></span></h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>Hollow Pine Home · signed in as Jordan Reyes, Owner</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          {dirty && <span className="tagy">Unsaved changes</span>}
          {!dirty && <span className="hint">{savedAt ? 'Saved ' + savedAt : 'All changes saved'}</span>}
          <button className="btn lg" onClick={discard} disabled={!dirty}>Discard</button>
          <button className="btn solid lg" onClick={save} disabled={!dirty}>Save</button>
        </div>
      </section>

      <div className="set-layout">
        <nav className="set-nav" aria-label="Settings sections">
          <div className="segl">
            {SECTIONS.map(([id, label]) => (
              <button key={id} className={sec === id ? 'segb on' : 'segb'} onClick={() => go(id)} aria-current={sec === id ? 'true' : undefined}>{label}</button>
            ))}
          </div>
        </nav>

        <div className="set-main">
          <div className="card set-sec" id="sec-appearance">
            {secHead('Appearance', 'Applies straight away and is remembered in this browser. No need to save.')}
            <div>
              <span className="lab">Theme</span>
              <div className="themes" role="radiogroup" aria-label="Theme">
                {MODES.map(([id, label, sub]) => (
                  <button key={id} role="radio" aria-checked={prefs.mode === id} className={prefs.mode === id ? 'theme on' : 'theme'} onClick={() => pick(id)}>
                    <span className="mockwrap">
                      {id === 'system' ? (<><Mock kind="mk-light" /><span className="mk-half"><Mock kind="mk-dark" /></span></>) : <Mock kind={id === 'dark' ? 'mk-dark' : 'mk-light'} />}
                    </span>
                    <span className="tname"><span className="radio" aria-hidden="true" />{label}</span>
                    <span className="hint">{sub}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="lab">Accent colour</span>
              <div className="accents" role="radiogroup" aria-label="Accent colour">
                {ACCENTS.map((a) => (
                  <button key={a.id} role="radio" aria-checked={prefs.accent === a.id} className={prefs.accent === a.id ? 'acc on' : 'acc'} onClick={() => pickAccent(a.id)}>
                    <span className="dot" style={{ background: a.swatch }} />{a.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="prevstrip" aria-label="Live preview">
              <span className="plogo"><svg width="22" height="22" viewBox="0 0 26 26" fill="none" aria-hidden="true">
                <rect x="3" y="3" width="9" height="9" rx="3" fill="var(--on-accent)" /><rect x="14" y="3" width="9" height="9" rx="4.5" fill="var(--on-accent)" />
                <rect x="3" y="14" width="9" height="9" rx="4.5" fill="var(--on-accent)" /><rect x="14" y="14" width="9" height="9" rx="3" fill="var(--on-accent)" /></svg></span>
              <span className="ht now">Now</span>
              <table className="t sm pvt"><tbody><tr className="on"><td>#24187 · Maya Okafor</td><td className="tnum" style={{ textAlign: 'right' }}>$128.00</td></tr></tbody></table>
              <button className="btn accb" tabIndex={-1} type="button">Primary action</button>
              <span className="hint pvlab">{accent?.label} · {prefs.mode === 'system' ? 'Match system' : prefs.mode === 'dark' ? 'Dark' : 'Light'}</span>
            </div>
          </div>

          <div className="card set-sec" id="sec-store">
            {secHead('Store', 'How Hollow Pine Home appears on receipts, emails and the dashboard.')}
            <div className="g2">
              <label className="fld"><span className="lab">Store name</span><input className={tried && !nameOk ? 'inp bad' : 'inp'} value={st.name} onChange={(e) => setStore('name', e.target.value)} />{tried && !nameOk && <span className="err">A store needs a name.</span>}</label>
              <label className="fld"><span className="lab">Contact email</span><input className={tried && !emailOk ? 'inp bad' : 'inp'} type="email" value={st.email} onChange={(e) => setStore('email', e.target.value)} />{tried && !emailOk ? <span className="err">Enter a valid email address.</span> : <span className="hint">Customers reply to this address.</span>}</label>
              <label className="fld"><span className="lab">Phone</span><input className="inp tnum" type="tel" value={st.phone} onChange={(e) => setStore('phone', e.target.value)} /></label>
              <label className="fld"><span className="lab">Order ID prefix</span><input className={tried && !prefixOk ? 'inp bad tnum' : 'inp tnum'} value={st.prefix} maxLength={4} onChange={(e) => setStore('prefix', e.target.value)} />{tried && !prefixOk ? <span className="err">Up to 3 characters.</span> : <span className="hint">{'Orders read ' + st.prefix + '24187.'}</span>}</label>
            </div>
            <label className="fld"><span className="lab">Studio address</span><input className="inp" value={st.address} onChange={(e) => setStore('address', e.target.value)} /><span className="hint">Parcels leave from the Portland studio. Shown on invoices and return labels.</span></label>
            <div className="g2">
              <label className="fld"><span className="lab">Currency</span><span className="selw"><select className="inp" value={st.currency} onChange={(e) => setStore('currency', e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></span></label>
              <label className="fld"><span className="lab">Time zone</span><span className="selw"><select className="inp" value={st.tz} onChange={(e) => setStore('tz', e.target.value)}>{ZONES.map((c) => <option key={c}>{c}</option>)}</select></span></label>
              <div className="fld"><span className="lab">Weight unit</span>
                <div className="segl" role="group" aria-label="Weight unit">
                  {(['kg', 'lb'] as const).map((u) => <button key={u} className={st.weight === u ? 'segb on' : 'segb'} aria-pressed={st.weight === u} onClick={() => setF((c) => ({ ...c, store: { ...c.store, weight: u } }))}>{u === 'kg' ? 'Kilograms (kg)' : 'Pounds (lb)'}</button>)}
                </div>
              </div>
            </div>
          </div>

          <div className="card set-sec" id="sec-team">
            <div className="dhead">
              {secHead('Team', team.length + ' people can sign in to this store.')}
              <button className="btn" onClick={() => setInviting((v) => !v)} aria-expanded={inviting}>{inviting ? 'Cancel' : 'Invite member'}</button>
            </div>
            {inviting && (
              <div className="invite">
                <label className="fld"><span className="lab">Email</span><input className={invTried && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(invEmail.trim()) ? 'inp bad' : 'inp'} type="email" placeholder="name@hollowpinehome.com" value={invEmail} onChange={(e) => setInvEmail(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') invite() }} />{invTried && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(invEmail.trim()) && <span className="err">Enter a valid email address.</span>}</label>
                <label className="fld"><span className="lab">Role</span><span className="selw"><select className="inp" value={invRole} onChange={(e) => setInvRole(e.target.value)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></span></label>
                <button className="btn solid lg" onClick={invite}>Add invite</button>
              </div>
            )}
            <div className="scroll">
              <table className="t stk" style={{ minWidth: 700 }}>
                <colgroup><col style={{ width: '34%' }} /><col style={{ width: '18%' }} /><col style={{ width: '17%' }} /><col style={{ width: '15%' }} /><col style={{ width: '16%' }} /></colgroup>
                <thead><tr><th>Member</th><th>Role</th><th>Last active</th><th>2-step</th><th /></tr></thead>
                <tbody>
                  {team.map((m) => (
                    <tr key={m[1]}>
                      <td data-m="w"><span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <span className="av tmav">{initialsOf(m[0])}</span>
                        <span style={{ minWidth: 0 }}><span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m[0]}</span><span className="sub2">{m[1]}</span></span>
                      </span></td>
                      <td data-l="Role">{m[2]}</td>
                      <td data-l="Last active" className="muted">{m[5] === 'Pending' ? <span className="chip c-g">Pending</span> : m[3]}</td>
                      <td data-l="2-step">{m[5] === 'Pending' ? <span className="muted">—</span> : m[4] ? <span className="chip c-gr">On</span> : <span className="chip c-pl">Off</span>}</td>
                      <td data-m="z" style={{ textAlign: 'right' }}>{m[2] === 'Owner' ? <span className="hint">You</span> : <button className="lnk" onClick={() => removeMember(m[1])}>Remove</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <span className="hint">The team list is kept in this browser only. No invitation email leaves the app.</span>
          </div>

          <div className="card set-sec" id="sec-notifications">
            {secHead('Notifications', 'Choose what reaches you and where.')}
            <div className="scroll">
              <table className="t nt fit" style={{ minWidth: 460 }}>
                <colgroup><col /><col style={{ width: 96 }} /><col style={{ width: 96 }} /></colgroup>
                <thead><tr><th>Event</th><th>Email</th><th>Push</th></tr></thead>
                <tbody>
                  {EVENTS.map(([k, label, hint]) => (
                    <tr key={k}>
                      <td style={{ whiteSpace: 'normal' }}><span style={{ display: 'block' }}>{label}</span><span className="hint">{hint}</span></td>
                      {[0, 1].map((i) => (
                        <td key={i}><Sw on={f.notif[k][i]} label={label + ' by ' + (i ? 'push' : 'email')} set={(v) => setF((c) => { const n: [boolean, boolean] = [...c.notif[k]]; n[i] = v; return { ...c, notif: { ...c.notif, [k]: n } } })} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card set-sec" id="sec-shipping">
            {secHead('Shipping', 'Used for delivery promises at checkout and the Orders pick waves.')}
            <div className="g2">
              <label className="fld"><span className="lab">Courier</span><span className="selw"><select className="inp" value={sh.courier} onChange={(e) => setShip('courier', e.target.value)}>{COURIERS.map((c) => <option key={c}>{c}</option>)}</select></span></label>
              <label className="fld"><span className="lab">Courier cut-off</span><input className={tried && !/^\d{2}:\d{2}$/.test(sh.cutoff) ? 'inp bad tnum' : 'inp tnum'} value={sh.cutoff} placeholder="17:00" onChange={(e) => setShip('cutoff', e.target.value)} /><span className="hint">Orders placed after the last pick wave ship next working day.</span></label>
            </div>
            <div className="fld"><span className="lab">Pick waves</span>
              <div className="segl" role="group" aria-label="Pick waves">
                {WAVE_OPTIONS.map((w) => { const on = sh.waves.includes(w); return <button key={w} className={on ? 'segb on' : 'segb'} aria-pressed={on} onClick={() => setF((c) => ({ ...c, ship: { ...c.ship, waves: WAVE_OPTIONS.filter((x) => x === w ? !on : c.ship.waves.includes(x)) } }))}>{w}</button> })}
              </div>
              <span className="hint">Tap to switch a wave on or off.</span>
            </div>
            <div className="g2">
              {([['freeOver', 'Free shipping over', 'Matches the FREESHIP75 code in Marketing.'], ['flat', 'Flat rate', 'Standard delivery under the free threshold.'], ['express', 'Express', '2-day delivery.']] as const).map(([k, lab, hint]) => (
                <label className="fld" key={k}><span className="lab">{lab}</span><span className="pre"><span>$</span><input className={tried && !isNum(sh[k]) ? 'inp bad tnum' : 'inp tnum'} inputMode="decimal" value={sh[k]} onChange={(e) => setShip(k, e.target.value)} /></span>{tried && !isNum(sh[k]) ? <span className="err">Enter an amount of $0 or more.</span> : <span className="hint">{hint}</span>}</label>
              ))}
            </div>
          </div>

          <div className="card set-sec" id="sec-payments">
            {secHead('Payments & taxes', 'What shoppers can pay with, and where you collect sales tax.')}
            <div>
              {METHODS.map(([k, label, hint]) => (
                <div className="row-sw" key={k}><span><span style={{ display: 'block', fontSize: 15 }}>{label}</span><span className="hint">{hint}</span></span><Sw on={f.pay[k]} label={label} set={(v) => setF((c) => ({ ...c, pay: { ...c.pay, [k]: v } }))} /></div>
              ))}
              <div className="row-sw"><span><span style={{ display: 'block', fontSize: 15 }}>Charge sales tax</span><span className="hint">Worked out at checkout from the delivery address.</span></span><Sw on={f.chargeTax} label="Charge sales tax" set={(v) => setF((c) => ({ ...c, chargeTax: v }))} /></div>
            </div>
            <div style={{ opacity: f.chargeTax ? 1 : 0.5 }}>
              <span className="lab">Tax registrations</span>
              <div className="scroll">
                <table className="t sm stk" style={{ minWidth: 620 }}>
                  <thead><tr><th>State</th><th>Registration no.</th><th>Filing</th><th>Since</th><th>Status</th></tr></thead>
                  <tbody>{REGS.map((r) => (
                    <tr key={r[0]}><td data-m="a">{r[0]}</td><td data-m="h" data-l="Registration no." className="tnum">{r[1]}</td><td data-m="h" data-l="Filing">{r[2]}</td><td data-m="h" data-l="Since" className="muted">{r[3]}</td><td data-m="z"><span className={r[4] === 'Active' ? 'chip c-gr' : 'chip c-g'}>{r[4]}</span></td></tr>
                  ))}</tbody>
                </table>
              </div>
              <span className="hint" style={{ display: 'block', marginTop: 10 }}>Oregon has no sales tax, so nothing is collected on orders shipped within the state.</span>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
