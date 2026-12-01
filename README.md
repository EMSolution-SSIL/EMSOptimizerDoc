# For Users
The website as accessible through https://emsolution-ssil.github.io/EMSOptimizerDoc/.

# For Developers
## 1. Initial Setup
1. Install [Node.js](https://nodejs.org/en/download/) (LTS version recommended).
    ```bash
    node -v
    ```
2. Clone the repository to your local machine.
    ```bash   
    git clone xxx
    ```
3. Navigate to the cloned directory in your terminal.
    ```bash
    cd EMSOptimizerDoc
    ```
4. Install the dependencies 
    ```bash
    npm install
    ```

## 2. Running the Development Server
```bash
npm run start
```

## 3. Deploying the Documentation
```bash
$env:GIT_USER="<Your GitHub username>"
npm run deploy
```
This will build the documentation and deploy it to the `gh-pages` branch of your repository. It might take a few minutes for the changes to be reflected on the live site.

## 4. Linking to versioned docs from blog posts

Write the target version in each blog link, including pre-release posts:

```md
[Configuration](/docs/0.7.1/docs/guides/optimization_config)
```

The blog link plugin uses `versions.json` to choose the published URL at build time. A version newer than the latest release links to `/docs/next/...`, the latest release links to `/docs/...`, and older releases link to `/docs/<version>/...`. When a new version is added to `versions.json`, existing blog posts need no link edits. For an unreleased version, the blog filename must include the same version, such as `12-01-pre-release-v0.7.1.md`.
