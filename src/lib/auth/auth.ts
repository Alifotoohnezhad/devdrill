import "server-only";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import type { Provider } from "next-auth/providers";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { getServerEnv } from "@/config/environment";
import { normalizeEmail } from "@/lib/security/sanitize";
import { loginSchema } from "@/validators";
import { recordAuditLog } from "@/services/auth/audit.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  AppError,
  isDatabaseConnectivityError,
} from "@/lib/utils/api-response";
import { ERROR_CODES, type ErrorCode } from "@/constants";
import { logger } from "@/lib/logging/logger";

class AuthCredentialError extends CredentialsSignin {
  code: string;
  constructor(code: ErrorCode) {
    super();
    this.code = code;
  }
}

export function isEmailVerificationRequired(): boolean {
  const env = getServerEnv();
  if (env.REQUIRE_EMAIL_VERIFICATION === "true") return true;
  if (env.REQUIRE_EMAIL_VERIFICATION === "false") return false;
  return env.NODE_ENV === "production" && Boolean(env.RESEND_API_KEY);
}

function buildProviders(): Provider[] {
  const providers: Provider[] = [
    Credentials({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials, request) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          throw new AuthCredentialError(ERROR_CODES.INVALID_CREDENTIALS);
        }

        if (!isDatabaseConfigured()) {
          throw new AuthCredentialError(ERROR_CODES.DATABASE_UNAVAILABLE);
        }

        const email = normalizeEmail(parsed.data.email);
        const forwarded = request?.headers?.get("x-forwarded-for");
        const ip = forwarded?.split(",")[0]?.trim() || "local";

        try {
          await enforceRateLimit("auth:login", `${ip}:${email}`);
        } catch (error) {
          if (error instanceof AppError && error.errorCode === ERROR_CODES.RATE_LIMITED) {
            throw new AuthCredentialError(ERROR_CODES.RATE_LIMITED);
          }
          if (isDatabaseConnectivityError(error)) {
            logger.error("auth.login.rateLimit", "Database unreachable during login", {
              metadata: { error },
            });
            throw new AuthCredentialError(ERROR_CODES.DATABASE_UNAVAILABLE);
          }
          throw error;
        }

        let user;
        try {
          const prisma = getPrisma();
          user = await prisma.user.findUnique({
            where: { email },
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              passwordHash: true,
              emailVerified: true,
              sessionVersion: true,
            },
          });
        } catch (error) {
          logger.error("auth.login.lookup", "Database query failed during login", {
            metadata: { error },
          });
          throw new AuthCredentialError(ERROR_CODES.DATABASE_UNAVAILABLE);
        }

        if (!user || !user.passwordHash) {
          await recordAuditLog({
            action: "AUTH_LOGIN_FAILURE",
            actorEmail: email,
            ipAddress: ip,
            metadata: { reason: "invalid_credentials" },
          });
          throw new AuthCredentialError(ERROR_CODES.INVALID_CREDENTIALS);
        }

        const isValid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );

        if (!isValid) {
          await recordAuditLog({
            action: "AUTH_LOGIN_FAILURE",
            userId: user.id,
            actorEmail: email,
            ipAddress: ip,
            metadata: { reason: "wrong_password" },
          });
          throw new AuthCredentialError(ERROR_CODES.INVALID_CREDENTIALS);
        }

        if (isEmailVerificationRequired() && !user.emailVerified) {
          await recordAuditLog({
            action: "AUTH_LOGIN_FAILURE",
            userId: user.id,
            actorEmail: email,
            ipAddress: ip,
            metadata: { reason: "email_not_verified" },
          });
          throw new AuthCredentialError(ERROR_CODES.EMAIL_NOT_VERIFIED);
        }

        await recordAuditLog({
          action: "AUTH_LOGIN_SUCCESS",
          userId: user.id,
          actorEmail: email,
          ipAddress: ip,
          metadata: { method: "credentials" },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ];

  if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) {
    providers.push(
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID,
        clientSecret: process.env.AUTH_GITHUB_SECRET,
        allowDangerousEmailAccountLinking: false,
      }),
    );
  }

  if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
    providers.push(
      Google({
        clientId: process.env.AUTH_GOOGLE_ID,
        clientSecret: process.env.AUTH_GOOGLE_SECRET,
        allowDangerousEmailAccountLinking: false,
      }),
    );
  }

  return providers;
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  adapter: isDatabaseConfigured() ? PrismaAdapter(getPrisma()) : undefined,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: buildProviders(),
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        if (typeof user.sessionVersion === "number") {
          token.sessionVersion = user.sessionVersion;
        } else if (isDatabaseConfigured()) {
          try {
            const prisma = getPrisma();
            const dbUser = await prisma.user.findUnique({
              where: { id: user.id },
              select: { sessionVersion: true },
            });
            token.sessionVersion = dbUser?.sessionVersion ?? 1;
          } catch {
            token.sessionVersion = 1;
          }
        }
        return token;
      }

      // Enforce server-side JWT revocation via User.sessionVersion on every verification
      if (token.sub && isDatabaseConfigured()) {
        try {
          const prisma = getPrisma();
          const dbUser = await prisma.user.findUnique({
            where: { id: token.sub },
            select: { sessionVersion: true },
          });
          const tokenVersion =
            typeof token.sessionVersion === "number" ? token.sessionVersion : -1;
          if (!dbUser || dbUser.sessionVersion !== tokenVersion) {
            return null;
          }
        } catch (error) {
          logger.warn("auth.jwt.verify", "Database lookup failed during JWT check", {
            metadata: { error },
          });
          return null;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        if (typeof token.sessionVersion === "number") {
          session.user.sessionVersion = token.sessionVersion;
        }
      }
      return session;
    },
    async signIn({ user, account }) {
      if (account && account.provider !== "credentials" && user.id) {
        await recordAuditLog({
          action: "AUTH_OAUTH_SIGNIN",
          userId: user.id,
          actorEmail: user.email ? normalizeEmail(user.email) : null,
          metadata: { provider: account.provider },
        });
      }
      return true;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id || !isDatabaseConfigured()) return;
      const prisma = getPrisma();
      await prisma.subscription
        .upsert({
          where: { userId: user.id },
          create: { userId: user.id, plan: "FREE", status: "ACTIVE" },
          update: {},
        })
        .catch(() => undefined);
    },
  },
}));
