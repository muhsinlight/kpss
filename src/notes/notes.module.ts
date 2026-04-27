import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';
import { NoteFolder } from './entities/folder.entity';
import { UserNote } from './entities/user-note.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NoteFolder, UserNote])],
  controllers: [NotesController],
  providers: [NotesService],
  exports: [NotesService],
})
export class NotesModule {}
