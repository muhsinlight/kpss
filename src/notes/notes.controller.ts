import { Controller, Get, Post, Delete, Body, Param, UseGuards, Req, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { NotesService } from './notes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';
import { FileInterceptor } from '@nestjs/platform-express';
import { UseInterceptors, UploadedFile } from '@nestjs/common';

@Controller('notes')
@UseGuards(JwtAuthGuard)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post('voice')
  @UseInterceptors(FileInterceptor('audio'))
  async uploadVoiceNote(
    @Req() req: any,
    @Res() res: Response,
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title: string,
    @Body('folderId') folderId?: string
  ) {
    try {
      if (!file) {
        return errorResponse(res, 'Ses dosyası yüklenmedi');
      }
      const note = await this.notesService.createVoiceNote(
        req.user,
        file,
        title || `Sesli Not ${new Date().toLocaleString()}`,
        folderId
      );
      return successResponse(res, note, 'Sesli not başarıyla kaydedildi', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('folders')
  async createFolder(
    @Req() req: any,
    @Res() res: Response,
    @Body('name') name: string,
    @Body('parentId') parentId?: string
  ) {
    try {
      const folder = await this.notesService.createFolder(req.user, name, parentId);
      return successResponse(res, folder, 'Klasör oluşturuldu', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get('folders')
  async listFolders(@Req() req: any, @Res() res: Response) {
    try {
      const folders = await this.notesService.getMyFolders(req.user.id);
      return successResponse(res, folders, 'Klasör listesi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Delete('folders/:id')
  async deleteFolder(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      await this.notesService.deleteFolder(id, req.user.id);
      return successResponse(res, null, 'Klasör silindi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post()
  async createNote(
    @Req() req: any,
    @Res() res: Response,
    @Body('title') title: string,
    @Body('content') content: string,
    @Body('folderId') folderId: string
  ) {
    try {
      const note = await this.notesService.createNote(req.user, folderId, title, content);
      return successResponse(res, note, 'Not oluşturuldu', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get()
  async listNotes(@Req() req: any, @Res() res: Response) {
    try {
      const notes = await this.notesService.getMyNotes(req.user.id);
      return successResponse(res, notes, 'Not listesi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get(':id')
  async getNote(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      const note = await this.notesService.getNote(id, req.user.id);
      return successResponse(res, note, 'Not detayı');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post(':id/share')
  async shareNote(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      const result = await this.notesService.shareNote(id, req.user.id);
      return successResponse(res, result, 'Paylaşım kodu oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('import')
  async importNote(
    @Req() req: any,
    @Res() res: Response,
    @Body('shareCode') shareCode: string,
    @Body('folderId') folderId?: string
  ) {
    try {
      const note = await this.notesService.importNote(req.user, shareCode, folderId);
      return successResponse(res, note, 'Not başarıyla içe aktarıldı');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Delete(':id')
  async deleteNote(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      await this.notesService.deleteNote(id, req.user.id);
      return successResponse(res, null, 'Not silindi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
