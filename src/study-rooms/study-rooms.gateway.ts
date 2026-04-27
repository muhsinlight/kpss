import { Logger, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '../auth/ws-jwt.guard';
import { StudyRoomsService } from './study-rooms.service';
import { MessageType } from './entities/room-message.entity';
import { VideoState } from './entities/study-room.entity';
import { MemberRole } from './entities/room-member.entity';
import {
  SocketContext,
  RoomPayload,
  MessagePayload,
  VideoChangePayload,
  VideoSyncPayload,
  KickPayload,
  VotePayload,
  VoteActionPayload,
  ShareRequestPayload,
} from './interfaces/gateway.interfaces';
import { RateLimiter } from './utils/rate-limiter';
import { PayloadValidator } from './utils/payload-validator';
@WebSocketGateway({
  namespace: '/study-rooms',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})
@UseGuards(WsJwtGuard)
export class StudyRoomsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;
  constructor(
    private readonly studyRoomsService: StudyRoomsService,
    private readonly jwtService: JwtService,
  ) {}
  private readonly logger = new Logger(StudyRoomsGateway.name);
  private readonly socketData = new Map<string, SocketContext>();
  private readonly activeVotes = new Map<string, { question: string; options: string[]; results: number[]; votedUsers: Set<string> }>();
  private readonly rateLimiter = new RateLimiter();
  private static readonly RATE_LIMITS = {
    'room:message':  { max: 10, windowMs: 10_000 },
    'video:change':  { max: 3,  windowMs: 30_000 },
    'video:sync':    { max: 10, windowMs: 5_000 },
    'room:join':     { max: 5,  windowMs: 30_000 },
    'room:vote':     { max: 2,  windowMs: 60_000 },
    'room:shareReq': { max: 2,  windowMs: 60_000 },
  } as const;
  async handleConnection(client: Socket) {
    try {
      const token = this.extractToken(client);
      if (!token) {
        throw new Error('Missing token');
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET || 'secret',
      });
      (client as any).user = payload;

      if (!payload?.sub) {
        throw new Error('Invalid payload');
      }

      this.socketData.set(client.id, { userId: payload.sub });
      this.logger.log(`[StudyRoom] Client connected: ${client.id} (user: ${payload.sub})`);
      client.emit('connected', { socketId: client.id });
    } catch (error) {
      this.logger.warn(`Unauthenticated connection attempt: ${client.id}`);
      client.emit('room:error', { message: 'Kimlik doğrulanamadı' });
      client.disconnect();
    }
  }

  private extractToken(client: Socket): string | undefined {
    const tokenFromAuth = client.handshake.auth?.token;
    if (tokenFromAuth) return tokenFromAuth;

    const [type, token] = client.handshake.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
  async handleDisconnect(client: Socket) {
    const ctx = this.socketData.get(client.id);
    if (ctx?.roomId) {
      await this.studyRoomsService.setMemberOffline(ctx.roomId, ctx.userId);
      const members = await this.studyRoomsService.getRoomMembers(ctx.roomId);
      const onlineCount = members.filter((m) => m.isOnline).length;
      client.to(ctx.roomId).emit('room:memberLeft', {
        userId: ctx.userId,
        nickname: ctx.nickname,
        memberCount: onlineCount,
        members,
      });
      this.logger.debug(`${ctx.nickname} left room ${ctx.roomId} (disconnect)`);
    }
    if (ctx) this.rateLimiter.clear(ctx.userId);
    this.socketData.delete(client.id);
    this.logger.log(`[StudyRoom] Client disconnected: ${client.id}`);
  }
  private getContext(client: Socket): SocketContext | null {
    const ctx = this.socketData.get(client.id);
    if (!ctx) {
      client.emit('room:error', { message: 'Kimlik doğrulanamadı. Yeniden bağlanın.' });
      client.disconnect();
      return null;
    }
    return ctx;
  }
  private requireRoomMembership(ctx: SocketContext, payloadRoomId: string | null, client: Socket): boolean {
    if (!payloadRoomId) {
      client.emit('room:error', { message: 'Geçersiz roomId formatı' });
      return false;
    }
    if (!ctx.roomId) {
      client.emit('room:error', { message: 'Henüz bir odaya katılmadınız' });
      return false;
    }
    if (ctx.roomId !== payloadRoomId) {
      client.emit('room:error', { message: 'Bu odanın üyesi değilsiniz' });
      this.logger.warn(
        `[SECURITY] User ${ctx.userId} tried to emit to room ${payloadRoomId} but is in ${ctx.roomId}`,
      );
      return false;
    }
    return true;
  }
  private requireOwner(ctx: SocketContext, client: Socket): boolean {
    if (ctx.role !== MemberRole.OWNER) {
      client.emit('room:error', { message: 'Bu işlem sadece oda sahibi tarafından yapılabilir' });
      return false;
    }
    return true;
  }
  private checkRateLimit(ctx: SocketContext, event: string, client: Socket): boolean {
    const config = StudyRoomsGateway.RATE_LIMITS[event as keyof typeof StudyRoomsGateway.RATE_LIMITS];
    if (!config) return true;
    if (!this.rateLimiter.check(ctx.userId, event, config.max, config.windowMs)) {
      client.emit('room:error', {
        message: 'Çok hızlı gönderiyorsunuz, lütfen biraz bekleyin',
        code: 'RATE_LIMITED',
      });
      this.logger.warn(`[RATE_LIMIT] User ${ctx.userId} hit limit on ${event}`);
      return false;
    }
    return true;
  }
  @SubscribeMessage('room:join')
  async handleJoinRoom(
    @MessageBody() payload: RoomPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    if (!this.checkRateLimit(ctx, 'room:join', client)) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!roomId) {
      client.emit('room:error', { message: 'Geçersiz oda ID formatı' });
      return;
    }
    try {
      if (ctx.roomId && ctx.roomId !== roomId) {
        await client.leave(ctx.roomId);
        await this.studyRoomsService.leaveRoom(ctx.roomId, ctx.userId);
        client.to(ctx.roomId).emit('room:memberLeft', {
          userId: ctx.userId,
          nickname: ctx.nickname,
        });
      }
      const { room, member } = await this.studyRoomsService.joinRoom(roomId, ctx.userId);
      await client.join(roomId);
      const nickname = member.user?.nickname || member.user?.username || 'Anonim';
      ctx.roomId = roomId;
      ctx.nickname = nickname;
      ctx.role = member.role;
      this.socketData.set(client.id, ctx);
      const members = await this.studyRoomsService.getRoomMembers(roomId);
      const messages = await this.studyRoomsService.getMessages(roomId, 50);
      const videoState = await this.studyRoomsService.getCurrentVideoState(roomId);
      client.emit('room:joined', {
        room: {
          id: room.id,
          name: room.name,
          topic: room.topic,
          category: room.category,
          maxMembers: room.maxMembers,
        },
        myRole: member.role,
        members,
        messages: messages.map((m) => ({
          id: m.id,
          content: m.content,
          type: m.type,
          senderNickname: m.sender?.nickname || m.sender?.username || 'Anonim',
          senderId: m.senderId,
          createdAt: m.createdAt,
        })),
        video: videoState,
      });
      client.to(roomId).emit('room:memberJoined', {
        userId: ctx.userId,
        nickname,
        memberCount: members.filter((m) => m.isOnline).length,
        members,
      });
      await this.studyRoomsService.saveMessage(
        roomId,
        ctx.userId,
        `${nickname} odaya katıldı`,
        MessageType.SYSTEM,
      );
      this.logger.debug(`${nickname} joined room ${roomId} as ${member.role}`);
    } catch (error: any) {
      client.emit('room:error', { message: error.message || 'Odaya katılınamadı' });
    }
  }
  @SubscribeMessage('room:leave')
  async handleLeaveRoom(
    @MessageBody() payload: RoomPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx?.roomId) return;
    const roomId = ctx.roomId;
    await client.leave(roomId);
    await this.studyRoomsService.leaveRoom(roomId, ctx.userId);
    const members = await this.studyRoomsService.getRoomMembers(roomId);
    client.to(roomId).emit('room:memberLeft', {
      userId: ctx.userId,
      nickname: ctx.nickname,
      memberCount: members.filter((m) => m.isOnline).length,
      members,
    });
    ctx.roomId = undefined;
    ctx.nickname = undefined;
    ctx.role = undefined;
    this.socketData.set(client.id, ctx);
    client.emit('room:left', { roomId });
    this.logger.debug(`Client ${client.id} left room ${roomId}`);
  }
  @SubscribeMessage('room:message')
  async handleMessage(
    @MessageBody() payload: MessagePayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!this.requireRoomMembership(ctx, roomId, client)) return;
    if (!this.checkRateLimit(ctx, 'room:message', client)) return;
    const content = PayloadValidator.validateContent(payload?.content, 500);
    if (!content) {
      client.emit('room:error', { message: 'Mesaj boş veya çok uzun (max 500 karakter)' });
      return;
    }
    const message = await this.studyRoomsService.saveMessage(
      ctx.roomId!,
      ctx.userId,
      content,
      MessageType.TEXT,
    );
    this.server.to(ctx.roomId!).emit('room:newMessage', {
      id: message.id,
      content: message.content,
      type: message.type,
      senderId: ctx.userId,
      senderNickname: ctx.nickname || 'Anonim',
      createdAt: message.createdAt,
    });
  }
  @SubscribeMessage('video:change')
  async handleVideoChange(
    @MessageBody() payload: VideoChangePayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!this.requireRoomMembership(ctx, roomId, client)) return;
    if (!this.requireOwner(ctx, client)) return;
    if (!this.checkRateLimit(ctx, 'video:change', client)) return;
    const videoUrl = PayloadValidator.validateVideoUrl(payload?.videoUrl);
    if (!videoUrl) {
      client.emit('room:error', { message: 'Geçersiz YouTube URL formatı' });
      return;
    }
    const videoTitle = PayloadValidator.validateVideoTitle(payload?.videoTitle);
    try {
      await this.studyRoomsService.changeVideo(ctx.roomId!, ctx.userId, videoUrl, videoTitle);
      await this.studyRoomsService.saveMessage(
        ctx.roomId!,
        ctx.userId,
        `${ctx.nickname} yeni bir video başlattı: ${videoTitle}`,
        MessageType.VIDEO_CHANGE,
      );
      this.server.to(ctx.roomId!).emit('room:videoChanged', {
        videoUrl,
        videoTitle,
        changedBy: ctx.nickname,
        changedByUserId: ctx.userId,
        timestamp: 0,
        state: VideoState.PLAYING,
      });
      this.logger.debug(`Video changed in room ${ctx.roomId}: ${videoUrl}`);
    } catch (error: any) {
      client.emit('room:error', { message: error.message || 'Video değiştirilemedi' });
    }
  }
  @SubscribeMessage('video:sync')
  async handleVideoSync(
    @MessageBody() payload: VideoSyncPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!this.requireRoomMembership(ctx, roomId, client)) return;
    if (!this.requireOwner(ctx, client)) return;
    if (!this.checkRateLimit(ctx, 'video:sync', client)) return;
    const state = PayloadValidator.validateVideoState(payload?.state);
    if (!state) {
      client.emit('room:error', { message: 'Geçersiz video durumu (PLAYING veya PAUSED olmalı)' });
      return;
    }
    const timestamp = PayloadValidator.validateTimestamp(payload?.timestamp);
    if (timestamp === null) {
      client.emit('room:error', { message: 'Geçersiz video zamanı' });
      return;
    }
    const videoState = state === 'PLAYING' ? VideoState.PLAYING : VideoState.PAUSED;
    await this.studyRoomsService.syncVideo(ctx.roomId!, videoState, timestamp);
    client.to(ctx.roomId!).emit('room:videoSync', { state, timestamp });
  }
  @SubscribeMessage('video:requestSync')
  async handleRequestSync(
    @MessageBody() payload: RoomPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx?.roomId) {
      client.emit('room:error', { message: 'Önce odaya katılmalısın' });
      return;
    }
    try {
      const videoState = await this.studyRoomsService.getCurrentVideoState(ctx.roomId);
      client.emit('room:videoSync', {
        videoUrl: videoState.videoUrl,
        videoTitle: videoState.videoTitle,
        state: videoState.state,
        timestamp: videoState.timestamp,
      });
    } catch (error: any) {
      client.emit('room:error', { message: 'Video durumu alınamadı' });
    }
  }
  @SubscribeMessage('room:kick')
  async handleKickMember(
    @MessageBody() payload: KickPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!this.requireRoomMembership(ctx, roomId, client)) return;
    if (!this.requireOwner(ctx, client)) return;
    const targetUserId = payload?.targetUserId?.trim();
    if (!targetUserId) {
      client.emit('room:error', { message: 'Hedef kullanıcı ID gerekli' });
      return;
    }
    if (targetUserId === ctx.userId) {
      client.emit('room:error', { message: 'Kendini atamazsın' });
      return;
    }
    try {
      await this.studyRoomsService.leaveRoom(ctx.roomId!, targetUserId);
      for (const [socketId, data] of this.socketData.entries()) {
        if (data.userId === targetUserId && data.roomId === ctx.roomId) {
          const sockets = await this.server.in(ctx.roomId!).fetchSockets();
          const targetSocket = sockets.find((s) => s.id === socketId);
          if (targetSocket) {
            targetSocket.leave(ctx.roomId!);
            targetSocket.emit('room:kicked', {
              roomId: ctx.roomId,
              kickedBy: ctx.nickname,
              message: 'Oda sahibi tarafından çıkarıldınız',
            });
          }
          data.roomId = undefined;
          data.nickname = undefined;
          data.role = undefined;
          this.socketData.set(socketId, data);
          break;
        }
      }
      const members = await this.studyRoomsService.getRoomMembers(ctx.roomId!);
      await this.studyRoomsService.saveMessage(
        ctx.roomId!,
        ctx.userId,
        `Bir üye oda sahibi tarafından çıkarıldı`,
        MessageType.SYSTEM,
      );
      this.server.to(ctx.roomId!).emit('room:memberLeft', {
        userId: targetUserId,
        kicked: true,
        memberCount: members.filter((m) => m.isOnline).length,
        members,
      });
      this.logger.log(`[KICK] Owner ${ctx.userId} kicked ${targetUserId} from room ${ctx.roomId}`);
    } catch (error: any) {
      client.emit('room:error', { message: error.message || 'Üye çıkarılamadı' });
    }
  }
  @SubscribeMessage('room:startVote')
  async handleStartVote(
    @MessageBody() payload: VotePayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!roomId) return;
    if (!this.requireRoomMembership(ctx, roomId, client)) return;
    if (!this.requireOwner(ctx, client)) return;
    if (!this.checkRateLimit(ctx, 'room:vote', client)) return;
    const { question, options } = payload;
    if (!question || !options || options.length < 2) {
      client.emit('room:error', { message: 'Geçersiz oylama formatı' });
      return;
    }
    this.activeVotes.set(roomId, {
      question,
      options,
      results: new Array(options.length).fill(0),
      votedUsers: new Set(),
    });
    this.server.to(roomId).emit('room:voteStarted', {
      question,
      options,
      startedBy: ctx.nickname,
    });
    this.logger.log(`[VOTE] ${ctx.nickname} started vote in ${roomId}: ${question}`);
  }
  @SubscribeMessage('room:vote')
  async handleVote(
    @MessageBody() payload: VoteActionPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!roomId) return;
    if (!this.requireRoomMembership(ctx, roomId, client)) return;
    const vote = this.activeVotes.get(roomId);
    if (!vote) {
      client.emit('room:error', { message: 'Aktif oylama bulunamadı' });
      return;
    }
    if (vote.votedUsers.has(ctx.userId)) {
      client.emit('room:error', { message: 'Zaten oy kullandınız' });
      return;
    }
    const { optionIndex } = payload;
    if (optionIndex === undefined || optionIndex < 0 || optionIndex >= vote.options.length) {
      client.emit('room:error', { message: 'Geçersiz seçenek' });
      return;
    }
    vote.results[optionIndex]++;
    vote.votedUsers.add(ctx.userId);
    this.server.to(roomId).emit('room:voteUpdate', {
      results: vote.results,
      totalVotes: vote.votedUsers.size,
    });
  }
  @SubscribeMessage('room:shareRequest')
  async handleShareRequest(
    @MessageBody() payload: ShareRequestPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const ctx = this.getContext(client);
    if (!ctx) return;
    const roomId = PayloadValidator.validateRoomId(payload?.roomId);
    if (!roomId) return;
    if (!this.requireRoomMembership(ctx, roomId, client)) return;
    if (!this.checkRateLimit(ctx, 'room:shareReq', client)) return;
    this.server.to(roomId).emit('room:shareRequested', {
      userId: ctx.userId,
      nickname: ctx.nickname,
    });
    this.logger.log(`[SHARE] ${ctx.nickname} requested screen share in ${roomId}`);
  }
}