import fs from 'node:fs';
import { join } from 'node:path';

import { expect, test } from '@e2e/helper';

test('should allow to use tools.htmlPlugin to modify HTML plugin options', async ({
  build,
}) => {
  const rsbuild = await build({
    config: {
      tools: {
        htmlPlugin(config, { entryName }) {
          if (entryName === 'index') {
            config.scriptLoading = 'module';
          }
        },
      },
    },
  });

  const htmlPath = join(rsbuild.distPath, 'index.html');
  const content = await fs.promises.readFile(htmlPath, 'utf-8');

  const allScripts = /(<script [\s\S]*?>)/g.exec(content);

  expect(
    allScripts?.every((data) => data.includes('type="module"')),
  ).toBeTruthy();
});

test('should allow to use tools.htmlPlugin to return a new config object', async ({
  build,
}) => {
  const rsbuild = await build({
    config: {
      html: {
        crossorigin: true,
        tags: [
          {
            tag: 'div',
            children: 'extra div',
          },
        ],
      },
      tools: {
        htmlPlugin() {
          return {
            title: 'Hello',
          };
        },
      },
    },
  });

  const htmlPath = join(rsbuild.distPath, 'index.html');
  const content = await fs.promises.readFile(htmlPath, 'utf-8');

  expect(content).toContain('<title>Hello</title>');
  expect(content).toContain('crossorigin="anonymous"');
  expect(content).toContain('<div>extra div</div>');
});

test('should preserve default template when tools.htmlPlugin returns a cloned config', async ({
  build,
}) => {
  const rsbuild = await build({
    config: {
      tools: {
        htmlPlugin(config) {
          return {
            ...config,
            scriptLoading: 'blocking',
          };
        },
      },
    },
  });

  const htmlPath = join(rsbuild.distPath, 'index.html');
  const content = await fs.promises.readFile(htmlPath, 'utf-8');

  expect(content).toContain('<div id="root"></div>');
  const scriptTags = content.match(/<script\b[^>]*>/g) || [];
  expect(scriptTags.length).toBeGreaterThan(0);
  expect(scriptTags.every((tag) => !tag.includes('defer'))).toBeTruthy();
});
