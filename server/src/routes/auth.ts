import { Router, Request, Response } from 'express';
import {
  loginLdap, loginLocal, registerLocal,
  getUserById, getAllUsers,
  approveUser, rejectUser, deleteUser, toggleAdmin,
  updateUserRole, updateUserViewGroup,
  resetPassword, changePassword,
  createPasswordResetRequest, getPendingResetRequests, resolveResetRequest
} from '../services/authService';
import { requireAuth, requireApproved, requireAdmin } from '../middleware/auth';

const router = Router();

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password, type } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Kullanıcı adı ve şifre gerekli.' });
    }

    let result;
    if (type === 'ldap') {
      result = await loginLdap(username, password);
    } else {
      result = await loginLocal(username, password);
    }

    res.json(result);
  } catch (err: any) {
    res.status(401).json({ error: err.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { username, password, display_name, email } = req.body;

    if (!username || !password || !display_name) {
      return res.status(400).json({ error: 'Kullanıcı adı, şifre ve görünen ad gerekli.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Şifre en az 6 karakter olmalı.' });
    }

    const user = await registerLocal(username, password, display_name, email);
    res.status(201).json({ user, message: 'Kayıt başarılı. Admin onayı bekleniyor.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', (req: Request, res: Response) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'Kullanıcı adı gerekli.' });
  createPasswordResetRequest(username);
  // Güvenlik: kullanıcı var/yok bilgisi verme
  res.json({ message: 'Şifre sıfırlama talebiniz yöneticiye iletildi.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req: Request, res: Response) => {
  const user = getUserById(req.user!.userId);
  if (!user) {
    return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  }
  res.json(user);
});

// PUT /api/auth/change-password
router.put('/change-password', requireAuth, async (req: Request, res: Response) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ error: 'Yeni şifre gerekli.' });
    const user = await changePassword(req.user!.userId, password);
    if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    res.json(user);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// === Admin Endpoints ===

// GET /api/auth/admin/users
router.get('/admin/users', requireAuth, requireAdmin, (_req: Request, res: Response) => {
  const users = getAllUsers();
  res.json(users);
});

// PUT /api/auth/admin/users/:id/approve
router.put('/admin/users/:id/approve', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const user = approveUser(Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json(user);
});

// PUT /api/auth/admin/users/:id/reject
router.put('/admin/users/:id/reject', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const user = rejectUser(Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json(user);
});

// PUT /api/auth/admin/users/:id/toggle-admin
router.put('/admin/users/:id/toggle-admin', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const { is_admin } = req.body;
  const user = toggleAdmin(Number(req.params.id), is_admin);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json(user);
});

// PUT /api/auth/admin/users/:id/role
router.put('/admin/users/:id/role', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const { role } = req.body;
  if (!['viewer', 'editor'].includes(role)) return res.status(400).json({ error: 'Geçersiz rol.' });
  const user = updateUserRole(Number(req.params.id), role);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json(user);
});

// PUT /api/auth/admin/users/:id/view-group
router.put('/admin/users/:id/view-group', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const { view_group } = req.body;
  if (![1, 2].includes(view_group)) return res.status(400).json({ error: 'Geçersiz görünüm grubu.' });
  const user = updateUserViewGroup(Number(req.params.id), view_group);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json(user);
});

// PUT /api/auth/admin/users/:id/reset-password
router.put('/admin/users/:id/reset-password', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ error: 'Yeni şifre gerekli.' });
    const user = await resetPassword(Number(req.params.id), password);
    if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    res.json(user);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/auth/admin/reset-requests
router.get('/admin/reset-requests', requireAuth, requireAdmin, (_req: Request, res: Response) => {
  const requests = getPendingResetRequests();
  res.json(requests);
});

// PUT /api/auth/admin/reset-requests/:id/resolve
router.put('/admin/reset-requests/:id/resolve', requireAuth, requireAdmin, (req: Request, res: Response) => {
  resolveResetRequest(Number(req.params.id));
  res.json({ message: 'Talep kapatıldı.' });
});

// DELETE /api/auth/admin/users/:id
router.delete('/admin/users/:id', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const deleted = deleteUser(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json({ message: 'Kullanıcı silindi.' });
});

export default router;
