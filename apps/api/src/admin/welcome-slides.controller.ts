import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { UserRole } from '@ktb/shared-types';
import { AuthGuard } from '../auth/guards/auth.guard';
import { Roles } from '../authorization/decorators/roles.decorator';
import { RolesGuard } from '../authorization/guards/roles.guard';
import { PROFILE_PHOTO_MAX_BYTES } from '../identity/profile-photo.service';
import { WelcomeSlidesService } from './welcome-slides.service';

const formBool = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;
const formInt = ({ value }: { value: unknown }) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

const slideImageUpload = FileInterceptor('file', {
  limits: { fileSize: PROFILE_PHOTO_MAX_BYTES, files: 1, fields: 15, fieldSize: 8192 },
});

class CreateWelcomeSlideDto {
  @IsString() @MaxLength(120) title!: string;
  @IsString() @MaxLength(500) description!: string;
  @IsOptional() @Transform(formBool) @IsBoolean() isVisible?: boolean;
  @IsOptional() @Transform(formInt) @IsInt() @Min(0) @Max(10000) sortOrder?: number;
}

class UpdateWelcomeSlideDto {
  @IsOptional() @IsString() @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsBoolean() isVisible?: boolean;
  @IsOptional() @IsInt() @Min(0) @Max(10000) sortOrder?: number;
}

@ApiTags('Public Welcome Carousel')
@Controller('public/welcome-slides')
export class PublicWelcomeSlidesController {
  constructor(private readonly slides: WelcomeSlidesService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=30')
  list() {
    return this.slides.listPublic();
  }

  @Get(':id/image')
  @Header('Cache-Control', 'public, max-age=86400, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  async image(@Param('id', ParseUUIDPipe) id: string) {
    const file = await this.slides.slideImage(id, true);
    return new StreamableFile(file.bytes, {
      type: file.contentType,
      disposition: `inline; filename="${file.fileName}"`,
    });
  }
}

@ApiTags('Central Super Admin')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
@Controller('admin/welcome-slides')
export class AdminWelcomeSlidesController {
  constructor(private readonly slides: WelcomeSlidesService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  list() {
    return this.slides.listAdmin();
  }

  @Post()
  @UseInterceptors(slideImageUpload)
  create(@Body() dto: CreateWelcomeSlideDto, @UploadedFile() file?: { buffer: Buffer }) {
    return this.slides.createSlide(dto, file);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateWelcomeSlideDto) {
    return this.slides.updateSlide(id, dto);
  }

  @Put(':id/image')
  @UseInterceptors(slideImageUpload)
  uploadImage(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    return this.slides.uploadImage(id, file);
  }

  @Delete(':id/image')
  removeImage(@Param('id', ParseUUIDPipe) id: string) {
    return this.slides.removeImage(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.slides.deleteSlide(id);
  }

  @Get(':id/image')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async image(@Param('id', ParseUUIDPipe) id: string) {
    const file = await this.slides.slideImage(id, false);
    return new StreamableFile(file.bytes, {
      type: file.contentType,
      disposition: `attachment; filename="${file.fileName}"`,
    });
  }
}
