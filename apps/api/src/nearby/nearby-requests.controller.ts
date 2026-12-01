import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthGuard } from '../auth/guards/auth.guard';
import { OrganizationAccessGuard } from '../authorization/guards/organization-access.guard';
import { CurrentUserId } from '../authorization/decorators/current-user.decorator';
import { NearbySessionGuard } from './nearby-session.guard';
import { NearbyRequestsQueryDto } from './nearby.dto';
import { NearbyRequestsService } from './nearby-requests.service';
import { AcceptVolunteerOfferDto } from '../matching/dto/accept-volunteer-offer.dto';

@Controller('organizations/:id/requests')
@UseGuards(AuthGuard, OrganizationAccessGuard)
export class StaffRequestMemberPhotoController {
  constructor(private readonly feed: NearbyRequestsService) {}

  @Get(':requestId/member-photo')
  async memberPhoto(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUserId() user: string,
    @Res() response: Response,
  ) {
    const bytes = await this.feed.staffMemberPhoto(org, user, requestId);
    response.set({
      'Cache-Control': 'private, no-store',
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
    });
    return response.send(bytes);
  }
}

@Controller('organizations/:id/community/nearby/requests')
@UseGuards(AuthGuard, NearbySessionGuard, OrganizationAccessGuard)
export class NearbyRequestsController {
  constructor(private readonly feed: NearbyRequestsService) {}
  @Get()
  list(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Query() query: NearbyRequestsQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.set('Cache-Control', 'private, no-store');
    return this.feed.list(org, user, query);
  }
  @Post(':token/accept')
  accept(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('token') token: string,
    @CurrentUserId() user: string,
    @Body() dto: AcceptVolunteerOfferDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.set('Cache-Control', 'private, no-store');
    return this.feed.accept(org, user, token, dto, request.ip);
  }
  @Get(':token/photo')
  async photo(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('token') token: string,
    @CurrentUserId() user: string,
    @Res() response: Response,
  ) {
    return this.send(response, await this.feed.image(org, user, token, 'request'));
  }
  @Get(':token/member-photo')
  async memberPhoto(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('token') token: string,
    @CurrentUserId() user: string,
    @Res() response: Response,
  ) {
    return this.send(response, await this.feed.image(org, user, token, 'member'));
  }
  @Get(':token/voice-note')
  async voiceNote(
    @Param('id', ParseUUIDPipe) org: string,
    @Param('token') token: string,
    @CurrentUserId() user: string,
    @Res() response: Response,
  ) {
    const note = await this.feed.voiceNote(org, user, token);
    response.set({
      'Cache-Control': 'private, no-store',
      'Content-Type': note.mimeType,
      'X-Content-Type-Options': 'nosniff',
    });
    return response.send(note.audio);
  }
  private send(response: Response, bytes: Buffer) {
    response.set({
      'Cache-Control': 'private, no-store',
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
    });
    return response.send(bytes);
  }
}
