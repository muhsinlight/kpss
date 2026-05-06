export interface JoinRoomPayload {
  roomId: string;
}
export interface MessagePayload {
  roomId: string;
  message: string;
}
export interface GeminiResponse {
  text: string;
  model: string;
}
