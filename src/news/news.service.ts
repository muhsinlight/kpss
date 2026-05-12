import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class NewsService {
  private readonly logger = new Logger(NewsService.name);
  private lastNews: any[] = [];

  constructor(private readonly configService: ConfigService) {}

  async getKpssNews() {
    try {
      const rssUrl = this.configService.get<string>('NEWS_RSS_URL');
      if (!rssUrl) throw new Error('NEWS_RSS_URL is not defined');
      
      const response = await fetch(rssUrl);
      if (!response.ok) throw new Error('RSS fetch failed');
      
      const xml = await response.text();
      const news = this.parseRss(xml);
      
      if (news && news.length > 0) {
        this.lastNews = news;
      }
      
      return news;
    } catch (error: any) {
      this.logger.error('Error fetching TRT news:', error.message);
      return this.lastNews; // Fallback to cached news
    }
  }

  private parseRss(xml: string) {
    const items = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;

    while ((match = itemRegex.exec(xml)) !== null && items.length < 5) {
      const content = match[1];
      const title = this.extractTag(content, 'title');
      const link = this.extractTag(content, 'link');
      const description = this.extractTag(content, 'description');
      const pubDate = this.extractTag(content, 'pubDate');
      const imageMatch = content.match(/<enclosure[^>]+url="([^"]+)"/);
      const image = imageMatch ? imageMatch[1] : null;

      items.push({
        id: Math.random().toString(36).substr(2, 9),
        title: this.cleanText(title),
        content: this.cleanText(description),
        link,
        date: pubDate,
        image,
        category: 'Güncel'
      });
    }

    return items;
  }

  private extractTag(content: string, tag: string) {
    const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`);
    const match = content.match(regex);
    return match ? match[1] : '';
  }

  private cleanText(text: string) {
    return text
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }
}
