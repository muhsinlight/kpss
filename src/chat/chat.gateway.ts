import { Logger } from '@nestjs/common';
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
import { GeminiService } from './gemini.service';
import { ChatService } from './chat.service';
import { UseGuards } from '@nestjs/common';
import { WsJwtGuard } from 'src/auth/ws-jwt.guard';

interface JoinRoomPayload {
  roomId: string;
}

interface MessagePayload {
  roomId: string;
  message: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})
@UseGuards(WsJwtGuard)
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly geminiService: GeminiService,
    private readonly chatService: ChatService
  ) {}

  private readonly logger = new Logger(ChatGateway.name);
  private readonly userRooms = new Map<string, string>();
  private static readonly MAX_ROOM_SIZE = 2;

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    client.emit('connected', { socketId: client.id });
  }

  async handleDisconnect(client: Socket) {
    const roomId = this.userRooms.get(client.id);
    if (roomId) {
      await client.leave(roomId);
      this.userRooms.delete(client.id);
      client.to(roomId).emit('peer_left', { socketId: client.id });
      this.logger.debug(`Client ${client.id} left room ${roomId} (disconnect)`);
    }
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(@MessageBody() payload: JoinRoomPayload, @ConnectedSocket() client: Socket) {
    const userId = (client as any).user?.id;

    let roomId = payload?.roomId?.trim();

    // simple guard: require a nonempty string
    if (!roomId) {
      client.emit('room_error', { message: 'roomId gerekli' });
      return;
    }

    // allow clients to ask for an AI session; we generate a unique name for it
    if (roomId === 'ai') {
      roomId = `ai_${client.id}`;
    }

    // authorize the user for this particular room (business logic in ChatService)
    if (userId && !(await this.chatService.canJoinRoom(userId, roomId))) {
      client.emit('room_error', { message: 'Odaya katılma izniniz yok' });
      return;
    }

    const currentRoom = this.userRooms.get(client.id);
    if (currentRoom === roomId) {
      client.emit('joined_room', {
        roomId,
        members: this.getRoomSize(roomId),
      });
      return;
    }

    if (currentRoom) {
      await client.leave(currentRoom);
      client.to(currentRoom).emit('peer_left', { socketId: client.id });
      this.userRooms.delete(client.id);
    }

    // cap standard rooms to two users (AI rooms are unlimited)
    if (!roomId.startsWith('ai_') && this.getRoomSize(roomId) >= ChatGateway.MAX_ROOM_SIZE) {
      client.emit('room_full', { roomId });
      return;
    }

    await client.join(roomId);
    this.userRooms.set(client.id, roomId);

    const members = this.getRoomSize(roomId);
    client.emit('joined_room', { roomId, members });
    client.to(roomId).emit('peer_joined', { socketId: client.id, members });
    this.logger.debug(`Client ${client.id} joined room ${roomId}`);
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(@MessageBody() payload: MessagePayload, @ConnectedSocket() client: Socket) {
    const roomId = this.userRooms.get(client.id);

    if (!roomId || roomId !== payload?.roomId) {
      client.emit('room_error', { message: 'Önce odaya katılmalısın.' });
      return;
    }

    const message = payload?.message?.trim();
    if (!message) {
      client.emit('room_error', { message: 'Mesaj boş olamaz.' });
      return;
    }

    const outgoingMessage = {
      roomId,
      socketId: client.id,
      message,
      timestamp: new Date().toISOString(),
    };

    this.server.to(roomId).emit('newMessage', outgoingMessage);

    if (roomId.startsWith('ai_')) {
      try {
        const aiResponseText = await this.geminiService.generateResponse(message);
        const aiMessage = {
          roomId,
          socketId: 'AI_BOT',
          message: aiResponseText.text,
          timestamp: new Date().toISOString(),
        };
        this.server.to(roomId).emit('newMessage', aiMessage);
      } catch (error) {
        this.logger.error('Error generating AI response', error);
      }
    }
  }

  private getRoomSize(roomId: string): number {
    const room = this.server?.sockets.adapter.rooms.get(roomId);
    return room?.size ?? 0;
  }
}
