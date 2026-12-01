// Google sign-in for Drive. Uses the narrow "drive.file" scope: the app can only
// see files it created (the SiteSurvey folder), not the rest of your Drive.
//
// Setup (one time): create an Android OAuth client in Google Cloud Console for
// package com.heavencanthandle.sitesurvey with your build's SHA-1, then put the
// client id in app.json -> expo.extra.googleAndroidClientId. See docs/SETUP.md.
import * as Google from 'expo-auth-session/providers/google';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';

WebBrowser.maybeCompleteAuthSession();

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'];
const TOKEN_KEY = 'google_token';

interface StoredToken { accessToken: string; expiresAt: number; refreshToken?: string }

export function useGoogleSignIn() {
  const androidClientId = (Constants.expoConfig?.extra as any)?.googleAndroidClientId as string | undefined;
  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: androidClientId || 'MISSING_CLIENT_ID',
    scopes: DRIVE_SCOPES,
  });
  return { request, response, promptAsync, configured: !!androidClientId };
}

export async function saveToken(accessToken: string, expiresIn = 3600, refreshToken?: string) {
  const t: StoredToken = { accessToken, expiresAt: Date.now() + (expiresIn - 60) * 1000, refreshToken };
  await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(t));
}

/** Returns a valid access token, or null if the user needs to sign in again. */
export async function getAccessToken(): Promise<string | null> {
  const raw = await SecureStore.getItemAsync(TOKEN_KEY);
  if (!raw) return null;
  const t = JSON.parse(raw) as StoredToken;
  if (Date.now() < t.expiresAt) return t.accessToken;
  return null;
}

export const signOut = () => SecureStore.deleteItemAsync(TOKEN_KEY);
