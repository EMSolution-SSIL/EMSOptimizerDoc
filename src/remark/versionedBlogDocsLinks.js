import {readFileSync} from 'node:fs';

const versionsFile = new URL('../../versions.json', import.meta.url);
const versionedDocsLink = /^\/docs\/(\d+\.\d+\.\d+)(\/[^?#]+)([?#].*)?$/;
const blogVersionInFilename = /(?:^|[\\/])\d{2}-\d{2}-(?:pre-release|release)-v(\d+\.\d+\.\d+)\.mdx?$/;

function compareVersions(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

export function resolveVersionedDocsLink(url, releasedVersions, sourcePath) {
  const match = versionedDocsLink.exec(url);
  if (!match) return url;

  const [, version, documentPath, suffix = ''] = match;
  const latest = releasedVersions[0];
  if (!latest) throw new Error('versions.json must contain a released documentation version');

  if (releasedVersions.includes(version)) {
    return `/docs${version === latest ? '' : `/${version}`}${documentPath}${suffix}`;
  }

  const articleVersion = blogVersionInFilename.exec(sourcePath)?.[1];
  if (compareVersions(version, latest) > 0 && version === articleVersion) {
    return `/docs/next${documentPath}${suffix}`;
  }

  throw new Error(`No documentation version ${version} for blog link ${url} in ${sourcePath}`);
}

export default function versionedBlogDocsLinks() {
  const releasedVersions = JSON.parse(readFileSync(versionsFile, 'utf8'));

  return (tree, file) => {
    function visit(node) {
      if (node.type === 'link' || node.type === 'definition') {
        node.url = resolveVersionedDocsLink(node.url, releasedVersions, file.path);
      }
      for (const child of node.children ?? []) visit(child);
    }
    visit(tree);
  };
}
