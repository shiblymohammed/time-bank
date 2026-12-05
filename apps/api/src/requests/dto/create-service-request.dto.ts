import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsISO8601,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CreationChannel, UrgencyType } from '@ktb/shared-types';

const PG_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class CreateServiceRequestDto {
  @ApiPropertyOptional({
    description:
      'Exact maximum from the server credit quote; required for a volunteer self-request.',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value,
  )
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(1000)
  acceptedCreditLimit?: number;

  @ApiProperty({ description: 'OrganizationServiceCatalog UUID' })
  @IsString()
  @Matches(PG_UUID, { message: '$property must be a UUID' })
  @IsNotEmpty()
  serviceCatalogId!: string;

  @ApiPropertyOptional({
    description: 'Optional verified volunteer membership UUID to prioritize first in matching',
  })
  @IsString()
  @Matches(PG_UUID, { message: '$property must be a UUID' })
  @IsOptional()
  preferredVolunteerMembershipId?: string;

  @ApiPropertyOptional({
    description: 'Optional client idempotency key to prevent double bookings',
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  idempotencyKey?: string;

  @ApiPropertyOptional({
    description:
      'Beneficiary organization membership UUID (mandatory if created by Caregiver or Coordinator)',
  })
  @IsString()
  @Matches(PG_UUID, { message: '$property must be a UUID' })
  @IsOptional()
  beneficiaryMembershipId?: string;

  @ApiPropertyOptional({
    description: 'CaregiverAuthorization UUID (mandatory if creationChannel is CAREGIVER_PROXY)',
  })
  @IsString()
  @Matches(PG_UUID, { message: '$property must be a UUID' })
  @IsOptional()
  caregiverAuthorizationId?: string;

  @ApiPropertyOptional({
    enum: CreationChannel,
    default: CreationChannel.DIRECT_BENEFICIARY,
  })
  @IsEnum(CreationChannel)
  @IsOptional()
  creationChannel?: CreationChannel;

  @ApiProperty({ enum: UrgencyType, default: UrgencyType.IMMEDIATE })
  @IsEnum(UrgencyType)
  @IsNotEmpty()
  urgency!: UrgencyType;

  @ApiProperty({
    example: '2026-10-20T10:00:00.000Z',
    description: 'Scheduled start time ISO string',
  })
  @IsISO8601()
  @IsNotEmpty()
  scheduledStartTime!: string;

  @ApiPropertyOptional({
    example: 60,
    default: 60,
    description: 'Expected duration in minutes (15 to 480)',
  })
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value,
  )
  @IsInt()
  @Min(15)
  @Max(480)
  @IsOptional()
  expectedDurationMinutes?: number;

  // Mandatory Manual Location Fields (D#59, FR-SVC-02)
  @ApiProperty({
    example: 'Taluk Hospital OP Counter, Kottakkal',
    description: 'Mandatory manually entered location text (never auto-filled from profile)',
  })
  @IsString()
  @IsNotEmpty()
  @Length(5, 500)
  locationAddressText!: string;

  @ApiProperty({ example: '14', description: 'Municipal ward number' })
  @IsString()
  @IsNotEmpty()
  @Length(1, 20)
  locationWardNumber!: string;

  @ApiPropertyOptional({ example: 'Near Main Pharmacy Counter' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  locationLandmark?: string;

  @ApiProperty({ example: '676503', description: '6-digit Indian PIN code' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[1-9][0-9]{5}$/, { message: 'Must be a valid 6-digit Indian PIN code' })
  locationPostalCode!: string;

  @ApiPropertyOptional({ example: 10.9982, description: 'Optional transient map pin latitude' })
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value,
  )
  @IsNumber()
  @Min(8.0)
  @Max(38.0)
  @IsOptional()
  locationLat?: number;

  @ApiPropertyOptional({ example: 75.9921, description: 'Optional transient map pin longitude' })
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value,
  )
  @IsNumber()
  @Min(68.0)
  @Max(98.0)
  @IsOptional()
  locationLng?: number;

  @ApiPropertyOptional({ description: 'Show an approximate pin to approved local volunteers' })
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  @IsOptional()
  shareNearbyPin?: boolean;

  @ApiPropertyOptional({ example: 'Needs wheelchair assistance from parking lot' })
  @IsString()
  @IsOptional()
  beneficiaryNotes?: string;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'Allows cross-org volunteers for community drives (ITB-006)',
  })
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  @IsOptional()
  allowsCrossOrgVolunteers?: boolean;
}
