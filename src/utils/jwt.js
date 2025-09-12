import jwt from 'jsonwebtoken';
const SECRET = process.env.JWT_SECRET;

export function signJwt(payload, opts = {}) {
  return jwt.sign(payload, SECRET, { expiresIn: '365d', ...opts });
}
export function verifyJwt(token) {
  return jwt.verify(token, SECRET);
}
