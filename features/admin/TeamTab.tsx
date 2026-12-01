'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, Shield, Trash2, UserCheck, UserX } from 'lucide-react'
import { useUI } from '../../store/ui'
import { ROLE_META, type AdminRole, type AdminUser } from '../../lib/rbac'
import { ObsidianSelect } from '../../components/ui/ObsidianSelect'

const ROLES: AdminRole[] = [
  'super_admin',
  'operations_manager',
  'studio_operator',
  'support_marketing',
]

export function TeamTab({ onAction }: { onAction?: (msg: string) => void }) {
  const { pushToast } = useUI()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<AdminRole>('operations_manager')
  const [passcode, setPasscode] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/users', { cache: 'no-store' })
      const data = (await res.json()) as { ok?: boolean; users?: AdminUser[] }
      if (data.ok && Array.isArray(data.users)) {
        setUsers(data.users)
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || passcode.trim().length < 4) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          role,
          passcode: passcode.trim(),
        }),
      })
      const data = (await res.json()) as { ok?: boolean; user?: AdminUser; error?: string }
      if (!data.ok || !data.user) {
        pushToast({ kind: 'error', title: data.error || 'Could not create staff' })
        return
      }
      setUsers((prev) => [data.user!, ...prev])
      pushToast({ kind: 'success', title: 'Staff account created', desc: data.user.email })
      onAction?.(`Added staff ${data.user.name} (${data.user.role})`)
      setName('')
      setEmail('')
      setPasscode('')
    } finally {
      setSubmitting(false)
    }
  }

  const updateRole = async (u: AdminUser, nextRole: AdminRole) => {
    setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role: nextRole } : x)))
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, role: nextRole }),
    })
    pushToast({ kind: 'success', title: 'Role updated', desc: `${u.name} → ${ROLE_META[nextRole].label}` })
    onAction?.(`Updated role for ${u.name} to ${nextRole}`)
  }

  const toggleActive = async (u: AdminUser) => {
    const next = !u.active
    setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, active: next } : x)))
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, active: next }),
    })
    pushToast({ kind: 'info', title: next ? 'Account activated' : 'Account suspended', desc: u.name })
    onAction?.(`${next ? 'Activated' : 'Suspended'} staff ${u.name}`)
  }

  const removeStaff = async (u: AdminUser) => {
    setUsers((prev) => prev.filter((x) => x.id !== u.id))
    await fetch(`/api/admin/users?id=${encodeURIComponent(u.id)}`, { method: 'DELETE' })
    pushToast({ kind: 'info', title: 'Staff removed', desc: u.email })
    onAction?.(`Removed staff ${u.name}`)
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
          Governance · RBAC Access Control
        </p>
        <h1 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">
          Team &amp; Role Permissions
        </h1>
        <p className="text-xs text-[#8E8880] mt-1">
          Assign scoped access for Operations, 3D Studio Operators, and Client Care &amp; Growth
        </p>
      </div>

      {/* Role Legend */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ROLES.map((r) => (
          <div
            key={r}
            className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#F2EFE9]">{ROLE_META[r].label}</span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-[#C6A87C]">
                {ROLE_META[r].short}
              </span>
            </div>
            <p className="text-[11px] text-[#8E8880] leading-relaxed">{ROLE_META[r].description}</p>
          </div>
        ))}
      </div>

      {/* Add Staff Form */}
      <form
        onSubmit={createStaff}
        className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="label">Full Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tariqul Islam"
            className="input"
            required
          />
        </div>
        <div>
          <label className="label">Staff Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@taiomei.com"
            className="input"
            required
          />
        </div>
        <div>
          <label className="label">Role</label>
          <ObsidianSelect
            value={ROLE_META[role].label}
            onChange={(label) => {
              const found = ROLES.find((r) => ROLE_META[r].label === label)
              if (found) setRole(found)
            }}
            options={ROLES.map((r) => ROLE_META[r].label)}
          />
        </div>
        <div>
          <label className="label">Passcode (4+ chars)</label>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="••••••"
            minLength={4}
            className="input"
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary btn-sm h-[42px] text-xs cursor-pointer disabled:opacity-50"
        >
          <Plus size={14} /> Add Staff
        </button>
      </form>

      {/* Staff List */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
          <span className="text-xs font-medium text-[#F2EFE9] flex items-center gap-2">
            <Shield size={14} className="text-[#C6A87C]" /> Active Staff Accounts
          </span>
          <span className="font-mono text-[10px] text-[#8E8880]">{users.length} members</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#8E8880]">Loading team accounts...</div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#8E8880]">
            No individual staff accounts yet. Master passcode login remains active as Super Admin.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#F2EFE9]">{u.name}</span>
                    {!u.active && (
                      <span className="rounded-full bg-[#E03E36]/15 px-2 py-0.5 font-mono text-[9px] uppercase text-[#E03E36]">
                        Suspended
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#8E8880]">
                    {u.email}
                    {u.lastLoginAt
                      ? ` · Last login ${new Date(u.lastLoginAt).toLocaleDateString()}`
                      : ' · Never logged in'}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="w-44">
                    <ObsidianSelect
                      value={ROLE_META[u.role].label}
                      onChange={(label) => {
                        const found = ROLES.find((r) => ROLE_META[r].label === label)
                        if (found) updateRole(u, found)
                      }}
                      options={ROLES.map((r) => ROLE_META[r].label)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className={`h-8 px-2.5 rounded-lg border text-[11px] inline-flex items-center gap-1 cursor-pointer transition ${
                      u.active
                        ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
                        : 'border-white/10 bg-white/[0.03] text-[#8E8880]'
                    }`}
                  >
                    {u.active ? <UserCheck size={13} /> : <UserX size={13} />}
                    {u.active ? 'Active' : 'Suspended'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStaff(u)}
                    className="h-8 w-8 rounded-lg border border-white/10 grid place-items-center text-[#8E8880] hover:text-[#E03E36] hover:border-[#E03E36]/40 cursor-pointer transition"
                    title="Delete staff"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
