import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { UserRole } from '@ktb/shared-types';

import { MatchingService } from './matching.service';
import { UpdateVolunteerAvailabilityDto } from './dto/update-volunteer-availability.dto';
import { VerifyVolunteerSkillDto } from './dto/verify-volunteer-skill.dto';
import { AcceptVolunteerOfferDto } from './dto/accept-volunteer-offer.dto';
import { DeclineVolunteerOfferDto } from './dto/decline-volunteer-offer.dto';
import { WithdrawVolunteerAssignmentDto } from './dto/withdraw-volunteer-assignment.dto';
import { FinishVolunteerAssignmentDto } from './dto/finish-volunteer-assignment.dto';
import { VisitOperationDto } from './dto/visit-operation.dto';
import {
  HandOverVisitDto,
  InviteTeammateDto,
  LeaveTeamVisitDto,
  StopReplacementSearchDto,
} from './dto/team-visit.dto';
import { CoordinatorDispatchDto } from './dto/coordinator-dispatch.dto';
import { DispatchVolunteerQueryDto } from './dto/dispatch-volunteer-query.dto';
import { CreateOperationalZoneDto } from './dto/create-operational-zone.dto';
import { UpdateOperationalZoneDto } from './dto/update-operational-zone.dto';
import { AssignVolunteerZoneDto } from './dto/assign-volunteer-zone.dto';

import { AuthGuard } from '../auth/guards/auth.guard';
import { OrganizationAccessGuard } from '../authorization/guards/organization-access.guard';
import { RolesGuard } from '../authorization/guards/roles.guard';
import { Roles } from '../authorization/decorators/roles.decorator';
import { CurrentUserId } from '../authorization/decorators/current-user.decorator';

@ApiTags('Volunteer Availability, Skills & Matching')
@ApiBearerAuth('JWT-auth')
@Controller('organizations/:id')
export class MatchingController {
  constructor(private readonly matchingService: MatchingService) {}

  // ─── Operational Zones (Coordinator-Managed) ───────────────────────────────
  @Post('zones')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create coordinator-managed operational zone (D#9, D#13)' })
  @ApiResponse({ status: 201, description: 'Zone created' })
  async createZone(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Body() dto: CreateOperationalZoneDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.createZone(organizationId, dto, userId, ip);
  }

  @Get('zones')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'List operational zones for an organization' })
  @ApiResponse({ status: 200, description: 'Zones retrieved' })
  async listZones(@Param('id', ParseUUIDPipe) organizationId: string) {
    return this.matchingService.listZones(organizationId);
  }

  @Get('zones/:zoneId')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Get operational zone details' })
  @ApiResponse({ status: 200, description: 'Zone retrieved' })
  async getZone(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('zoneId', ParseUUIDPipe) zoneId: string,
  ) {
    return this.matchingService.getZone(organizationId, zoneId);
  }

  @Put('zones/:zoneId')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update operational zone' })
  @ApiResponse({ status: 200, description: 'Zone updated' })
  async updateZone(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('zoneId', ParseUUIDPipe) zoneId: string,
    @Body() dto: UpdateOperationalZoneDto,
  ) {
    return this.matchingService.updateZone(organizationId, zoneId, dto);
  }

  @Post('zones/:zoneId/volunteers')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Assign volunteer to operational zone' })
  @ApiResponse({ status: 201, description: 'Volunteer assigned to zone' })
  async assignVolunteerToZone(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('zoneId', ParseUUIDPipe) zoneId: string,
    @Body() dto: AssignVolunteerZoneDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.assignVolunteerToZone(organizationId, zoneId, dto, userId, ip);
  }

  @Delete('zones/:zoneId/volunteers/:membershipId')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Remove volunteer from operational zone' })
  @ApiResponse({ status: 200, description: 'Volunteer removed from zone' })
  async removeVolunteerFromZone(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('zoneId', ParseUUIDPipe) zoneId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const ip = req.ip ?? req.socket.remoteAddress;
    await this.matchingService.removeVolunteerFromZone(
      organizationId,
      zoneId,
      membershipId,
      userId,
      ip,
    );
    return { success: true, message: 'Volunteer removed from operational zone' };
  }

  @Get('volunteers/:membershipId/zones')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'List assigned zones for a volunteer' })
  @ApiResponse({ status: 200, description: 'Volunteer zones retrieved' })
  async listVolunteerZones(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.listVolunteerZones(organizationId, membershipId, userId);
  }

  // ─── Volunteer Availability & GPS ──────────────────────────────────────────
  @Put('volunteers/:membershipId/availability')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Update volunteer availability preferences and transient GPS (D#58)' })
  @ApiResponse({ status: 200, description: 'Availability updated' })
  async updateAvailability(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @Body() dto: UpdateVolunteerAvailabilityDto,
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.updateAvailability(organizationId, membershipId, dto, userId);
  }

  @Get('volunteers/:membershipId/availability')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Get volunteer availability preferences' })
  @ApiResponse({ status: 200, description: 'Availability retrieved' })
  async getAvailability(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.getAvailability(organizationId, membershipId, userId);
  }

  // ─── Volunteer Skills ───────────────────────────────────────────────────────
  @Get('volunteers/me/skills')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'List all available catalogue skills with the signed-in volunteer’s verification status' })
  async getMySkills(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.getMySkillsCatalogue(organizationId, userId);
  }

  @Post('volunteers/me/skills/submit')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Submit unverified skills for coordinator verification (never self-verifies)' })
  async submitMySkills(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Body() body: { skillCodes?: string[]; note?: string },
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.submitMySkills(
      organizationId,
      userId,
      Array.isArray(body?.skillCodes) ? body.skillCodes : [],
      typeof body?.note === 'string' ? body.note : undefined,
    );
  }

  @Patch('volunteers/me/skills/:skillCode')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Toggle whether a verified skill is actively offered by the volunteer' })
  async toggleMyVerifiedSkill(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('skillCode') skillCode: string,
    @Body() body: { isActive?: boolean },
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.toggleMyVerifiedSkill(
      organizationId,
      userId,
      skillCode,
      body?.isActive !== false,
    );
  }

  @Get('volunteers/skills/pending')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List volunteer skill submissions awaiting coordinator verification' })
  async listPendingSkillRequests(@Param('id', ParseUUIDPipe) organizationId: string) {
    return this.matchingService.listPendingSkillRequests(organizationId);
  }

  @Get('volunteers/skilled')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Privacy-safe list of active verified volunteers for a skill or service' })
  async listSkilledVolunteers(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @CurrentUserId() userId: string,
    @Query('serviceCatalogId') serviceCatalogId?: string,
    @Query('skillCode') skillCode?: string,
  ) {
    return this.matchingService.listSkilledVolunteers(
      organizationId,
      userId,
      serviceCatalogId,
      skillCode,
    );
  }

  @Post('volunteers/skills/verify')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Verify or reject volunteer skill (D#11)' })
  @ApiResponse({ status: 200, description: 'Skill verified' })
  async verifySkill(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Body() dto: VerifyVolunteerSkillDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.verifySkill(organizationId, dto, userId, ip);
  }

  @Get('volunteers/:membershipId/skills')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'List skills of a volunteer' })
  @ApiResponse({ status: 200, description: 'Skills retrieved' })
  async listSkills(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.listVolunteerSkills(organizationId, membershipId, userId);
  }

  // ─── Assignment Offers Lifecycle ───────────────────────────────────────────
  @Get('assignments/mine')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'List the signed-in volunteer’s own offers and assignments' })
  async listMyAssignments(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.listMyAssignments(organizationId, userId);
  }

  @Post('assignments/:assignmentId/accept')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Volunteer accepts task offer (D#12, D#64)' })
  @ApiResponse({ status: 200, description: 'Offer accepted' })
  @ApiResponse({ status: 409, description: 'Positions already filled or offer expired' })
  async acceptOffer(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: AcceptVolunteerOfferDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.acceptOffer(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      dto,
      ip,
    );
  }

  @Post('assignments/:assignmentId/decline')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Volunteer declines task offer without penalty (D#12)' })
  @ApiResponse({ status: 200, description: 'Offer declined' })
  async declineOffer(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: DeclineVolunteerOfferDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.declineOffer(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      dto,
      ip,
    );
  }

  @Post('assignments/:assignmentId/withdraw')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Volunteer withdraws from accepted assignment (D#31, D#32)' })
  @ApiResponse({ status: 200, description: 'Assignment withdrawn' })
  async withdrawAssignment(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: WithdrawVolunteerAssignmentDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.withdrawAssignment(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      dto,
      ip,
    );
  }

  @Post('assignments/:assignmentId/start')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Volunteer starts an accepted assignment' })
  @ApiResponse({ status: 201, description: 'Service started' })
  @ApiResponse({ status: 409, description: 'Not accepted, or too early to start' })
  async startAssignment(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: VisitOperationDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.startAssignment(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      ip,
      undefined,
      dto ?? {},
    );
  }

  @Post('assignments/:assignmentId/leave')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'A team member leaves early; their own time still counts (D#69)' })
  async leaveTeamVisit(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: LeaveTeamVisitDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    return this.matchingService.leaveTeamVisit(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      dto,
      req.ip ?? req.socket.remoteAddress,
    );
  }

  @Post('assignments/:assignmentId/hand-over')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'The last volunteer on site hands over, unpaid (D#31 to D#33, BR-06)' })
  async handOverVisit(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: HandOverVisitDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    return this.matchingService.handOverVisit(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      dto,
      req.ip ?? req.socket.remoteAddress,
    );
  }

  @Post('assignments/:assignmentId/invite')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({ summary: 'Invite a teammate by exact membership or phone number (D#65)' })
  async inviteTeammate(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: InviteTeammateDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    return this.matchingService.inviteTeammate(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      dto,
      req.ip ?? req.socket.remoteAddress,
    );
  }

  @Post('assignments/:assignmentId/finish')
  @UseGuards(AuthGuard, OrganizationAccessGuard)
  @ApiOperation({
    summary: 'Volunteer finishes a started assignment and reports the minutes given',
    description: 'The service then waits for confirmation by someone other than the volunteer.',
  })
  @ApiResponse({ status: 201, description: 'Service finished, awaiting confirmation' })
  @ApiResponse({ status: 409, description: 'The assignment was not started' })
  async finishAssignment(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: FinishVolunteerAssignmentDto,
    @Req() req: Request,
  ) {
    const membershipContext = (req as any).organizationMembership;
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.finishAssignment(
      organizationId,
      assignmentId,
      membershipContext.membershipId,
      dto,
      ip,
    );
  }

  @Get('requests/:requestId/matching')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get a staff-only snapshot of request matching and assignment history' })
  async getRequestMatching(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.matchingService.getRequestMatching(organizationId, requestId, userId);
  }

  @Get('requests/:requestId/dispatch-volunteers')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Search currently eligible local volunteers for coordinator dispatch' })
  async listDispatchVolunteers(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUserId() userId: string,
    @Query() query: DispatchVolunteerQueryDto,
  ) {
    return this.matchingService.listDispatchVolunteers(organizationId, requestId, userId, query);
  }

  @Post('requests/:requestId/dispatch')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Coordinator manually dispatches volunteer (D#7, D#30)' })
  @ApiResponse({
    status: 200,
    description:
      'Volunteer assigned; rescheduled requests return an OFFERED assignment requiring volunteer confirmation',
  })
  async coordinatorDispatch(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() dto: CoordinatorDispatchDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    const ip = req.ip ?? req.socket.remoteAddress;
    return this.matchingService.coordinatorDispatch(organizationId, requestId, dto, userId, ip);
  }

  @Post('requests/:requestId/stop-replacement')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Stop looking for a replacement during a visit' })
  async stopReplacementSearch(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() dto: StopReplacementSearchDto,
    @CurrentUserId() userId: string,
    @Req() req: Request,
  ) {
    return this.matchingService.stopReplacementSearch(
      organizationId,
      requestId,
      userId,
      dto.notes,
      req.ip ?? req.socket.remoteAddress,
    );
  }

  @Post('requests/:requestId/expand-radius')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Expand matching search radius or escalate (D#7, D#13)' })
  @ApiResponse({ status: 200, description: 'Search radius expanded or escalated' })
  async expandRadius(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ) {
    return this.matchingService.expandSearchRadius(organizationId, requestId);
  }

  @Post('requests/:requestId/progression')
  @UseGuards(AuthGuard, OrganizationAccessGuard, RolesGuard)
  @Roles(UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Evaluate multi-round matching progression and offer expiry (D#7, D#13)',
  })
  @ApiResponse({ status: 200, description: 'Round progression evaluated' })
  async evaluateProgression(
    @Param('id', ParseUUIDPipe) organizationId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ) {
    return this.matchingService.evaluateRoundProgression(organizationId, requestId);
  }
}
