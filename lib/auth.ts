import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getMongoClient, getMongoDb } from "@/lib/mongodb";

type PublicRole = "customer" | "vendor";

// Fields users must never set for themselves through signup/profile APIs.
// Role comes from validated signup flow; blocking/subscription are admin-
// or payment-controlled only. The additionalFields config below also marks
// these input:false; the update hook is defense-in-depth.
const PROTECTED_USER_FIELDS = [
    "role",
    "isBlocked",
    "subscriptionPlan",
    "subscriptionExpiresAt",
] as const;

function isPublicRole(value: unknown): value is PublicRole {
    return value === "customer" || value === "vendor";
}

// PizzaHub JWT settings. Issuer defaults to the app's canonical URL;
// audience identifies the Express API. Express MUST be configured with the
// same AUTH_ISSUER / AUTH_AUDIENCE / AUTH_JWT_ALGORITHM values.
const appUrl = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
const jwtIssuer = process.env.BETTER_AUTH_JWT_ISSUER?.trim() || appUrl;
const jwtAudience = process.env.BETTER_AUTH_JWT_AUDIENCE?.trim() || "pizza-hub-express";

export const auth = betterAuth({
    emailAndPassword: {
        enabled: true,
        // Official PizzaHub policy floor; the complexity rule (upper+lower)
        // is enforced by the before-hook below on every signup request.
        minPasswordLength: 6,
        maxPasswordLength: 128,
    },
    hooks: {
        before: createAuthMiddleware(async (ctx) => {
            if (ctx.path === "/sign-up/email") {
                const password = (ctx.body as { password?: unknown } | undefined)?.password;
                if (
                    typeof password !== "string" ||
                    password.length < 6 ||
                    !/[A-Z]/.test(password) ||
                    !/[a-z]/.test(password)
                ) {
                    throw new APIError("BAD_REQUEST", {
                        message:
                            "Password must be at least 6 characters and include at least one uppercase and one lowercase letter.",
                    });
                }
            }
        }),
    },
    databaseHooks: {
        user: {
            create: {
                before: async (user) => {
                    const requestedRole = (user as Record<string, unknown>).role;
                    if (requestedRole != null && !isPublicRole(requestedRole)) {
                        // Covers "admin" and any other value from public
                        // signup or social metadata. Admins are assigned
                        // manually in MongoDB, never through signup.
                        throw new APIError("BAD_REQUEST", {
                            message: "Invalid role. Public signup supports only customer or vendor accounts.",
                        });
                    }
                    return {
                        data: {
                            ...user,
                            role: requestedRole ?? "customer",
                            isBlocked: false,
                            subscriptionPlan: "free",
                            subscriptionExpiresAt: null,
                        },
                    };
                },
            },
            update: {
                before: async (user) => {
                    for (const field of PROTECTED_USER_FIELDS) {
                        if (field in user) {
                            throw new APIError("FORBIDDEN", {
                                message: "This profile field cannot be changed directly.",
                            });
                        }
                    }
                },
            },
        },
    },
    user: {
        additionalFields: {
            role: {
                type: "string",
                required: false,
                defaultValue: "customer",
                input: true,
            },
            isBlocked: {
                type: "boolean",
                required: false,
                defaultValue: false,
                input: false,
            },
            businessName: {
                type: "string",
                required: false,
                input: true,
            },
            subscriptionPlan: {
                type: "string",
                required: false,
                defaultValue: "free",
                input: false,
            },
            subscriptionExpiresAt: {
                type: "date",
                required: false,
                input: false,
            },
        },
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
    },
    plugins: [
        jwt({
            jwt: {
                issuer: jwtIssuer,
                audience: jwtAudience,
                expirationTime: "15m",
            },
            // Default key pair: EdDSA / Ed25519. Public keys are served at
            // GET /api/auth/jwks; private keys stay in MongoDB server-side.
        }),
    ],
    database: mongodbAdapter(getMongoDb(), {
        client: getMongoClient(),
    }),
});
