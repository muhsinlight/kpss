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
import { WsJwtGuard } from '../auth/ws-jwt.guard';
import { JoinRoomPayload, MessagePayload } from './interfaces/chat.interface';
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
  private readonly userIdToSocketId = new Map<string, string>();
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
    // Remove from userId mapping
    const userId = (client as any).user?.sub || (client as any).user?.id;
    if (userId) {
      this.userIdToSocketId.delete(userId);
    }
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('registerUser')
  handleRegisterUser(@ConnectedSocket() client: Socket) {
    const userId = (client as any).user?.sub || (client as any).user?.id;
    if (userId) {
      this.userIdToSocketId.set(userId, client.id);
      this.logger.debug(`User ${userId} registered with socket ${client.id}`);
    }
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(@MessageBody() payload: JoinRoomPayload, @ConnectedSocket() client: Socket) {
    const userId = (client as any).user?.sub || (client as any).user?.id;
    let roomId = payload?.roomId?.trim();
    if (!roomId) {
      client.emit('room_error', { message: 'roomId gerekli' });
      return;
    }
    if (roomId === 'ai') {
      roomId = `ai_${client.id}`;
    }

    // DM room validation
    if (roomId.startsWith('dm_')) {
      const parts = roomId.split('_');
      if (parts.length !== 3 || (userId !== parts[1] && userId !== parts[2])) {
        client.emit('room_error', { message: 'Bu DM odasına erişim yetkiniz yok' });
        return;
      }
    }

    if (userId && !roomId.startsWith('dm_') && !roomId.startsWith('ai_') && !(await this.chatService.canJoinRoom(userId, roomId))) {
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
    if (!roomId.startsWith('ai_') && !roomId.startsWith('dm_') && this.getRoomSize(roomId) >= ChatGateway.MAX_ROOM_SIZE) {
      client.emit('room_full', { roomId });
      return;
    }
    await client.join(roomId);
    this.userRooms.set(client.id, roomId);
    const members = this.getRoomSize(roomId);

    // For DM rooms, load chat history
    if (roomId.startsWith('dm_')) {
      const parts = roomId.split('_');
      try {
        const history = await this.chatService.getConversation(parts[1], parts[2]);
        const formattedHistory = history.map(msg => ({
          id: msg.id,
          roomId,
          senderId: msg.sender.id,
          senderName: msg.sender.nickname || msg.sender.username,
          message: msg.content,
          timestamp: msg.createdAt.toISOString(),
          isRead: msg.isRead,
        }));
        client.emit('chat_history', { roomId, messages: formattedHistory });
      } catch (error) {
        this.logger.error('Error loading chat history', error);
      }
    }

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

    const userId = (client as any).user?.sub || (client as any).user?.id;

    // For DM rooms, save message to database
    if (roomId.startsWith('dm_')) {
      const parts = roomId.split('_');
      const receiverId = parts[1] === userId ? parts[2] : parts[1];
      try {
        const savedMsg = await this.chatService.sendDirectMessage(userId, receiverId, message);
        const outgoingMessage = {
          id: savedMsg.id,
          roomId,
          senderId: userId,
          senderName: savedMsg.sender?.nickname || savedMsg.sender?.username || 'Kullanıcı',
          message,
          timestamp: savedMsg.createdAt.toISOString(),
        };
        this.server.to(roomId).emit('newMessage', outgoingMessage);

        // Also notify the receiver if they're not in the room
        const receiverSocketId = this.userIdToSocketId.get(receiverId);
        if (receiverSocketId) {
          const receiverSocket = this.server.sockets.sockets.get(receiverSocketId);
          const receiverRoom = this.userRooms.get(receiverSocketId);
          if (receiverSocket && receiverRoom !== roomId) {
            receiverSocket.emit('dm_notification', {
              roomId,
              senderId: userId,
              senderName: savedMsg.sender?.nickname || savedMsg.sender?.username || 'Kullanıcı',
              preview: message.substring(0, 100),
              timestamp: savedMsg.createdAt.toISOString(),
            });
          }
        }
      } catch (error) {
        this.logger.error('Error saving DM', error);
        client.emit('room_error', { message: 'Mesaj gönderilemedi.' });
      }
      return;
    }

    const outgoingMessage = {
      roomId,
      socketId: client.id,
      senderId: userId,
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
          senderId: 'AI_BOT',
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
