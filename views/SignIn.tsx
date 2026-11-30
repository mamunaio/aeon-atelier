'use client'

import { useState, useEffect } from 'react'
import { useNavigate, Link } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Phone,
  Mail,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Truck,
  Wand2,
  Heart,
  SlidersHorizontal,
} from 'lucide-react'
import { useAuth } from '../store/auth'
import { useUI } from '../store/ui'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'

type Tab = 'phone' | 'email'

export default function SignIn() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { user, startOtp, verifyOtp, loginEmail, pendingOtp } = useAuth()
  const { pushToast } = useUI()

  const [tab, setTab] = useState<Tab>('phone')
  const [phase, setPhase] = useState<'enter' | 'otp'>('enter')
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) navigate('/account', { replace: true })
  }, [user, navigate])

  useHead({
    title: `${t('account.signInTitle')} — TaioMei`,
    description: t('account.signInSub'),
    path: '/account/signin',
  })

  const sendOtp = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (phone.trim().length < 6) {
      setError('Please enter a valid phone number.')
      return
    }
    startOtp(phone)
    setPhase('otp')
  }

  const verify = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (verifyOtp(code, { name: name || 'TaioMei Member', phone, email })) {
      pushToast({
        kind: 'success',
        title: `${t('account.welcome')}!`,
        desc: name || 'TaioMei Member',
      })
      navigate('/account')
    } else {
      setError('Incorrect code. Try again.')
    }
  }

  const emailSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.includes('@')) {
      setError('Please enter a valid email.')
      return
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.')
      return
    }
    loginEmail(email, password, emailMode === 'register' ? name : undefined)
    pushToast({ kind: 'success', title: `${t('account.welcome')}!` })
    navigate('/account')
  }

  const perks = [
    { icon: Truck, text: 'Real-time order tracking across 8 dispatch stages' },
    { icon: Wand2, text: 'Save & reorder bespoke 3D studio designs' },
    { icon: Heart, text: 'Sync your wishlist & saved pieces everywhere' },
    { icon: SlidersHorizontal, text: 'Personal style dossier & tailored edits' },
  ]

  return (
    <div className="container-max section-pad">
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center max-w-5xl mx-auto">
        {/* Left: Atelier Membership */}
        <div className="hidden lg:block lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
            TaioMei Private Archive
          </div>

          <h2 className="font-display text-4xl xl:text-5xl font-medium tracking-tight leading-[0.98] text-[#F2EFE9]">
            Join the future{' '}
            <span className="block font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C] mt-1">
              of bespoke fashion.
            </span>
          </h2>

          <p className="text-sm text-[#9E988E] leading-relaxed max-w-md">
            Access your TaioMei client profile to track shipments, manage custom garment specs, and
            unlock private capsule drops.
          </p>

          <ul className="space-y-3 pt-2">
            {perks.map((p) => (
              <li key={p.text} className="flex items-center gap-3.5 text-sm text-[#C8C2B8]">
                <div className="h-9 w-9 rounded-xl border border-white/10 bg-[#0b0b0f] grid place-items-center shrink-0">
                  <p.icon size={15} className="text-[#C6A87C]" />
                </div>
                <span>{p.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Obsidian Auth Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 sm:p-8 lg:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <div className="text-center mb-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C6A87C]">
                Client Access
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9] mt-1">
                {t('account.signInTitle')}
              </h1>
              <p className="text-[#9E988E] text-xs sm:text-sm mt-1">{t('account.signInSub')}</p>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl border border-white/10 bg-[#121216] mb-6">
              {(['phone', 'email'] as Tab[]).map((tb) => {
                const active = tab === tb
                return (
                  <button
                    key={tb}
                    type="button"
                    onClick={() => {
                      setTab(tb)
                      setPhase('enter')
                      setError('')
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#F2EFE9] text-[#09090B] font-semibold'
                        : 'text-[#9E988E] hover:text-[#F2EFE9]'
                    }`}
                  >
                    {tb === 'phone' ? <Phone size={14} /> : <Mail size={14} />}
                    {tb === 'phone' ? t('checkout.phone') : t('checkout.email')}
                  </button>
                )
              })}
            </div>

            <AnimatePresence mode="wait">
              {tab === 'phone' ? (
                phase === 'enter' ? (
                  <motion.form
                    key="phone-enter"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={sendOtp}
                    className="space-y-4"
                  >
                    <div>
                      <label className="label">
                        {t('checkout.name')}{' '}
                        <span className="text-[#6E6860] normal-case">({t('misc.optional')})</span>
                      </label>
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="input"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="label">{t('checkout.phone')}</label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="input"
                        placeholder="+60 12-345 6789"
                        inputMode="tel"
                        required
                      />
                    </div>
                    {error && <p className="text-xs text-[#E03E36]">{error}</p>}
                    <button type="submit" className="btn-primary w-full text-xs cursor-pointer">
                      {t('account.sendOtp')} <ArrowRight size={14} />
                    </button>
                  </motion.form>
                ) : (
                  <motion.form
                    key="phone-otp"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={verify}
                    className="space-y-4 text-center"
                  >
                    <p className="text-sm text-[#9E988E]">{t('checkout.otpSub', { phone })}</p>
                    {pendingOtp && (
                      <p className="text-xs text-[#C6A87C]">
                        Demo code:{' '}
                        <span className="font-mono font-semibold tracking-widest text-[#F2EFE9]">
                          {pendingOtp}
                        </span>
                      </p>
                    )}
                    <input
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      inputMode="numeric"
                      placeholder="••••••"
                      className="input text-center text-2xl tracking-[0.5em] font-mono"
                    />
                    {error && <p className="text-xs text-[#E03E36]">{error}</p>}
                    <button
                      type="submit"
                      disabled={code.length < 6}
                      className="btn-primary w-full text-xs cursor-pointer"
                    >
                      <ShieldCheck size={14} /> {t('checkout.otpVerify')}
                    </button>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPhase('enter')
                          setError('')
                        }}
                        className="text-[#9E988E] hover:text-[#F2EFE9] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowLeft size={12} /> {t('action.back')}
                      </button>
                      <button
                        type="button"
                        onClick={() => startOtp(phone)}
                        className="text-[#C6A87C] hover:text-[#F2EFE9] cursor-pointer"
                      >
                        {t('checkout.otpResend')}
                      </button>
                    </div>
                  </motion.form>
                )
              ) : (
                <motion.form
                  key="email"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={emailSubmit}
                  className="space-y-4"
                >
                  {emailMode === 'register' && (
                    <div>
                      <label className="label">{t('checkout.name')}</label>
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="input"
                        placeholder="Your name"
                        required
                      />
                    </div>
                  )}
                  <div>
                    <label className="label">{t('checkout.email')}</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input"
                      placeholder="you@email.com"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">{t('account.password')}</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  {error && <p className="text-xs text-[#E03E36]">{error}</p>}
                  <button type="submit" className="btn-primary w-full text-xs cursor-pointer">
                    {emailMode === 'register' ? t('action.register') : t('action.signIn')}{' '}
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode(emailMode === 'login' ? 'register' : 'login')
                      setError('')
                    }}
                    className="w-full text-center text-xs text-[#C6A87C] hover:text-[#F2EFE9] transition cursor-pointer"
                  >
                    {emailMode === 'login' ? t('account.createOne') : t('account.haveAccount')}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="mt-6 pt-5 border-t border-white/10 text-center space-y-2.5">
              <p className="text-xs text-[#9E988E]">
                New to TaioMei?{' '}
                <Link
                  to="/signup"
                  className="font-medium text-[#C6A87C] hover:text-[#F2EFE9] transition"
                >
                  Create an account →
                </Link>
              </p>
              <p className="text-xs text-[#9E988E] flex items-center justify-center gap-1.5">
                <ShieldCheck size={13} className="text-emerald-400" />
                Your details are encrypted &amp; never shared.
              </p>
              <Link
                to="/"
                className="text-xs text-[#9E988E] hover:text-[#F2EFE9] inline-block transition"
              >
                ← {t('checkout.continueShopping')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
