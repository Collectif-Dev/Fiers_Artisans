import type { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  phone_number: string;
  role: string;
}

export interface JwtPayload {
  sub: string;
  phone_number: string;
  role: string;
}

export type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};
