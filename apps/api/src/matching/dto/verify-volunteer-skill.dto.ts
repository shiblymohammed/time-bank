import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';
import { SkillVerificationStatus } from '@ktb/shared-types';

const PG_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class VerifyVolunteerSkillDto {
  @ApiProperty({ description: 'Organization membership UUID of volunteer' })
  @IsString()
  @Matches(PG_UUID, { message: '$property must be a UUID' })
  @IsNotEmpty()
  membershipId!: string;

  @ApiProperty({ example: 'FIRST_AID' })
  @IsString()
  @IsNotEmpty()
  skillCode!: string;

  @ApiProperty({ enum: SkillVerificationStatus, default: SkillVerificationStatus.VERIFIED })
  @IsEnum(SkillVerificationStatus)
  @IsNotEmpty()
  status!: SkillVerificationStatus;

  @ApiPropertyOptional({ example: 'Red Cross certified training verified' })
  @IsString()
  @IsOptional()
  verificationNotes?: string;

  @ApiPropertyOptional({ description: 'Optional verification document UUID' })
  @IsString()
  @Matches(PG_UUID, { message: '$property must be a UUID' })
  @IsOptional()
  documentId?: string;
}
