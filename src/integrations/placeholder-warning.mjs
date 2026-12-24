// Warns at build time about pieces still marked `placeholder: true`,
// so sample entries are not forgotten before launch. Never fails the build.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export default function placeholderWarning({ dir = 'content/projects' } = {}) {
  let projectsDir;
  return {
    name: 'placeholder-warning',
    hooks: {
      'astro:config:done': ({ config }) => {
        projectsDir = new URL(`${dir}/`, config.srcDir);
      },
      'astro:build:done': async ({ logger }) => {
        try {
          const files = (await readdir(projectsDir, { recursive: true }))
            .filter((f) => f.endsWith('.md'))
            .sort();
          const samples = [];
          for (const file of files) {
            const text = await readFile(new URL(file, projectsDir), 'utf8');
            const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
            if (/^placeholder:\s*true\s*$/m.test(frontmatter)) samples.push(file.replace(/\.md$/, ''));
          }
          if (samples.length > 0) {
            logger.warn(
              `${samples.length} of ${files.length} pieces are still samples (placeholder: true): ${samples.join(', ')}`,
            );
          }
        } catch (error) {
          logger.warn(`Could not check ${fileURLToPath(projectsDir)} for sample pieces: ${error.message}`);
        }
      },
    },
  };
}
