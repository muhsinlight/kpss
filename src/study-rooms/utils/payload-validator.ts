export class PayloadValidator {
  static validateRoomId(roomId: any): string | null {
    if (!roomId || typeof roomId !== 'string') return null;
    const trimmed = roomId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
      return null;
    }
    return trimmed;
  }
  static validateContent(content: any, maxLength: number = 500): string | null {
    if (!content || typeof content !== 'string') return null;
    const trimmed = content.trim();
    if (trimmed.length === 0 || trimmed.length > maxLength) return null;
    return trimmed;
  }
  static validateVideoUrl(url: any): string | null {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    const youtubeRegex =
      /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/|shorts\/)|youtu\.be\/)[a-zA-Z0-9_-]+/;
    if (!youtubeRegex.test(trimmed)) return null;
    if (trimmed.length > 500) return null;
    return trimmed;
  }
  static validateVideoTitle(title: any): string {
    if (!title || typeof title !== 'string') return 'Video';
    const trimmed = title.trim();
    if (trimmed.length > 200) return trimmed.substring(0, 200);
    return trimmed || 'Video';
  }
  static validateTimestamp(timestamp: any): number | null {
    if (typeof timestamp !== 'number' || isNaN(timestamp)) return null;
    if (timestamp < 0 || timestamp > 86400) return null;
    return timestamp;
  }
  static validateVideoState(state: any): 'PLAYING' | 'PAUSED' | null {
    if (state !== 'PLAYING' && state !== 'PAUSED') return null;
    return state;
  }
}
