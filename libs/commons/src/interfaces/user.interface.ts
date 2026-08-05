import { Types } from 'mongoose';
import { ApprovalStatus } from '../enums/approval-status.enum';

export interface IUser {
  _id: string;

  email: string;

  role: string;

  status: string;

  fullname?: string;
}

export interface RfPayload {
  _id: string;
  fullname: string;
  email: string;
}
export interface Checkpass {
  oldPassword: string;
  newPassword: string;
}
export interface JwtPayload {
  id: string | number;
  role: string;
  status: string;
  fullname: string;
  email: string;
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken?: string;
  user?: Record<string, any>;
}
export interface IApprovalUpdateData {
  _id: Types.ObjectId | string;
  status: ApprovalStatus;
  approvedByUserName: string;
  approvedAt: Date;
  expiresAt?: Date | string | null;
  [key: string]: unknown; // Cho phép giữ lại các field khác của document Mongoose (...data)
}
