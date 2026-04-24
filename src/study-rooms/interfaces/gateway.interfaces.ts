import { MemberRole } from '../entities/room-member.entity';
export interface RoomPayload {
  roomId: string;
}
export interface MessagePayload {
  roomId: string;
  content: string;
}
export interface VideoChangePayload {
  roomId: string;
  videoUrl: string;
  videoTitle?: string;
}
export interface VideoSyncPayload {
  roomId: string;
  state: 'PLAYING' | 'PAUSED';
  timestamp: number;
}
export interface KickPayload {
  roomId: string;
  targetUserId: string;
}
export interface SocketContext {
  userId: string;
  roomId?: string;
  nickname?: string;
  role?: MemberRole;
}