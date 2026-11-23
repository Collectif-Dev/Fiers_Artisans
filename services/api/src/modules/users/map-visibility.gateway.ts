import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

const WS_ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(',') || [
  'https://fiers-artisans.ci',
];

type MapSocket = Omit<Socket, 'data'> & {
  data: {
    userId?: string;
  };
};

@WebSocketGateway({
  namespace: '/ws/map-visibility',
  cors: {
    origin: WS_ALLOWED_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST'],
  },
})
export class PasserelleVisibiliteCarte
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(PasserelleVisibiliteCarte.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  handleConnection(client: MapSocket): void {
    const token = this.extractSocketToken(client);
    if (!token) {
      this.logger.warn(`Map socket ${client.id} rejected: missing auth token`);
      client.disconnect(true);
      return;
    }

    const userId = this.verifySocketToken(token);
    if (!userId) {
      this.logger.warn(`Map socket ${client.id} rejected: invalid auth token`);
      client.disconnect(true);
      return;
    }

    client.data.userId = userId;
    this.logger.debug(`Map client connected: ${client.id} (user ${userId})`);
  }

  handleDisconnect(client: MapSocket): void {
    const userId = client.data.userId;
    this.logger.debug(
      `Map client disconnected: ${client.id}${userId ? ` (user ${userId})` : ''}`,
    );
  }

  @SubscribeMessage('joinCategoryRoom')
  handleJoinCategoryRoom(
    @MessageBody() payload: { categoryId?: string; subcategoryId?: string },
    @ConnectedSocket() client: MapSocket,
  ): { joined: string[] } {
    this.requireSocketUserId(client);
    const rooms: string[] = [];

    if (payload?.categoryId) {
      const room = `category:${payload.categoryId}`;
      void client.join(room);
      rooms.push(room);
    }

    if (payload?.subcategoryId) {
      const room = `subcategory:${payload.subcategoryId}`;
      void client.join(room);
      rooms.push(room);
    }

    if (rooms.length === 0) {
      void client.join('global');
      rooms.push('global');
    }

    return { joined: rooms };
  }

  @SubscribeMessage('leaveCategoryRoom')
  handleLeaveCategoryRoom(
    @MessageBody() payload: { categoryId?: string; subcategoryId?: string },
    @ConnectedSocket() client: MapSocket,
  ): { left: string[] } {
    this.requireSocketUserId(client);
    const rooms: string[] = [];

    if (payload?.categoryId) {
      const room = `category:${payload.categoryId}`;
      void client.leave(room);
      rooms.push(room);
    }

    if (payload?.subcategoryId) {
      const room = `subcategory:${payload.subcategoryId}`;
      void client.leave(room);
      rooms.push(room);
    }

    return { left: rooms };
  }

  emitArtisanVisibilityUpdated(params: {
    artisanUserId: string;
    isAvailable: boolean;
    categoryId?: string | null;
    subcategoryId?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    locationUpdatedAt?: Date | null;
  }): Promise<void> {
    const payload = {
      artisan_user_id: params.artisanUserId,
      is_available: params.isAvailable,
      category_id: params.categoryId ?? null,
      subcategory_id: params.subcategoryId ?? null,
      latitude: params.latitude ?? null,
      longitude: params.longitude ?? null,
      location_updated_at: params.locationUpdatedAt
        ? params.locationUpdatedAt.toISOString()
        : null,
      timestamp: new Date().toISOString(),
    };

    this.server.emit('artisanVisibilityUpdated', payload);
    return Promise.resolve();
  }

  private extractSocketToken(client: MapSocket): string | null {
    const authHeader = client.handshake.headers?.authorization;
    if (typeof authHeader === 'string') {
      const match = authHeader.match(/^Bearer\s+(.+)$/i);
      if (match?.[1]) {
        return match[1].trim();
      }
    }

    const socketAuth = client.handshake.auth as Record<string, unknown>;
    const authToken = socketAuth.token;
    if (typeof authToken === 'string' && authToken.trim().length > 0) {
      return authToken.trim();
    }

    return null;
  }

  private verifySocketToken(token: string): string | null {
    try {
      const secret = this.configService.get<string>('jwt.secret');
      if (!secret || secret.length < 32) {
        this.logger.error(
          'FATAL: JWT_SECRET is missing or too short for Map WebSocket verification. Rejecting connection.',
        );
        return null;
      }
      const payload = this.jwtService.verify<{ sub?: string }>(token, {
        secret,
      });
      return payload?.sub || null;
    } catch {
      return null;
    }
  }

  private requireSocketUserId(client: MapSocket): string {
    const userId = client.data.userId;
    if (!userId) {
      throw new WsException('Unauthorized socket connection.');
    }
    return userId;
  }
}
