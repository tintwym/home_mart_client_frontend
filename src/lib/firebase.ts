import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
    getAuth,
    GoogleAuthProvider,
    FacebookAuthProvider,
    OAuthProvider,
    signInWithPopup,
    type Auth,
    type AuthProvider,
    type UserCredential,
} from 'firebase/auth';
import { Config, isFirebaseConfigured } from '@/config';

export { isFirebaseConfigured };

const firebaseConfig = Config.firebase;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

export function getFirebaseAuth(): Auth {
    if (!isFirebaseConfigured()) {
        throw new Error(
            'Firebase is not configured. Update Config.firebase in src/config.ts.',
        );
    }
    if (!app) {
        app = initializeApp(firebaseConfig);
        auth = getAuth(app);
    }
    return auth!;
}

export type SocialProvider = 'google' | 'facebook' | 'apple';

function socialAuthProvider(provider: SocialProvider): AuthProvider {
    if (provider === 'google') {
        const google = new GoogleAuthProvider();
        google.setCustomParameters({ prompt: 'select_account' });
        return google;
    }
    if (provider === 'facebook') {
        const facebook = new FacebookAuthProvider();
        facebook.addScope('email');
        facebook.addScope('public_profile');
        return facebook;
    }
    const apple = new OAuthProvider('apple.com');
    apple.addScope('email');
    apple.addScope('name');
    return apple;
}

export async function signInWithSocial(
    provider: SocialProvider,
): Promise<{ idToken: string; credential: UserCredential }> {
    const firebaseAuth = getFirebaseAuth();
    const credential = await signInWithPopup(
        firebaseAuth,
        socialAuthProvider(provider),
    );
    const idToken = await credential.user.getIdToken();
    return { idToken, credential };
}
