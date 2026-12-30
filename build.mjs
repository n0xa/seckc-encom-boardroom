// esbuild build for encom-boardroom.
//
// Replaces the old grunt release pipeline (browserify + uglify + copy):
//   npm run build  -> bundles src/main.js to build/encom-boardroom.min.js
//                     and assembles production/ (index.html, css, images, js)
//   npm run watch  -> watches src/ and rebuilds straight into
//                     production/build/encom-boardroom.min.js so the
//                     served site picks up changes instantly.
//
// index.html loads the bundle as build/encom-boardroom.min.js — keep that
// filename; it is the contract with the page.

import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const watch = process.argv.includes('--watch');

const shared = {
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    target: ['es2018'],
    sourcemap: false,
    logLevel: 'info',
    // browserify used to shim `process` for CJS deps; three's .cjs wrapper
    // calls process.emitWarning at require time and jquery-ui checks
    // process.env, so provide a tiny browser shim in the bundle banner
    // BOARDROOM_API_URL is inlined at build time by esbuild (the browser
    // `process` shim below has no real env); default is the production URL.
    define: {
        'process.env.NODE_ENV': '"production"',
        'process.env.BOARDROOM_API_URL': JSON.stringify(process.env.BOARDROOM_API_URL || "https://mhn.h-i-r.net/seckcapi/"),
    },
    banner: {
        js: "var process = globalThis.process || { env: {}, platform: 'browser', browser: true, version: '', versions: {}, nextTick: function(fn){ return Promise.resolve().then(fn); }, emitWarning: function(){} };"
    },
};

if (watch) {
    const ctx = await esbuild.context({
        ...shared,
        minify: true,
        outfile: 'production/build/encom-boardroom.min.js',
        watch: {
            onRebuild(error) {
                if (error) {
                    console.error('watch build failed:', error);
                } else {
                    console.log('watch build succeeded -> production/build/encom-boardroom.min.js');
                }
            },
        },
    });
    await ctx.watch();
    console.log('watching src/ — rebuilding into production/build/ on change');
} else {
    await esbuild.build({ ...shared, minify: true, outfile: 'build/encom-boardroom.min.js' });

    // assemble production/ exactly like the old grunt clean+copy did
    rmSync('production', { recursive: true, force: true });
    mkdirSync('production/build', { recursive: true });
    cpSync('build/encom-boardroom.min.js', 'production/build/encom-boardroom.min.js');
    for (const asset of ['index.html', 'css', 'images', 'js']) {
        cpSync(asset, `production/${asset}`, { recursive: true });
    }
    console.log('production/ assembled (index.html, css/, images/, js/, build/)');
}