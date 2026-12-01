export type AdminRole =
  | 'super_admin'
  | 'operations_manager'
  | 'studio_operator'
  | 'support_marketing'

export type AdminPermission =
  | 'dashboard:view'
  | 'orders:view'
  | 'orders:advance'
  | 'orders:manage'
  | 'printQueue:view'
  | 'products:view'
  | 'products:write'
  | 'products:delete'
  | 'inquiries:view'
  | 'customers:view'
  | 'geo:manage'
  | 'marketing:manage'
  | 'email:manage'
  | 'audit:view'
  | 'settings:manage'
  | 'languages:manage'
  | 'team:manage'

export interface AdminUser {
  id: string
  name: string
  email: string
  role: AdminRole
  active: boolean
  createdAt: string
  lastLoginAt?: string
}

export interface AdminSession {
  userId: string
  name: string
  email: string
  role: AdminRole
  exp: number
}

export const ROLE_META: Record<
  AdminRole,
  { label: string; short: string; description: string }
> = {
  super_admin: {
    label: 'Super Admin',
    short: 'Owner / CTO',
    description: 'Full access to all console modules, settings, SMTP, audit logs, and team roles.',
  },
  operations_manager: {
    label: 'Operations Manager',
    short: 'Orders & Stock',
    description: 'Manages dashboard telemetry, orders, 3D print queue, catalog stock, and inquiries.',
  },
  studio_operator: {
    label: 'Studio Operator',
    short: '3D Production',
    description: 'Focused on 3D Print Queue, order production stages, and read-only catalog.',
  },
  support_marketing: {
    label: 'Support & Marketing',
    short: 'Care & Growth',
    description: 'Handles client inquiries, customers, coupons, and Geo-IP regional campaigns.',
  },
}

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  super_admin: [
    'dashboard:view',
    'orders:view',
    'orders:advance',
    'orders:manage',
    'printQueue:view',
    'products:view',
    'products:write',
    'products:delete',
    'inquiries:view',
    'customers:view',
    'geo:manage',
    'marketing:manage',
    'email:manage',
    'audit:view',
    'settings:manage',
    'languages:manage',
    'team:manage',
  ],
  operations_manager: [
    'dashboard:view',
    'orders:view',
    'orders:advance',
    'orders:manage',
    'printQueue:view',
    'products:view',
    'products:write',
    'inquiries:view',
    'customers:view',
  ],
  studio_operator: [
    'printQueue:view',
    'orders:view',
    'orders:advance',
    'products:view',
  ],
  support_marketing: [
    'orders:view',
    'inquiries:view',
    'customers:view',
    'geo:manage',
    'marketing:manage',
  ],
}

export function hasPermission(role: AdminRole | undefined, perm: AdminPermission): boolean {
  if (!role) return false
  return ROLE_PERMISSIONS[role]?.includes(perm) ?? false
}

export function getDefaultTabForRole(role: AdminRole): 'dashboard' | 'printQueue' | 'inquiries' {
  if (hasPermission(role, 'dashboard:view')) return 'dashboard'
  if (hasPermission(role, 'printQueue:view')) return 'printQueue'
  return 'inquiries'
}
