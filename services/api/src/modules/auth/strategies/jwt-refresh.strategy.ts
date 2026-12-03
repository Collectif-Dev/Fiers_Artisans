import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type {
  AuthenticatedUser,
  JwtPayload,
} from '../../../common/types/http.types';

function extractAdminCookie(request: Request, name: string): string | null {
  if (request.header('x-admin-web-auth') !== 'cookie') {
    return null;
  }

  const header = request.headers.cookie;
  if (!header) {
    return null;
  }

  for (const part of header.split(';')) {
    const [rawKey, ...rawValue] = part.trim().split('=');
    if (rawKey === name) {
      const value = rawValue.join('=');
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }

  return null;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        ExtractJwt.fromBodyField('refresh_token'),
        (request: Request) =>
          extractAdminCookie(request, 'admin_refresh_token'),
      ]),
      ignoreExpiration: false,
      secretOrKey: (() => {
        const secret = configService.get<string>('jwt.refreshSecret');
        if (!secret || secret.length < 32) {
          throw new Error(
            'FATAL: JWT_REFRESH_SECRET is not configured or is too short. ' +
              'The JWT refresh strategy cannot initialize without a secure secret. ' +
              'Application startup aborted.',
          );
        }
        return secret;
      })(),
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    return {
      id: payload.sub,
      phone_number: payload.phone_number,
      role: payload.role,
    };
  }
}
