import assert from 'node:assert/strict';
import test from 'node:test';
import versionedBlogDocsLinks, {resolveVersionedDocsLink} from '../src/remark/versionedBlogDocsLinks.js';

const currentVersions = ['0.7.0', '0.6.2'];
const releaseArticle = 'blog/2026/10-09-release-v0.7.0.md';
const prereleaseArticle = 'blog/2026/12-01-pre-release-v0.7.1.md';

test('maps the latest release to the unversioned docs route', () => {
  assert.equal(
    resolveVersionedDocsLink('/docs/0.7.0/docs/guides/commands', currentVersions, releaseArticle),
    '/docs/docs/guides/commands',
  );
});

test('keeps archived releases on their numbered routes', () => {
  assert.equal(
    resolveVersionedDocsLink('/docs/0.6.2/showcase/intro#results', currentVersions, releaseArticle),
    '/docs/0.6.2/showcase/intro#results',
  );
});

test('maps an unreleased article to next in both locales', () => {
  for (const path of [prereleaseArticle, `i18n/en/docusaurus-plugin-content-blog/2026/12-01-pre-release-v0.7.1.md`]) {
    assert.equal(
      resolveVersionedDocsLink('/docs/0.7.1/docs/advanced/shape_morphing', currentVersions, path),
      '/docs/next/docs/advanced/shape_morphing',
    );
  }
});

test('moves article links automatically as new versions are released', () => {
  const url = '/docs/0.7.1/docs/advanced/shape_morphing';
  assert.equal(resolveVersionedDocsLink(url, ['0.7.1', ...currentVersions], prereleaseArticle), '/docs/docs/advanced/shape_morphing');
  assert.equal(resolveVersionedDocsLink(url, ['0.7.2', '0.7.1', ...currentVersions], prereleaseArticle), url);
});

test('rejects unknown versions and leaves unrelated links alone', () => {
  assert.throws(() => resolveVersionedDocsLink('/docs/0.7.1/docs/intro', currentVersions, releaseArticle));
  assert.throws(() => resolveVersionedDocsLink('/docs/0.6.1/docs/intro', currentVersions, releaseArticle));
  assert.equal(resolveVersionedDocsLink('https://example.com/docs/0.7.0', currentVersions, releaseArticle), 'https://example.com/docs/0.7.0');
});

test('rewrites Markdown links before Docusaurus handles them', () => {
  const tree = {type: 'root', children: [{type: 'paragraph', children: [{type: 'link', url: '/docs/0.7.0/docs/intro', children: []}]}]};
  versionedBlogDocsLinks()(tree, {path: releaseArticle});
  assert.equal(tree.children[0].children[0].url, '/docs/docs/intro');
});
