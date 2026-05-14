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
export interface VotePayload {
  roomId: string;
  question: string;
  options: string[];
}
export interface VoteActionPayload {
  roomId: string;
  optionIndex: number;
}
export interface ShareRequestPayload {
  roomId: string;
}
export interface SocketContext {
  userId: string;
  roomId?: string;
  username?: string;
  role?: MemberRole;
}
