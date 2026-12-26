import { describe, expect, it } from 'vitest'
import { DEMO_ACCOUNTS } from './demoAccounts'
import { can, type Permission } from './permissions'
import { safeRedirectPath } from './redirect'
import { ROLES } from './types'

describe('can', () => {
  const allPermissions: Permission[] = [
    'board:create',
    'board:delete',
    'task:write',
    'team:view',
    'team:manage',
  ]

  it('el admin puede todo', () => {
    expect(allPermissions.every((permission) => can('admin', permission))).toBe(true)
  })

  it('el miembro crea tableros y edita tarjetas, pero no administra', () => {
    expect(can('member', 'board:create')).toBe(true)
    expect(can('member', 'task:write')).toBe(true)
    expect(can('member', 'board:delete')).toBe(false)
    expect(can('member', 'team:view')).toBe(false)
  })

  it('el visor solo lee y un rol ausente no puede nada', () => {
    expect(allPermissions.some((permission) => can('viewer', permission))).toBe(false)
    expect(allPermissions.some((permission) => can(null, permission))).toBe(false)
    expect(can(undefined, 'task:write')).toBe(false)
  })
})

describe('safeRedirectPath', () => {
  it('acepta rutas internas con query y hash', () => {
    expect(safeRedirectPath('/boards/b_1?q=algo#x')).toBe('/boards/b_1?q=algo#x')
  })

  it.each([
    ['//sitio-malo.com'],
    ['/\\sitio-malo.com'],
    ['https://sitio-malo.com'],
    ['javascript:alert(1)'],
    ['boards'],
    ['/boards\n/otra'],
    [undefined],
    [null],
    [42],
  ])('rechaza %j y usa el fallback', (value) => {
    expect(safeRedirectPath(value)).toBe('/boards')
  })

  it('toma el primer valor si la query venía repetida y respeta un fallback propio', () => {
    expect(safeRedirectPath(['/team', '/otra'])).toBe('/team')
    expect(safeRedirectPath('nope', '/')).toBe('/')
  })
})

describe('DEMO_ACCOUNTS', () => {
  it('cubre cada rol una vez y tiene ids y emails únicos', () => {
    expect(DEMO_ACCOUNTS.map((account) => account.role).sort()).toEqual([...ROLES].sort())
    expect(new Set(DEMO_ACCOUNTS.map((account) => account.id)).size).toBe(DEMO_ACCOUNTS.length)
    expect(new Set(DEMO_ACCOUNTS.map((account) => account.email)).size).toBe(DEMO_ACCOUNTS.length)
  })
})
