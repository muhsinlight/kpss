import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { Readable } from 'stream';

@Injectable()
export class R2StorageService {
  private readonly logger = new Logger(R2StorageService.name);
  private readonly s3: S3Client;

  private readonly bucketName: string;
  private readonly publicUrl?: string;
  private readonly endpoint: string;

  constructor(private readonly configService: ConfigService) {
    const accessKeyId = this.getConfig('R2_ACCESS_KEY_ID');
    const secretAccessKey = this.getConfig('R2_SECRET_ACCESS_KEY');
    this.endpoint = this.getConfig('R2_ENDPOINT');
    this.bucketName = this.getConfig('R2_BUCKET_NAME');
    this.publicUrl = this.configService.get<string>('R2_PUBLIC_URL');

    this.s3 = new S3Client({
      region: 'auto',
      endpoint: this.endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }
  async uploadFile(
    fileBuffer: Buffer,
    fileName: string,
    contentType: string,
  ): Promise<string> {
    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: fileName,
          Body: fileBuffer,
          ContentType: contentType,
        }),
      );

      return this.buildFileUrl(fileName);
    } catch (error: any) {
      this.handleError('upload', fileName, error);
    }
  }

  async listFiles(prefix: string): Promise<string[]> {
    try {
      const response = await this.s3.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          Prefix: prefix,
        }),
      );

      return (response.Contents ?? [])
        .map((item) => item.Key)
        .filter((key): key is string => Boolean(key));
    } catch (error: any) {
      this.handleError('list', prefix, error);
    }
  }

  async getFile(key: string): Promise<Readable> {
    try {
      const response = await this.s3.send(
        new GetObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );

      if (!response.Body) {
        throw new InternalServerErrorException('File body is empty');
      }

      return response.Body as Readable;
    } catch (error: any) {
      this.handleError('get', key, error);
    }
  }

  getPublicUrl(fileName: string): string {
    return this.buildFileUrl(fileName);
  }
  
  private buildFileUrl(fileName: string): string {
    if (this.publicUrl) {
      return `${this.publicUrl}/${fileName}`;
    }
    return `${this.endpoint}/${this.bucketName}/${fileName}`;
  }

  private getConfig(key: string): string {
    const value = this.configService.get<string>(key);
    if (!value) {
      throw new Error(`Missing config: ${key}`);
    }
    return value;
  }

  private handleError(action: string, target: string, error: any): never {
    this.logger.error(`R2 ${action} failed for ${target}`, error?.stack || error);

    throw new InternalServerErrorException(
      `R2 ${action} operation failed`,
    );
  }
}