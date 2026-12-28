import { minimatch } from 'minimatch';

export function affectedSamples(files, contributionsFolder) {
  const prefix = `${contributionsFolder}/`;
  return [...new Set(files.flatMap(file => [file.filename, file.previous_filename])
    .filter(filename => filename?.startsWith(prefix))
    .map(filename => filename.slice(prefix.length).split('/')[0]))].sort();
}

export function validateSamplePr(files, samples, rules) {
  const folders = affectedSamples(files, rules.contributionsFolder);
  if (!folders.length) return [];
  const results = [];
  const add = (rule, success, folder) => {
    if (rule) results.push({ rule: rule.rule, href: rule.href, order: rule.order, success, folder });
  };
  add(rules.limitToSingleFolder, folders.length === 1 &&
    files.every(file => [file.filename, file.previous_filename].filter(Boolean)
      .every(filename => filename.startsWith(`${rules.contributionsFolder}/${folders[0]}/`))));

  for (const folder of folders) {
    const sample = samples.get(folder);
    // Removing an entire sample does not require adding its contribution files back.
    if (!sample.files.length && files.filter(file =>
      file.filename.startsWith(`${rules.contributionsFolder}/${folder}/`))
      .every(file => file.status === 'removed')) continue;
    add(rules.folderName, rules.folderName.acceptedFolders.some(pattern => minimatch(folder, pattern)), folder);
    add(rules.requireVisitorStats,
      /<img\s+[^>]*src=["']https:\/\/m365-visitor-stats\.azurewebsites\.net\/[^"']+["'][^>]*>/i
        .test(sample.readme), folder);
    for (const rule of rules.fileRules) {
      const pattern = rule.require || rule.forbid;
      if (!pattern) throw new Error(`Missing file pattern for rule: ${rule.rule}`);
      const exists = sample.files.some(filename => minimatch(filename, pattern, {
        dot: true, matchBase: !pattern.includes('/')
      }));
      add(rule, rule.forbid ? !exists : exists, folder);
    }
  }
  return results.sort((left, right) => left.order - right.order);
}
