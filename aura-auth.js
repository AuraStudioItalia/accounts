/*
 * aura-auth.js — script comune per tutti i servizi Aura.
 * Da includere DOPO firebase-app.js e firebase-auth.js (v8) e dopo initializeApp.
 *
 *   <script src="https://account.aurastudioitalia.it/aura-auth.js"></script>
 *   AuraAuth.require(user => { ... pagina protetta ... });
 *   AuraAuth.logout();
 *   AuraAuth.openSettings();
 */
(function () {
    const LOGIN_URL = 'https://account.aurastudioitalia.it/';
    const auth = firebase.auth();

    function toLogin() {
        location.replace(LOGIN_URL + '?continue=' + encodeURIComponent(location.href));
    }

    // 1) Se arrivo dal login centrale, consumo il token nel fragment
    const ready = (async () => {
        const m = location.hash.match(/aura_token=([^&]+)/);
        if (!m) return;
        history.replaceState(null, '', location.pathname + location.search); // tolgo il token dall'URL
        try {
            await auth.signInWithCustomToken(decodeURIComponent(m[1]));
        } catch (e) {
            console.error('[AuraAuth] token non valido', e);
        }
    })();

    window.AuraAuth = {
        /** Esegue cb(user) se loggato, altrimenti manda al login centrale. */
        require(cb) {
            ready.then(() => {
                const unsub = auth.onAuthStateChanged(user => {
                    unsub();
                    if (user && user.emailVerified) cb(user);
                    else toLogin();
                });
            });
        },
        /** Apre le impostazioni account centrali; il pulsante "Torna" riporta qui. */
        openSettings() {
            location.href = LOGIN_URL + 'settings/?continue=' + encodeURIComponent(location.href);
        },
        /** Esce dal servizio e dal login centrale. */
        async logout(returnTo) {
            await auth.signOut();
            location.href = LOGIN_URL + '?logout=1&continue=' +
                encodeURIComponent(returnTo || location.origin + '/');
        }
    };
})();
