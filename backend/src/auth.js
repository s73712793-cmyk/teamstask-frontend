import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { Router } from "express";
import jwt from "jsonwebtoken";

import { logActivity } from "./activity.js";
import { config } from "./config.js";
import { nowIso, pool, toSql, transaction } from "./db.js";
import { HttpError, wrap } from "./http.js";
import { toMember, USER_COLUMNS } from "./mappers.js";
import { loginInput, registerInput } from "./validation.js";

const BCRYPT_ROUNDS = 12;
const AVATAR_COLORS = 6;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

function issueToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

/** Rejects requests without a valid token and sets req.user to the signed-in member. */
export const requireAuth = wrap(async (req, _res, next) => {
  const header = req.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  let userId;
  try {
    userId = jwt.verify(token, config.jwtSecret).sub;
  } catch {
    throw new HttpError(401, "Please sign in again.");
  }
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [userId]);
  if (rows.length === 0) throw new HttpError(401, "Please sign in again.");
  req.user = toMember(rows[0]);
  next();
});

export const authRouter = Router();

authRouter.post(
  "/register",
  wrap(async (req, res) => {
    const input = registerInput.parse(req.body);
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const at = nowIso();

    const user = await transaction(async (db) => {
      const [existing] = await db.query("SELECT id, password_hash FROM users WHERE email = ? FOR UPDATE", [
        input.email,
      ]);
      const found = existing[0];
      if (found && found.password_hash !== null) {
        throw new HttpError(409, "An account with this email already exists. Sign in instead.");
      }
      let id;
      if (found) {
        // A teammate already added this person; registering gives them a password.
        id = found.id;
        await db.query("UPDATE users SET name = ?, password_hash = ?, notifications_read_at = ? WHERE id = ?", [
          input.name,
          passwordHash,
          toSql(at),
          id,
        ]);
      } else {
        id = randomUUID();
        const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM users");
        await db.query(
          `INSERT INTO users (id, name, role, email, password_hash, avatar_color, notifications_read_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, input.name, input.role || "Team member", input.email, passwordHash, total % AVATAR_COLORS, toSql(at), toSql(at)],
        );
        await logActivity(db, { id, name: input.name }, [{ type: "member_added", text: "joined the team" }], at);
      }
      const [rows] = await db.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
      return toMember(rows[0]);
    });

    res.status(201).json({ token: issueToken(user.id), user });
  }),
);

authRouter.post(
  "/login",
  wrap(async (req, res) => {
    const input = loginInput.parse(req.body);
    const [rows] = await pool.query(`SELECT ${USER_COLUMNS}, password_hash FROM users WHERE email = ?`, [
      input.email,
    ]);
    const row = rows[0];
    const matches = await bcrypt.compare(input.password, row?.password_hash ?? DUMMY_HASH);
    if (!row || row.password_hash === null || !matches) {
      throw new HttpError(401, "The email or password is incorrect.");
    }
    res.json({ token: issueToken(row.id), user: toMember(row) });
  }),
);
