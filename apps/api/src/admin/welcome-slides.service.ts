import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DataSource } from 'typeorm';
import { prepareProfilePhoto } from '../identity/profile-photo.service';

export interface WelcomeSlideRow {
  id: string;
  slideKey: string | null;
  isDefault: boolean;
  title: string;
  description: string;
  hasImage: boolean;
  imageVersion: string | null;
  isVisible: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWelcomeSlideInput {
  title: string;
  description: string;
  isVisible?: boolean;
  sortOrder?: number;
}

export interface UpdateWelcomeSlideInput {
  title?: string;
  description?: string;
  isVisible?: boolean;
  sortOrder?: number;
}

function isPngBuffer(buf: Buffer): boolean {
  return (
    buf.length > 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  );
}

@Injectable()
export class WelcomeSlidesService {
  constructor(private readonly db: DataSource) {}

  private async prepareSlideImage(upload?: { buffer: Buffer }): Promise<{
    bytes: Buffer;
    version: string;
  }> {
    if (!upload?.buffer?.length) {
      throw new BadRequestException('Choose a PNG, JPEG, or WebP image to upload');
    }
    if (upload.buffer.length > 5 * 1024 * 1024) {
      throw new BadRequestException('Slide image must be 5 MB or smaller');
    }
    // Preserve transparent PNGs directly; normalize JPEG/WebP via prepareProfilePhoto.
    const bytes = isPngBuffer(upload.buffer)
      ? upload.buffer
      : await prepareProfilePhoto(upload.buffer, false);
    const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    return { bytes, version };
  }

  async listPublic() {
    const rows: WelcomeSlideRow[] = await this.db.query(
      `SELECT id, slide_key AS "slideKey", is_default AS "isDefault",
        title, description, (image_png IS NOT NULL) AS "hasImage",
        image_version AS "imageVersion", is_visible AS "isVisible",
        sort_order AS "sortOrder", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM welcome_carousel_slides
       WHERE is_visible = true
       ORDER BY sort_order ASC, created_at ASC`,
    );
    return {
      items: rows.map((row) => ({
        ...row,
        imageUrl: row.hasImage
          ? `/api/public/welcome-slides/${row.id}/image?v=${row.imageVersion ?? '1'}`
          : null,
      })),
    };
  }

  async listAdmin() {
    const rows: WelcomeSlideRow[] = await this.db.query(
      `SELECT id, slide_key AS "slideKey", is_default AS "isDefault",
        title, description, (image_png IS NOT NULL) AS "hasImage",
        image_version AS "imageVersion", is_visible AS "isVisible",
        sort_order AS "sortOrder", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM welcome_carousel_slides
       ORDER BY sort_order ASC, created_at ASC`,
    );
    return { items: rows };
  }

  async createSlide(dto: CreateWelcomeSlideInput, upload?: { buffer: Buffer }) {
    const title = dto.title.trim();
    const description = dto.description.trim();
    if (!title || !description) {
      throw new BadRequestException('Enter both a slide title and description');
    }
    const image = upload?.buffer?.length ? await this.prepareSlideImage(upload) : null;
    const isVisible = dto.isVisible !== false;
    const [{ nextOrder }] = await this.db.query(
      `SELECT COALESCE(MAX(sort_order), 0)::int + 1 AS "nextOrder" FROM welcome_carousel_slides`,
    );
    const sortOrder = dto.sortOrder ?? nextOrder;
    const [created] = await this.db.query(
      `INSERT INTO welcome_carousel_slides
         (is_default, title, description, image_png, image_version, is_visible, sort_order)
       VALUES (false, $1, $2, $3, $4, $5, $6)
       RETURNING id, slide_key AS "slideKey", is_default AS "isDefault",
         title, description, (image_png IS NOT NULL) AS "hasImage",
         image_version AS "imageVersion", is_visible AS "isVisible",
         sort_order AS "sortOrder", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [title, description, image?.bytes ?? null, image?.version ?? null, isVisible, sortOrder],
    );
    return created;
  }

  async updateSlide(id: string, dto: UpdateWelcomeSlideInput) {
    const [existing] = await this.db.query(
      'SELECT id, title, description, is_visible, sort_order FROM welcome_carousel_slides WHERE id=$1',
      [id],
    );
    if (!existing) throw new NotFoundException('Slide not found');

    const title = dto.title !== undefined ? dto.title.trim() : existing.title;
    const description =
      dto.description !== undefined ? dto.description.trim() : existing.description;
    if (!title || !description) {
      throw new BadRequestException('Title and description cannot be empty');
    }
    const isVisible = dto.isVisible !== undefined ? dto.isVisible : existing.is_visible;
    const sortOrder = dto.sortOrder !== undefined ? dto.sortOrder : existing.sort_order;

    const [updated] = await this.db.query(
      `UPDATE welcome_carousel_slides
       SET title=$2, description=$3, is_visible=$4, sort_order=$5, updated_at=now()
       WHERE id=$1
       RETURNING id, slide_key AS "slideKey", is_default AS "isDefault",
         title, description, (image_png IS NOT NULL) AS "hasImage",
         image_version AS "imageVersion", is_visible AS "isVisible",
         sort_order AS "sortOrder", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [id, title, description, isVisible, sortOrder],
    );
    return updated;
  }

  async uploadImage(id: string, upload?: { buffer: Buffer }) {
    const { bytes, version } = await this.prepareSlideImage(upload);
    const [updated] = await this.db.query(
      `UPDATE welcome_carousel_slides
       SET image_png=$2, image_version=$3, updated_at=now()
       WHERE id=$1
       RETURNING id, image_version AS "imageVersion"`,
      [id, bytes, version],
    );
    if (!updated) throw new NotFoundException('Slide not found');
    return { ok: true, imageVersion: updated.imageVersion };
  }

  async removeImage(id: string) {
    const [updated] = await this.db.query(
      `UPDATE welcome_carousel_slides
       SET image_png=NULL, image_version=NULL, updated_at=now()
       WHERE id=$1
       RETURNING id`,
      [id],
    );
    if (!updated) throw new NotFoundException('Slide not found');
    return { ok: true };
  }

  async deleteSlide(id: string) {
    const [existing] = await this.db.query(
      'SELECT id, is_default FROM welcome_carousel_slides WHERE id=$1',
      [id],
    );
    if (!existing) throw new NotFoundException('Slide not found');
    if (existing.is_default) {
      throw new ConflictException(
        'Built-in slides cannot be deleted; uncheck "Show in carousel" to hide them instead.',
      );
    }
    await this.db.query('DELETE FROM welcome_carousel_slides WHERE id=$1', [id]);
    return { deleted: true };
  }

  async slideImage(id: string, publicOnly: boolean) {
    const [row] = await this.db.query(
      `SELECT image_png, image_version FROM welcome_carousel_slides
       WHERE id=$1 ${publicOnly ? 'AND is_visible=true' : ''}`,
      [id],
    );
    if (!row?.image_png) throw new NotFoundException('Slide image not found');
    const bytes = row.image_png as Buffer;
    const contentType = isPngBuffer(bytes) ? 'image/png' : 'image/jpeg';
    return {
      bytes,
      contentType,
      fileName: `welcome-slide-${id}.${contentType === 'image/png' ? 'png' : 'jpg'}`,
    };
  }
}
