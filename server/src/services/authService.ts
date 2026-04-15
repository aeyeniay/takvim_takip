import db from '../db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import ldap from 'ldapjs';
import { User, UserRow, JwtPayload } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'takvim-takip-jwt-secret';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'ahmeterdem.yeniay';

const LDAP_URL = process.env.LDAP_URL || '';
const LDAP_BASE_DN = process.env.LDAP_BASE_DN || '';
const LDAP_BIND_USER = process.env.LDAP_BIND_USER || '';
const LDAP_BIND_PASSWORD = process.env.LDAP_BIND_PASSWORD || '';

function toUserRow(row: Record<string, unknown>): UserRow {
  return row as unknown as UserRow;
}

function stripPassword(row: UserRow): User {
  const { password_hash, ...user } = row;
  return user;
}

// LDAP ile kullanıcı bilgilerini getir
function ldapSearchUser(username: string): Promise<Record<string, string> | null> {
  if (!LDAP_URL) return Promise.resolve(null);
  return new Promise((resolve) => {
    const client = ldap.createClient({ url: LDAP_URL, connectTimeout: 10000, timeout: 10000 });
    client.on('error', () => resolve(null));

    client.bind(`${LDAP_BIND_USER}@csb.local`, LDAP_BIND_PASSWORD, (err: Error | null) => {
      if (err) { client.unbind(); return resolve(null); }

      const opts: ldap.SearchOptions = {
        filter: `(sAMAccountName=${username})`,
        scope: 'sub',
        attributes: ['sAMAccountName', 'displayName', 'mail', 'title', 'department', 'company', 'givenName', 'sn']
      };

      client.search(LDAP_BASE_DN, opts, (err: Error | null, res: ldap.SearchCallbackResponse) => {
        if (err) { client.unbind(); return resolve(null); }

        let info: Record<string, string> | null = null;

        res.on('searchEntry', (entry: ldap.SearchEntry) => {
          info = {};
          if (entry.attributes) {
            entry.attributes.forEach((attr: any) => {
              info![attr.type] = attr.values.join(', ');
            });
          }
        });

        res.on('error', () => {});
        res.on('end', () => {
          client.unbind();
          resolve(info);
        });
      });
    });
  });
}

// LDAP ile şifre doğrula
function ldapAuthenticate(username: string, password: string): Promise<boolean> {
  if (!LDAP_URL) return Promise.resolve(false);
  return new Promise((resolve) => {
    const client = ldap.createClient({ url: LDAP_URL, connectTimeout: 10000, timeout: 10000 });
    client.on('error', () => resolve(false));

    client.bind(`${username}@csb.local`, password, (err: Error | null) => {
      client.unbind();
      resolve(!err);
    });
  });
}

function generateToken(user: User): string {
  const payload: JwtPayload = {
    userId: user.id,
    username: user.username,
    is_admin: user.is_admin,
    is_approved: user.is_approved
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

// LDAP ile giriş
export async function loginLdap(username: string, password: string): Promise<{ user: User; token: string }> {
  const authenticated = await ldapAuthenticate(username, password);
  if (!authenticated) {
    throw new Error('LDAP kimlik doğrulama başarısız. Kullanıcı adı veya şifre yanlış.');
  }

  const ldapInfo = await ldapSearchUser(username);
  if (!ldapInfo) {
    throw new Error('LDAP\'ta kullanıcı bilgileri alınamadı.');
  }

  const existingRow = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as Record<string, unknown> | undefined;

  let user: User;

  if (existingRow) {
    const existing = toUserRow(existingRow);
    // Admin kullanıcıyı her zaman editor + view_group 2 yap
    if (username === ADMIN_USERNAME) {
      db.prepare("UPDATE users SET is_admin = 1, is_approved = 1, role = 'editor', view_group = 2, updated_at = datetime('now') WHERE id = ?").run(existing.id);
    }
    db.prepare(`
      UPDATE users SET display_name = ?, email = ?, title = ?, department = ?, company = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      ldapInfo.displayName || existing.display_name,
      ldapInfo.mail || existing.email,
      ldapInfo.title || existing.title,
      ldapInfo.department || existing.department,
      ldapInfo.company || existing.company,
      existing.id
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id) as Record<string, unknown>;
    user = stripPassword(toUserRow(updated));
  } else {
    const isAdmin = username === ADMIN_USERNAME ? 1 : 0;
    const isApproved = username === ADMIN_USERNAME ? 1 : 0;
    const role = username === ADMIN_USERNAME ? 'editor' : 'viewer';
    const viewGroup = username === ADMIN_USERNAME ? 2 : 1;

    db.prepare(`
      INSERT INTO users (username, display_name, email, title, department, company, auth_type, is_approved, is_admin, role, view_group)
      VALUES (?, ?, ?, ?, ?, ?, 'ldap', ?, ?, ?, ?)
    `).run(
      username,
      ldapInfo.displayName || username,
      ldapInfo.mail || null,
      ldapInfo.title || null,
      ldapInfo.department || null,
      ldapInfo.company || null,
      isApproved,
      isAdmin,
      role,
      viewGroup
    );
    const created = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as Record<string, unknown>;
    user = stripPassword(toUserRow(created));
  }

  const token = generateToken(user);
  return { user, token };
}

// Yerel kullanıcı ile giriş
export async function loginLocal(username: string, password: string): Promise<{ user: User; token: string }> {
  const row = db.prepare('SELECT * FROM users WHERE username = ? AND auth_type = ?').get(username, 'local') as Record<string, unknown> | undefined;

  if (!row) {
    throw new Error('Kullanıcı adı veya şifre yanlış.');
  }

  const userRow = toUserRow(row);
  if (!userRow.password_hash) {
    throw new Error('Kullanıcı adı veya şifre yanlış.');
  }

  const valid = await bcrypt.compare(password, userRow.password_hash);
  if (!valid) {
    throw new Error('Kullanıcı adı veya şifre yanlış.');
  }

  const user = stripPassword(userRow);
  const token = generateToken(user);
  return { user, token };
}

// Şifre ve kullanıcı adı validasyonu
const TURKISH_CHARS = /[çÇğĞıİöÖşŞüÜ]/;

function validateUsername(username: string): string | null {
  if (username.length > 20) return 'Kullanıcı adı en fazla 20 karakter olmalıdır.';
  if (TURKISH_CHARS.test(username)) return 'Kullanıcı adı Türkçe karakter içeremez.';
  return null;
}

function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Şifre en az 8 karakter olmalıdır.';
  if (!/[A-Z]/.test(password)) return 'Şifre en az 1 büyük harf içermelidir.';
  if (!/[a-z]/.test(password)) return 'Şifre en az 1 küçük harf içermelidir.';
  if (!/[0-9]/.test(password)) return 'Şifre en az 1 rakam içermelidir.';
  if (TURKISH_CHARS.test(password)) return 'Şifre Türkçe karakter içeremez.';
  return null;
}

// Yerel kullanıcı kaydı
export async function registerLocal(username: string, password: string, displayName: string, email?: string): Promise<User> {
  const usernameErr = validateUsername(username);
  if (usernameErr) throw new Error(usernameErr);

  const passwordErr = validatePassword(password);
  if (passwordErr) throw new Error(passwordErr);

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    throw new Error('Bu kullanıcı adı zaten kullanılıyor.');
  }

  const hash = await bcrypt.hash(password, 10);

  db.prepare(`
    INSERT INTO users (username, password_hash, display_name, email, auth_type, is_approved, is_admin)
    VALUES (?, ?, ?, ?, 'local', 0, 0)
  `).run(username, hash, displayName, email || null);

  const created = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as Record<string, unknown>;
  return stripPassword(toUserRow(created));
}

// Kullanıcı bilgisi
export function getUserById(id: number): User | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? stripPassword(toUserRow(row)) : null;
}

// Admin: Tüm kullanıcılar
export function getAllUsers(): User[] {
  const rows = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as Record<string, unknown>[];
  return rows.map(r => stripPassword(toUserRow(r)));
}

// Admin: Kullanıcı onayla
export function approveUser(id: number): User | null {
  db.prepare("UPDATE users SET is_approved = 1, updated_at = datetime('now') WHERE id = ?").run(id);
  return getUserById(id);
}

// Admin: Kullanıcı reddet / onay kaldır
export function rejectUser(id: number): User | null {
  db.prepare("UPDATE users SET is_approved = 0, updated_at = datetime('now') WHERE id = ?").run(id);
  return getUserById(id);
}

// Admin: Kullanıcı sil
export function deleteUser(id: number): boolean {
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return result.changes > 0;
}

// Admin: Admin yetkisi ver/al
export function toggleAdmin(id: number, isAdmin: boolean): User | null {
  db.prepare("UPDATE users SET is_admin = ?, updated_at = datetime('now') WHERE id = ?").run(isAdmin ? 1 : 0, id);
  return getUserById(id);
}

// Admin: Rol güncelle (viewer/editor)
export function updateUserRole(id: number, role: string): User | null {
  db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(role, id);
  return getUserById(id);
}

// Admin: Görünüm grubu güncelle (1 veya 2)
export function updateUserViewGroup(id: number, viewGroup: number): User | null {
  db.prepare("UPDATE users SET view_group = ?, updated_at = datetime('now') WHERE id = ?").run(viewGroup, id);
  return getUserById(id);
}

// Admin: Yerel kullanıcı şifresini sıfırla
export async function resetPassword(id: number, newPassword: string): Promise<User | null> {
  const pwErr = validatePassword(newPassword);
  if (pwErr) throw new Error(pwErr);

  const hash = await bcrypt.hash(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, must_change_password = 1, updated_at = datetime('now') WHERE id = ?").run(hash, id);
  return getUserById(id);
}

// Şifre sıfırlama talebi oluştur
export function createPasswordResetRequest(username: string): boolean {
  const row = db.prepare('SELECT id FROM users WHERE username = ? AND auth_type = ?').get(username, 'local') as Record<string, unknown> | undefined;
  if (!row) return false;
  const userId = row.id as number;
  // Aynı kullanıcı için bekleyen talep varsa tekrar oluşturma
  const existing = db.prepare("SELECT id FROM password_reset_requests WHERE user_id = ? AND status = 'pending'").get(userId);
  if (existing) return true;
  db.prepare('INSERT INTO password_reset_requests (user_id) VALUES (?)').run(userId);
  return true;
}

// Admin: Bekleyen şifre sıfırlama taleplerini getir
export function getPendingResetRequests(): Array<{ id: number; user_id: number; username: string; display_name: string; created_at: string }> {
  const rows = db.prepare(`
    SELECT r.id, r.user_id, u.username, u.display_name, r.created_at
    FROM password_reset_requests r
    JOIN users u ON u.id = r.user_id
    WHERE r.status = 'pending'
    ORDER BY r.created_at DESC
  `).all() as Array<Record<string, unknown>>;
  return rows.map(r => ({
    id: r.id as number,
    user_id: r.user_id as number,
    username: r.username as string,
    display_name: r.display_name as string,
    created_at: r.created_at as string,
  }));
}

// Admin: Şifre sıfırlama talebini kapat
export function resolveResetRequest(requestId: number): void {
  db.prepare("UPDATE password_reset_requests SET status = 'resolved' WHERE id = ?").run(requestId);
}

// Kullanıcı kendi şifresini değiştir
export async function changePassword(id: number, newPassword: string): Promise<User | null> {
  const pwErr = validatePassword(newPassword);
  if (pwErr) throw new Error(pwErr);

  const hash = await bcrypt.hash(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = datetime('now') WHERE id = ?").run(hash, id);
  return getUserById(id);
}
