import { Controller, Get, Query } from '@nestjs/common';
import {
  listRequestsQuerySchema,
  type ListRequestsQuery,
  type Paginated,
  type RequestSummary,
} from '@pirma/shared';
import { CurrentUser, type AuthUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { RequestsService } from './requests.service';

@Controller('approvals')
@Roles('APPROVER', 'ADMIN')
export class ApprovalsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  queue(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listRequestsQuerySchema)) q: ListRequestsQuery,
  ): Promise<Paginated<RequestSummary>> {
    return this.requests.approvalsQueue(user, q);
  }
}
