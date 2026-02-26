import { Injectable } from '@nestjs/common';
import { GeminiService } from './gemini.service';

@Injectable()
export class ChatService {
  constructor(private readonly geminiService: GeminiService) {}

  /**
   * Helper used by the WebSocket gateway to decide whether a user should be
   * allowed into a room.  Business logic belongs here (database lookups,
   * relationship checks, etc.).  For now we grant everything except we
   * illustrate where you would plug in real authorization.
   */
  async canJoinRoom(userId: string, roomId: string): Promise<boolean> {
    // AI rooms are ephemeral and everyone who gets a token may join their
    // own AI session.
    if (roomId.startsWith('ai_')) {
      return true;
    }

    // TODO: Replace with your own permission logic.  Example ideas:
    //  - roomId is a UUID stored in a `chat_rooms` table with a list of
    //    allowed user IDs
    //  - expect roomId to be a sorted concatenation of two user IDs and
    //    verify the requesting user is one of them
    //  - check that the user has been invited by the current occupant
    // The guard above already ensures the socket has a valid JWT, so ``userId``
    // is the authenticated subject.  If the check fails we will reject the
    // join attempt in the gateway.
    return true;
  }

  async getChatResponse(prompt: string): Promise<{ reply: string; model: string }> {
    const enrichedPrompt = `
      Sen bir KPSS akıllı çalışma asistanısın.
      Kullanıcıdan gelen mesaj:
      "${prompt}"
      
      Cevabını sade, açıklayıcı ve motive edici şekilde ver.
    `;
    const response = await this.geminiService.generateResponse(enrichedPrompt);
    return {
      reply: response.text,
      model: response.model,
    };
  }
}
