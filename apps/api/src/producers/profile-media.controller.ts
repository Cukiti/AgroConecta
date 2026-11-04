import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  mediaQuerySchema,
  uuidSchema,
  mediaUploadFieldsSchema,
  type MediaQuery,
  type MediaUploadFields,
} from '@agroconecta/contracts';
import { AuthService, type AuthContext } from '../auth/auth.service';
import { AuthError } from '../auth/auth.error';
import {
  SessionGuard,
  CsrfGuard,
  Roles,
  ProducerWrite,
  sessionToken,
  type AuthRequest,
} from '../auth/auth.guards';
import { ContractValidationPipe as V } from '../contracts/contract-validation.pipe';
import { ProfileMediaService, UploadOriginGuard } from './profile-media.service';

@Controller('api/v1/producer/media')
export class ProfileMediaController {
  constructor(private readonly media: ProfileMediaService) {}
  @Post()
  @Roles('producer')
  @ProducerWrite()
  @UseGuards(SessionGuard, CsrfGuard, UploadOriginGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, parts: 2, fieldSize: 40 },
    }),
  )
  upload(
    @Req() request: AuthRequest,
    @UploadedFile() file: Express.Multer.File,
    @Body(new V(mediaUploadFieldsSchema)) input: MediaUploadFields,
  ) {
    return this.media.upload(request.auth!, file, input.purpose);
  }
}
@Controller('api/v1/media')
export class MediaController {
  constructor(
    private readonly media: ProfileMediaService,
    private readonly auth: AuthService,
  ) {}
  @Get(':id')
  async read(
    @Req() request: AuthRequest,
    @Res() response: Response,
    @Param('id', new V(uuidSchema)) id: string,
    @Query(new V(mediaQuerySchema)) query: MediaQuery,
  ) {
    let context: AuthContext | undefined;
    if (sessionToken(request)) {
      try {
        context = await this.auth.authenticate(sessionToken(request));
      } catch (error) {
        if (!(error instanceof AuthError) || error.getStatus() !== 401) throw error;
      }
    }
    const bytes = await this.media.read(id, query.variant, context);
    response
      .set({
        'Content-Type': 'image/webp',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Disposition': 'inline',
        'Referrer-Policy': 'no-referrer',
      })
      .send(bytes);
  }
}
