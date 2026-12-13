/*
 * aura-auth.js — login unificato per tutti i servizi Aura.
 * Includilo PRIMA degli altri script (non dipende da Firebase al caricamento):
 *
 *   <script src="https://account.aurastudioitalia.it/aura-auth.js"></script>
 *
 * Nel codice del servizio:
 *   auth.onAuthStateChanged(user => {
 *       if (!user) { AuraAuth.toLogin(); return; }
 *       ...
 *   });
 *   AuraAuth.logout();         // pulsante "Esci"
 *   AuraAuth.openSettings();   // pulsante "Impostazioni"
 *
 * Con Firebase modulare (v9+) passa le funzioni:
 *   AuraAuth.toLogin(token => signInWithCustomToken(auth, token));
 *   AuraAuth.logout(() => signOut(auth));
 */
(function () {
    const ACCOUNT_URL = 'https://account.aurastudioitalia.it/';
    const FAIL_KEY = 'aura_handoff_fail';

    // 1) Leggo subito il token del login centrale e lo tolgo dall'URL
    let pendingToken = null;
    const m = location.hash.match(/aura_token=([^&]+)/);
    if (m) {
        pendingToken = decodeURIComponent(m[1]);
        history.replaceState(null, '', location.pathname + location.search);
    }

    let leaving = false;   // logout in corso: niente redirect al login
    let consuming = false; // sto usando il token

    function defaultSignIn(token) {
        return firebase.auth().signInWithCustomToken(token);
    }
    function defaultSignOut() {
        return firebase.auth().signOut();
    }

    function redirectToLogin() {
        location.replace(ACCOUNT_URL + '?continue=' + encodeURIComponent(location.href));
    }

    window.AuraAuth = {
        /**
         * Da chiamare quando non c'è un utente loggato.
         * Se c'è un token dal login centrale lo usa (onAuthStateChanged scatterà di
         * nuovo con l'utente), altrimenti manda al login centrale.
         */
        toLogin(signIn) {
            if (leaving || consuming) return;
            if (pendingToken) {
                const token = pendingToken;
                pendingToken = null;
                consuming = true;
                Promise.resolve((signIn || defaultSignIn)(token))
                    .then(() => { sessionStorage.removeItem(FAIL_KEY); })
                    .catch(err => {
                        console.error('[AuraAuth] accesso con token fallito', err);
                        // evita loop infiniti login ↔ servizio
                        if (sessionStorage.getItem(FAIL_KEY)) return;
                        sessionStorage.setItem(FAIL_KEY, '1');
                        redirectToLogin();
                    })
                    .finally(() => { consuming = false; });
                return;
            }
            redirectToLogin();
        },

        /** Esce dal servizio e dal login centrale. */
        async logout(signOut) {
            leaving = true;
            try { await (signOut || defaultSignOut)(); } catch (e) { console.error(e); }
            location.href = ACCOUNT_URL + '?logout=1&continue=' +
                encodeURIComponent(location.href);
        },

        /** Sospende/riattiva il redirect al login (es. durante l'eliminazione account). */
        hold(on = true) { leaving = on; },

        /** Apre le impostazioni account centrali; "Torna al servizio" riporta qui. */
        openSettings() {
            location.href = ACCOUNT_URL + 'settings/?continue=' + encodeURIComponent(location.href);
        }
    };
})();
