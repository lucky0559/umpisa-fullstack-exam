import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  createRequestSchema,
  decisionSchema,
  listRequestsQuerySchema,
  type CreateRequestInput,
  type DecisionInput,
  type ListRequestsQuery,
  type Paginated,
  type RequestDetail,
  type RequestSummary,
} from '@pirma/shared';
import { ApiZodBody } from '../common/api-zod-body';
import { CurrentUser, type AuthUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { RequestsService } from './requests.service';

@Controller('requests')
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listRequestsQuerySchema)) q: ListRequestsQuery,
  ): Promise<Paginated<RequestSummary>> {
    return this.requests.list(user, q);
  }

  @Post()
  @ApiZodBody(createRequestSchema)
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createRequestSchema)) body: CreateRequestInput,
  ): Promise<RequestDetail> {
    return this.requests.create(user, body);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<RequestDetail> {
    return this.requests.findOne(user, id);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<RequestDetail> {
    return this.requests.cancel(user, id);
  }

  @Post(':id/decision')
  @HttpCode(200)
  @Roles('APPROVER', 'ADMIN')
  @ApiZodBody(decisionSchema)
  decide(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(decisionSchema)) body: DecisionInput,
  ): Promise<RequestDetail> {
    return this.requests.decide(user, id, body);
  }
}
