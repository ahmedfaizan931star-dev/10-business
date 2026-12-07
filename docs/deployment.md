# Deployment and verification

## GitHub Pages

Expected gallery address: `https://ahmedfaizan931star-dev.github.io/10-business/`.

The repository is private. GitHub Pages supports private repositories on eligible GitHub plans; a ChatGPT plan does not determine GitHub Pages eligibility. Do not change repository visibility or purchase a subscription automatically.

Before the first deployment, an administrator must open this repository's **Settings → Pages** and choose **GitHub Actions** under **Build and deployment → Source**. The GitHub integration used to write source files does not expose Pages administration. A workflow's default `GITHUB_TOKEN` also cannot enable a new Pages site; the Pages action can deploy after the site has been enabled.

The workflow is already configured to deploy the validated `dist/` artifact using the `github-pages` environment. If the quality job passed but the deploy job failed because Pages was not enabled, enable the setting and rerun the failed deployment job. There is no reason to bypass checks or rebuild unrelated code.

If GitHub offers an upgrade requirement for this private repository, choose whether to keep it private on an eligible plan or authorize a different hosting arrangement. Making a repository public exposes its source and history and is a separate decision.

## Quality gate

1. `npm ci`: install exact versions from the committed lockfile.
2. `npm test`: validate the 100-entry manifest, category/stack distribution, assets, escaping and native source conversion.
3. `npm run build`: compile 80 Vite entries and 20 Astro routes and generate all standalone source ZIPs.
4. `npm run screenshots`: capture all 100 rendered websites and build their compressed thumbnail images.
5. `npm run test:site`: check all internal links, local assets, file-size budgets, source ZIP contents and manifest routes.
6. `npm run test:browser`: test all templates at desktop and 360px mobile widths, mobile menus and form success states; check gallery search/filter/sort/save/dialog/download flows and WCAG A/AA accessibility on representative categories.
7. `npm run test:downloads`: extract one independent starter per technology, compile it outside the repository and check its rendered images and JavaScript in a browser.

The `quality-reports` artifact contains build details, static checks and browser reports. `github-pages` is the deployment artifact. A success badge or report applies to the commit attached to its workflow run, not future revisions.

## Other static hosts

`dist/` contains the deployable website. The default build uses `/10-business/` as its public base. To deploy at another path, update `BASE` and `SITE` in `scripts/lib.mjs`, regenerate, and rerun the complete gate. All individual preview routes are under `templates/<slug>/`.

## Official references

- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://github.com/actions/configure-pages/blob/main/action.yml
- https://vite.dev/guide/build
- https://docs.astro.build/en/reference/configuration-reference/
