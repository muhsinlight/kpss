import jwt, { SignOptions, Secret } from 'jsonwebtoken';
export function generateToken(
  payload: any,
  secret: Secret,
  expiresInSeconds: number
): string {
  const options: SignOptions = { expiresIn: expiresInSeconds };
  return jwt.sign(payload, secret, options);
}
