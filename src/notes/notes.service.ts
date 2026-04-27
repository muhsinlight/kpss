import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { NoteFolder } from './entities/folder.entity';
import { UserNote } from './entities/user-note.entity';
import { User } from '../users/user.entity';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(NoteFolder)
    private folderRepo: Repository<NoteFolder>,
    @InjectRepository(UserNote)
    private noteRepo: Repository<UserNote>
  ) {}

  async createFolder(user: User, name: string, parentId?: string) {
    const folder = this.folderRepo.create({
      name,
      user,
      parent: parentId ? { id: parentId } : undefined
    });
    return this.folderRepo.save(folder);
  }

  async createNote(user: User, folderId: string, title: string, content: string) {
    const folder = folderId ? await this.folderRepo.findOne({ where: { id: folderId, user: { id: user.id } } }) : null;
    
    const note = this.noteRepo.create({
      title,
      content,
      user,
      folder: folder || undefined
    });
    return this.noteRepo.save(note);
  }

  async getMyFolders(userId: string) {
    return this.folderRepo.find({
      where: { user: { id: userId }, parent: IsNull() },
      relations: ['children', 'notes']
    });
  }

  async getNote(noteId: string, userId: string) {
    const note = await this.noteRepo.findOne({
      where: { id: noteId },
      relations: ['user']
    });

    if (!note) throw new NotFoundException('Not bulunamadı');
    if (note.user.id !== userId && !note.isShared) {
      throw new ForbiddenException('Bu nota erişim izniniz yok');
    }

    return note;
  }

  async shareNote(noteId: string, userId: string) {
    const note = await this.noteRepo.findOne({ where: { id: noteId, user: { id: userId } } });
    if (!note) throw new NotFoundException('Not bulunamadı');

    if (!note.shareCode) {
      note.shareCode = Math.random().toString(36).substring(2, 10).toUpperCase();
      note.isShared = true;
      await this.noteRepo.save(note);
    }

    return { shareCode: note.shareCode };
  }

  async importNote(user: User, shareCode: string, targetFolderId?: string) {
    const originalNote = await this.noteRepo.findOne({ where: { shareCode: shareCode.toUpperCase() } });
    if (!originalNote) throw new NotFoundException('Geçersiz paylaşım kodu');

    // Hedef klasör kontrolü
    const folder = targetFolderId ? await this.folderRepo.findOne({ where: { id: targetFolderId, user: { id: user.id } } }) : null;

    const newNote = this.noteRepo.create({
      title: `${originalNote.title} (Kopya)`,
      content: originalNote.content,
      user: user,
      folder: folder || undefined,
      isShared: false // Kopyalanan not varsayılan olarak paylaşılmaz
    });

    return this.noteRepo.save(newNote);
  }

  async deleteNote(noteId: string, userId: string) {
    const note = await this.noteRepo.findOne({ where: { id: noteId, user: { id: userId } } });
    if (!note) throw new NotFoundException('Not bulunamadı veya silme yetkiniz yok');
    return this.noteRepo.remove(note);
  }

  async deleteFolder(folderId: string, userId: string) {
    const folder = await this.folderRepo.findOne({ where: { id: folderId, user: { id: userId } } });
    if (!folder) throw new NotFoundException('Klasör bulunamadı veya silme yetkiniz yok');
    return this.folderRepo.remove(folder);
  }
}
