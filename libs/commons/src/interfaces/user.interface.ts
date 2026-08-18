import { Types } from 'mongoose';
import { ApprovalStatus } from '../enums/approval-status.enum';

//interface cho decortor custom dữ liệu user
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
  accessToken?: string;
  refreshToken?: string;
  user?: Record<string, any>;
  message?: string;
}
export interface IApprovalUpdateData {
  deviceId: string;
  email: string;
  _id: Types.ObjectId | string;
  status: ApprovalStatus;
  approvedByUserName: string;
  approvedAt: Date;
  claimCode: string;
  message?: string;
  expiresAt?: Date | string | null;
  payload: {
    fullname: string;
    [key: string]: unknown;
  };
  [key: string]: unknown; // Cho phép giữ lại các field khác của document Mongoose (...data)
}
//interface cho aproved response
export interface IApprovedSuccessPayload {
  email: string;
  deviceId: string;
  fullname: string;
  status: string;
  claimCode?: string;
}
