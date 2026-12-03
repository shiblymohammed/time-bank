import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';
import { ServiceProposalStatus } from '@ktb/shared-types';

export class ReviewOrgProposalDto {
  @ApiProperty({ enum: [ServiceProposalStatus.APPROVED, ServiceProposalStatus.REJECTED] })
  @IsEnum(ServiceProposalStatus)
  @IsNotEmpty()
  status!: ServiceProposalStatus.APPROVED | ServiceProposalStatus.REJECTED;

  @ApiPropertyOptional({ example: 'Service duplicate of existing COMMUNITY_CLEANLINESS category' })
  @IsString()
  @IsOptional()
  rejectionReason?: string;

  @ApiPropertyOptional({ description: 'Resulting global service definition ID if approved' })
  @IsString()
  @Matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, {
    message: '$property must be a UUID',
  })
  @IsOptional()
  resultingGlobalServiceId?: string;
}
