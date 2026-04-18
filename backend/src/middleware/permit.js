import { hasPermission } from '../permissions.js';

export function permit(moduleName, action) {
  return (req, res, next) => {
    if (!hasPermission(req.user.role, moduleName, action)) {
      return res.status(403).json({ message: 'Acesso negado para esta operação.' });
    }
    next();
  };
}
