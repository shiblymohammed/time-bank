import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';

export class CreateOrgProposalDto {
  @ApiProperty({ description: 'Category UUID for proposal' })
  @IsString()
  @Matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, {
    message: '$property must be a UUID',
  })
  @IsNotEmpty()
  categoryId!: string;

  @ApiProperty({ example: 'Canal Embankment Cleanup Drive' })
  @IsString()
  @IsNotEmpty()
  @Length(3, 150)
  proposedName!: string;

  @ApiProperty({ example: 'Cleaning community drainage channels before monsoon' })
  @IsString()
  @IsNotEmpty()
  // Description may contain a resized JPEG data URI for the proposed service image.
  @Length(10, 100_000)
  description!: string;

  @ApiProperty({ example: 'High demand in ward 4 due to seasonal flood risk' })
  @IsString()
  @IsNotEmpty()
  @Length(10, 1000)
  justification!: string;

  @ApiPropertyOptional({ example: 3, default: 1 })
  @IsInt()
  @Min(1)
  @IsOptional()
  suggestedMinVolunteers?: number;

  @ApiPropertyOptional({ example: false, default: false })
  @IsBoolean()
  @IsOptional()
  isHazardousPhysical?: boolean;
}
