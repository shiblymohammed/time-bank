import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  ParseUUIDPipe,
  ForbiddenException,
  NotFoundException,
  Optional,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { PROFILE_PHOTO_MAX_BYTES, ProfilePhotoService } from '../identity/profile-photo.service';
import { CreationChannel, UserRole } from '@ktb/shared-types';

import { RequestsService } from './requests.service';
import { CreateServiceRequestDto } from './dto/create-service-request.dto';
import { CancelServiceRequestDto } from './dto/cancel-service-request.dto';
import { RescheduleServiceRequestDto } from './dto/reschedule-service-request.dto';
import { ConfirmServiceCompletionDto } from './dto/confirm-service-completion.dto';
import { DisputeServiceCompletionDto } from './dto/dispute-service-completion.dto';
import { ResolveServiceReviewDto } from './dto/resolve-service-review.dto';
import { RequestQueryDto } from './dto/request-query.dto';
import { RequestCreditQuoteDto } from './dto/request-credit-quote.dto';

import { AuthGuard } from '../auth/guards/auth.guard';
import { OrganizationAccessGuard } from '../authorization/guards/organization-access.guard';
import { CurrentUserId } from '../authorization/decorators/current-user.decorator';

@ApiTags('Service Requests')
@ApiBearerAuth('JWT-auth')
@Controller('organizations/:id/requests')
export class RequestsController {
  constructor(
    private readonly requestsService: RequestsService,
    @Optional() private readonly photos?: ProfilePhotoService,
  ) {}

  @Get('credit-quote')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Quote the maximum for a volunteer credit-backed self-request' })
  creditQuote(
    @Param('id', ParseUUIDPipe) orgId: string,
    @CurrentUserId() userId: string,
    @Query() dto: RequestCreditQuoteDto,
  ) {
    return this.requestsService.creditQuote(
      orgId,
      userId,
      dto.serviceCatalogId,
      dto.expectedDurationMinutes,
    );
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: PROFILE_PHOTO_MAX_BYTES, files: 1, fields: 24 },
    }),
  )
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({
    summary: 'Create service request with mandatory manual location (D#8, D#59, D#60, D#61)',
  })
  @ApiResponse({ status: 201, description: 'Request created and candidate matching initiated' })
  async createRequest(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Body() dto: CreateServiceRequestDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
    @UploadedFile() photo?: { buffer: Buffer },
  ) {
    const context = (req as any).organizationMembership;
    if (
      dto.creationChannel === CreationChannel.COORDINATOR_ON_BEHALF &&
      !context?.isSuperAdmin &&
      !context?.roles?.some((role: UserRole) =>
        [UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN].includes(role),
      )
    ) {
      throw new ForbiddenException(
        'Coordinator or administrator role required for on-behalf requests',
      );
    }
    const ip = req.ip ?? req.socket.remoteAddress;
    const idempotencyHeader = req.headers?.['x-idempotency-key'];
    if (typeof idempotencyHeader === 'string' && !dto.idempotencyKey) {
      dto.idempotencyKey = idempotencyHeader;
    }
    return this.requestsService.createRequest(organizationId, userId, dto, ip, photo);
  }

  @Get()
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'List organization requests with pagination and status filters' })
  @ApiResponse({ status: 200, description: 'Requests retrieved' })
  async listRequests(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Query() query: RequestQueryDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    return this.requestsService.listRequests(organizationId, userId, membershipContext, query);
  }

  @Get(':requestId/photo')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  async requestPhoto(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('requestId', ParseUUIDPipe) id: string,
    @CurrentUserId() user: string,
    @Res() response: Response,
  ) {
    const bytes = await this.requestsService.requestPhoto(org, id, user);
    response.set({
      'Cache-Control': 'private, no-store',
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
    });
    return response.send(bytes);
  }

  @Get(':requestId/participant-photo/:membershipId')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  async participantPhoto(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('requestId', ParseUUIDPipe) id: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUserId() user: string,
    @Res() response: Response,
  ) {
    const owner = await this.requestsService.requestParticipantPhotoOwner(org, id, user, membershipId);
    if (!this.photos) throw new NotFoundException('No participant photo');
    const bytes = await this.photos.read(owner);
    response.set({
      'Cache-Control': 'private, no-store',
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
    });
    return response.send(bytes);
  }

  @Post(':requestId/voice-note')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 4 },
    }),
  )
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Upload an audio voice instruction for a service request' })
  async uploadVoiceNote(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('requestId', ParseUUIDPipe) id: string,
    @CurrentUserId() user: string,
    @Body('durationSeconds') durationSeconds?: string,
    @UploadedFile() audio?: { buffer: Buffer; mimetype?: string },
  ) {
    return this.requestsService.uploadVoiceNote(
      org,
      id,
      user,
      audio?.buffer,
      Number(durationSeconds ?? 0),
    );
  }

  @Get(':requestId/voice-note')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Stream the audio voice instruction for a service request' })
  async requestVoiceNote(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('requestId', ParseUUIDPipe) id: string,
    @CurrentUserId() user: string,
    @Res() response: Response,
  ) {
    const note = await this.requestsService.requestVoiceNote(org, id, user);
    response.set({
      'Cache-Control': 'private, no-store',
      'Content-Type': note.mimeType,
      'X-Content-Type-Options': 'nosniff',
    });
    return response.send(note.audio);
  }

  @Get(':requestId')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Get service request details and assignment status' })
  @ApiResponse({ status: 200, description: 'Request retrieved' })
  async getRequest(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const request = await this.requestsService.getRequestById(
      organizationId,
      requestId,
      userId,
      membershipContext,
      req.ip ?? req.socket.remoteAddress,
    );
    return { ...request, ...await this.requestsService.requestVoiceMetadata(requestId) };
  }

  @Post(':requestId/cancel')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Cancel service request (D#29, D#62)' })
  @ApiResponse({ status: 200, description: 'Request cancelled' })
  async cancelRequest(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() dto: CancelServiceRequestDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.requestsService.cancelRequest(
      organizationId,
      requestId,
      userId,
      membershipContext,
      dto,
      ip,
    );
  }

  @Post(':requestId/reschedule')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Reschedule service request (D#62)' })
  @ApiResponse({ status: 200, description: 'Request rescheduled' })
  async rescheduleRequest(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() dto: RescheduleServiceRequestDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.requestsService.rescheduleRequest(
      organizationId,
      requestId,
      userId,
      membershipContext,
      dto,
      ip,
    );
  }

  @Post(':requestId/assignments/:assignmentId/confirm')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({
    summary: 'Confirm that a volunteer finished the service',
    description:
      'The beneficiary, an authorized caregiver or a coordinator confirms; never the volunteer.',
  })
  @ApiResponse({ status: 201, description: 'Service confirmed' })
  @ApiResponse({ status: 403, description: 'Not allowed to confirm, or confirming own service' })
  @ApiResponse({ status: 409, description: 'Not finished yet, or already confirmed' })
  async confirmCompletion(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: ConfirmServiceCompletionDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.requestsService.confirmCompletion(
      organizationId,
      requestId,
      assignmentId,
      userId,
      membershipContext,
      dto,
      ip,
    );
  }

  @Post(':requestId/assignments/:assignmentId/dispute')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({
    summary: 'Report that a finished service was not given as described',
    description: 'No credits are paid until a coordinator decides.',
  })
  @ApiResponse({ status: 201, description: 'Sent to a coordinator' })
  async disputeCompletion(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: DisputeServiceCompletionDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.requestsService.disputeCompletion(
      organizationId,
      requestId,
      assignmentId,
      userId,
      membershipContext,
      dto,
      ip,
    );
  }

  @Post(':requestId/assignments/:assignmentId/resolve')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({
    summary: 'Coordinator decision on a reviewed visit, or one stuck in progress',
    description: 'Never the volunteer, the beneficiary, or whoever asked for the review.',
  })
  @ApiResponse({ status: 201, description: 'Decision recorded' })
  async resolveServiceReview(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: ResolveServiceReviewDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.requestsService.resolveServiceReview(
      organizationId,
      requestId,
      assignmentId,
      userId,
      membershipContext,
      dto,
      ip,
    );
  }
}
