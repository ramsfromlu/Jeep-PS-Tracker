export type UserRole = 'student' | 'driver' | 'admin';

export interface AuthContext {
  userId: string;
  role: UserRole;
}
