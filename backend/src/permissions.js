export const ROLES = {
  ADMIN: 'ADMIN',
  GERENTE: 'GERENTE',
  CAIXA: 'CAIXA',
};

const permissions = {
  [ROLES.ADMIN]: {
    dashboard: ['read'],
    products: ['read', 'create', 'update', 'delete'],
    lots: ['read', 'create', 'update', 'delete'],
    pdv: ['read', 'create'],
    reports: ['read'],
    finance: ['read', 'create', 'update', 'delete'],
    users: ['read', 'create', 'update', 'delete'],
    logs: ['read'],
  },
  [ROLES.GERENTE]: {
    dashboard: ['read'],
    products: ['read', 'create', 'update'],
    lots: ['read', 'create', 'update'],
    pdv: ['read', 'create'],
    reports: ['read'],
    finance: ['read', 'create'],
    users: ['read'],
    logs: ['read'],
  },
  [ROLES.CAIXA]: {
    dashboard: ['read'],
    products: ['read'],
    lots: ['read'],
    pdv: ['read', 'create'],
    reports: ['read'],
    finance: ['read'],
    users: [],
    logs: [],
  },
};

export function hasPermission(role, module, action) {
  return permissions[role]?.[module]?.includes(action) ?? false;
}

export function getRolePermissions(role) {
  return permissions[role] ?? {};
}
