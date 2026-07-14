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
