import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

export const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url));

export function createMetadataValidator(schema) {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  return (content) => {
    let samples;
    try {
      samples = JSON.parse(content);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      return [`Invalid JSON: ${error.message}`];
    }
    if (!validate(samples)) {
      return validate.errors.map(error => `${error.instancePath || '/'}: ${error.message}`);
    }
    return samples.length ? [] : ['Must contain at least one sample.'];
  };
}

export function validateSamples(root = repositoryRoot) {
  const schema = JSON.parse(readFileSync(join(root, 'templates', 'metadata-schema.json'), 'utf8'));
  const validate = createMetadataValidator(schema);
  const errors = [];
  let fileCount = 0;
  for (const folder of readdirSync(join(root, 'samples'), { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    const assets = join(root, 'samples', folder.name, 'assets');
    let files;
    try {
      files = readdirSync(assets);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      continue;
    }
    if (!files.includes('sample.json')) continue;
    const filename = `samples/${folder.name}/assets/sample.json`;
    fileCount++;
    errors.push(...validate(readFileSync(join(assets, 'sample.json'), 'utf8'))
      .map(error => `${filename}: ${error}`));
  }
  if (!fileCount) errors.push('No sample metadata files found.');
  return { fileCount, errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = validateSamples(resolve(process.argv[2] ?? repositoryRoot));
  for (const error of result.errors) console.error(error);
  console.log(`Checked ${result.fileCount} metadata files; ${result.errors.length} error(s).`);
  process.exitCode = result.errors.length ? 1 : 0;
}
