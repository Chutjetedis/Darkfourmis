// ==UserScript==
// @name         Fourmizzz - Loader - Boîte à outils
// @namespace    fourmizzz-loader-boite-outils
// @version      1.1.0
// @description  Charge la Boîte à outils depuis GitHub : mises à jour automatiques, sans toucher à Tampermonkey.
// @match        *://*.fourmizzz.fr/*
// @updateURL    https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/main/loader-boite-outils.user.js
// @downloadURL  https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/main/loader-boite-outils.user.js
// @run-at       document-end
// @noframes
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    /* ============ RÉGLAGES ============ */
    const URL_DEPOT = 'https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/main/';
    const FICHIERS = ['boite-outils.js'];          // fichiers à charger, dans l'ordre
    const VALIDITE = 2 * 60 * 1000;                // 2 min : en dessous, on réutilise le cache sans rien télécharger
    const EXPIRATION = 3 * 24 * 3600 * 1000;       // 3 jours : cache de secours si GitHub ne répond pas
    const TIMEOUT = 20000;
    /* ================================== */

    const LOG = (...a) => console.log('[Loader Boîte à outils]', ...a);

    // Petit message visible en bas de page quand quelque chose ne va pas (pas de console sur iPhone).
    function alerter(texte) {
        LOG(texte);
        try {
            const d = document.createElement('div');
            d.textContent = 'Boîte à outils : ' + texte;
            d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;padding:8px 12px;' +
                'background:#a32d46;color:#fff;font:13px Arial,sans-serif;border-radius:8px;text-align:center';
            document.body.appendChild(d);
            setTimeout(() => d.remove(), 10000);
        } catch (e) { /* ignoré */ }
    }
    const cle = (f) => 'fz_loader_boite:' + f;

    function lireCache(f) {
        try {
            const c = JSON.parse(localStorage.getItem(cle(f)));
            return c && typeof c.source === 'string' && c.date ? c : null;
        } catch (e) { return null; }
    }
    function ecrireCache(f, source) {
        try { localStorage.setItem(cle(f), JSON.stringify({ source, date: Date.now() })); } catch (e) { LOG('Cache non enregistré :', e.message); }
    }
    function effacerCache(f) {
        try { localStorage.removeItem(cle(f)); } catch (e) { /* ignoré */ }
    }
    const age = (c) => (c ? Date.now() - c.date : Infinity);

    const version = (source) =>
        (source.match(/\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/)?.[1] || '')
            .match(/^\s*\/\/\s*@version\s+(\S+)/m)?.[1] || '?';

    async function telecharger(f) {
        const controle = new AbortController();
        const timer = setTimeout(() => controle.abort(), TIMEOUT);
        try {
            const r = await fetch(URL_DEPOT + f + '?t=' + Date.now(), { cache: 'no-store', signal: controle.signal });
            if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
            const texte = await r.text();
            if (!texte.trim()) throw new Error('Fichier vide');
            return texte;
        } finally { clearTimeout(timer); }
    }

    // Exécute le code ; renvoie true si tout s'est lancé.
    function executer(source, f, origine) {
        let fn;
        try { fn = new Function(source); }
        catch (e) { alerter(f + ' : code invalide (' + e.message + ')'); return false; }
        try { fn(); }
        catch (e) { LOG(f, 'erreur à l\'exécution :', e); return true; }   // déjà lancé : on ne le relance pas
        LOG(f, origine, 'v' + version(source));
        return true;
    }

    async function charger(f) {
        const cache = lireCache(f);
        if (cache && age(cache) < VALIDITE) {
            if (executer(cache.source, f, 'cache')) return;
        }
        try {
            const source = await telecharger(f);
            if (executer(source, f, 'GitHub')) { ecrireCache(f, source); return; }
        } catch (e) {
            alerter('téléchargement impossible de ' + f + ' (' + e.message + ')');
            if (e.status === 404 || e.status === 410) { effacerCache(f); return; }
        }
        // Secours : dernière version connue (3 jours maximum)
        if (cache && age(cache) < EXPIRATION) executer(cache.source, f, 'cache de secours');
    }

    (async () => { for (const f of FICHIERS) await charger(f); })();
})();
