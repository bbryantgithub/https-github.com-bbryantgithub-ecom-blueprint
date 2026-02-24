import passport from "passport";
import { Strategy as GoogleStrategy, Profile, VerifyCallback } from "passport-google-oauth20";
import { storage } from "./storage";

export function initializeGoogleOAuth() {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const rawCallbackURL = process.env.GOOGLE_CALLBACK_URL || `${process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : 'http://localhost:5000'}/api/auth/google/callback`;
  const callbackURL = rawCallbackURL.replace(/\\n/g, '').trim();

  console.log(`Google OAuth callback URL: ${callbackURL}`);

  if (!clientID || !clientSecret) {
    console.warn("Google OAuth credentials not configured - GA4 OAuth integration will be unavailable");
    return false;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID,
        clientSecret,
        callbackURL,
        scope: [
          "https://www.googleapis.com/auth/analytics.readonly",
          "https://www.googleapis.com/auth/analytics",
          "https://www.googleapis.com/auth/userinfo.email",
          "https://www.googleapis.com/auth/userinfo.profile",
        ],
      },
      async (accessToken: string, refreshToken: string, params: { expires_in?: number }, profile: Profile, done: VerifyCallback) => {
        try {
          const email = profile.emails?.[0]?.value;
          
          if (!email) {
            return done(new Error("No email found in Google profile"));
          }

          const expiresAt = Date.now() + (params.expires_in || 3600) * 1000;

          await storage.saveGoogleOAuthToken({
            email,
            accessToken,
            refreshToken,
            expiresAt,
            userId: profile.id,
          });

          console.log(`Google OAuth token saved for ${email}`);
          return done(null, { email, accessToken });
        } catch (error) {
          console.error("Error in Google OAuth callback:", error);
          return done(error as Error);
        }
      }
    )
  );

  console.log("Google OAuth initialized successfully");
  return true;
}

export async function getActiveOAuthEmail(): Promise<string | null> {
  try {
    const allTokens = await storage.getAllGoogleOAuthTokens();
    return allTokens?.[0]?.email || null;
  } catch (error) {
    console.error("Error getting active OAuth email:", error);
    return null;
  }
}

export async function getValidOAuthToken(email: string): Promise<string | null> {
  const tokenData = await storage.getGoogleOAuthToken(email);
  
  if (!tokenData) {
    return null;
  }

  if (Date.now() >= tokenData.expiresAt - 300000) {
    return await refreshOAuthToken(email, tokenData.refreshToken);
  }

  return tokenData.accessToken;
}

async function refreshOAuthToken(email: string, refreshToken: string): Promise<string | null> {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientID || !clientSecret) {
    console.error("Cannot refresh token: credentials not configured");
    return null;
  }

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientID,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      console.error("Failed to refresh token:", await response.text());
      return null;
    }

    const data = await response.json();
    const newExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;

    await storage.updateGoogleOAuthToken(email, {
      accessToken: data.access_token,
      expiresAt: newExpiresAt,
    });

    console.log(`OAuth token refreshed for ${email}`);
    return data.access_token;
  } catch (error) {
    console.error("Error refreshing OAuth token:", error);
    return null;
  }
}

export async function disconnectGoogleOAuth(email: string): Promise<boolean> {
  try {
    return await storage.deleteGoogleOAuthToken(email);
  } catch (error) {
    console.error("Error disconnecting Google OAuth:", error);
    return false;
  }
}
