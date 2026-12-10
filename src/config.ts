/**
 * App configuration (no NEXT_PUBLIC_* env vars required on Vercel).
 *
 * Firebase web client values are not secret — Google documents that the API key
 * identifies your project; lock down usage via Firebase Console → Authorized
 * domains and API key restrictions.
 */
export const Config = {
    firebase: {
        apiKey: 'AIzaSyBI3bbmZUHsVUTJw_5xTmGXGpANpcoqSTg',
        authDomain: 'home-mart-db099.firebaseapp.com',
        projectId: 'home-mart-db099',
        storageBucket: 'home-mart-db099.firebasestorage.app',
        messagingSenderId: '775173774491',
        appId: '1:775173774491:web:2f341b5baa7582625a7a3e',
        measurementId: 'G-KQGY1S6XMC',
    },
} as const;

export type FirebaseWebConfig = (typeof Config)['firebase'];

export function isFirebaseConfigured(): boolean {
    const { apiKey, authDomain, projectId, appId } = Config.firebase;
    return Boolean(apiKey && authDomain && projectId && appId);
}
