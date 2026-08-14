export class AuthResponseDto {
  accessToken: string;
  expiresAtUtc: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}
