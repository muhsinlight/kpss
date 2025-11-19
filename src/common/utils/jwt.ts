import jwt, { SignOptions, Secret } from 'jsonwebtoken';

export function generateToken(
  payload: any,
  secret: Secret = process.env.JWT_SECRET || 'secret',
  expiresInSeconds: number = 3600
): string {
  const options: SignOptions = { expiresIn: expiresInSeconds };
  return jwt.sign(payload, secret, options);
}
