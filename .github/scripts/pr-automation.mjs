import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { createMetadataValidator, repositoryRoot } from './validate-samples.mjs';
import { affectedSamples, validateSamplePr } from './validate-pr.mjs';

const readJson = path => JSON.parse(readFileSync(join(repositoryRoot, path), 'utf8'));
const rules = readJson('.github/validate-sample-pr-rules.json');
const validateMetadata = createMetadataValidator(readJson('templates/metadata-schema.json'));
const feedbackMarker = '<!-- pnp-sample-validation -->';

export async function inspectPullRequest(github, repo, pr, kind = 'all') {
  const files = await github.paginate(github.rest.pulls.listFiles, {
    ...repo, pull_number: pr.number, per_page: 100
  });
  if (files.length !== pr.changed_files) {
    throw new Error(`GitHub returned ${files.length} of ${pr.changed_files} changed files; refusing partial validation.`);
  }
  const readBlob = async sha => {
    const { data } = await github.rest.git.getBlob({ ...repo, file_sha: sha });
    if (data.encoding !== 'base64') throw new Error('Unsupported GitHub blob encoding.');
    return Buffer.from(data.content, 'base64').toString('utf8');
  };
  const metadataErrors = [];
  if (kind !== 'sample') {
    for (const file of files) {
      if (file.status === 'removed' || !/^samples\/.+\/assets\/sample\.json$/.test(file.filename)) continue;
      metadataErrors.push(...validateMetadata(await readBlob(file.sha))
        .map(error => `${file.filename}: ${error}`));
    }
  }
  let results = [];
  const skipped = pr.labels.some(label => label.name === 'skip-validation');
  if (kind !== 'metadata' && !skipped) {
    const folders = affectedSamples(files, rules.contributionsFolder);
    const samples = new Map();
    if (folders.length) {
      const { data } = await github.rest.git.getTree({ ...repo, tree_sha: pr.head.sha, recursive: 'true' });
      if (data.truncated) throw new Error('GitHub truncated the sample file tree; refusing partial validation.');
      for (const folder of folders) {
        const prefix = `${rules.contributionsFolder}/${folder}/`;
        const entries = data.tree.filter(entry => entry.type === 'blob' &&
          entry.mode !== '120000' && entry.path.startsWith(prefix));
        const readme = entries.find(entry => entry.path === `${prefix}README.md`);
        samples.set(folder, {
          files: entries.map(entry => entry.path.slice(prefix.length)),
          readme: readme ? await readBlob(readme.sha) : ''
        });
      }
    }
    results = validateSamplePr(files, samples, rules);
  }
  return { metadataErrors, results, skipped };
}

export async function checkPullRequest({ github, context, core }, kind) {
  const { data: pr } = await github.rest.pulls.get({ ...context.repo, pull_number: context.issue.number });
  const result = await inspectPullRequest(github, context.repo, pr, kind);
  const failures = kind === 'metadata' ? result.metadataErrors :
    result.results.filter(rule => !rule.success).map(rule => `${rule.folder || 'PR'}: ${rule.rule}`);
  for (const error of failures) {
    if (kind === 'metadata') core.error(error);
    else core.warning(error);
  }
  await core.summary.addHeading(kind === 'metadata' ? 'Sample metadata' : 'Sample contribution guidance')
    .addRaw(failures.length ? `${failures.length} problem(s); see the job annotations.` :
      'No problems found in the changed samples.').write();
  if (kind === 'metadata' && failures.length) core.setFailed('Invalid sample metadata.');
}

export async function currentPullRequests(github, repo, run, expectedPath) {
  if (run.event !== 'pull_request' || run.path !== expectedPath) {
    throw new Error('Unexpected source workflow or event.');
  }
  const associated = run.pull_requests.length ? run.pull_requests :
    await github.paginate(github.rest.pulls.list, {
      ...repo, state: 'open',
      head: `${run.head_repository.owner.login}:${run.head_branch}`, per_page: 100
    });
  const current = [];
  for (const entry of associated) {
    const { data: pr } = await github.rest.pulls.get({ ...repo, pull_number: entry.number });
    if (pr.state === 'open' && pr.base.repo.full_name === `${repo.owner}/${repo.repo}` &&
        pr.base.ref === 'main' && pr.head.sha === run.head_sha &&
        pr.head.repo?.full_name === run.head_repository.full_name &&
        pr.head.ref === run.head_branch) current.push(pr);
  }
  return current;
}

async function updateComment(github, repo, number, marker, body) {
  const comments = await github.paginate(github.rest.issues.listComments, {
    ...repo, issue_number: number, per_page: 100
  });
  const previous = comments.find(comment => comment.user.login === 'github-actions[bot]' &&
    comment.body.includes(marker));
  if (previous) {
    if (previous.body !== body) await github.rest.issues.updateComment({ ...repo, comment_id: previous.id, body });
  } else {
    await github.rest.issues.createComment({ ...repo, issue_number: number, body });
  }
}

export async function reportValidation({ github, context, core }) {
  const { data: run } = await github.rest.actions.getWorkflowRun({
    ...context.repo, run_id: context.payload.workflow_run.id
  });
  const prs = await currentPullRequests(github, context.repo, run, '.github/workflows/validate-sample-pr.yml');
  for (const pr of prs) {
    if (pr.user.login === 'dependabot[bot]') continue;
    const { metadataErrors, results, skipped } = await inspectPullRequest(github, context.repo, pr);
    if (skipped) {
      core.info(`PR #${pr.number}: contribution guidance skipped by label.`);
      continue;
    }
    if (!results.length && !metadataErrors.length) continue;
    const hasIssues = metadataErrors.length > 0 || results.some(result => !result.success);
    const lines = [
      feedbackMarker,
      `Sample PR validation for #${pr.number}`,
      '---',
      `## Validation status: ${hasIssues ? 'warnings' : 'success'}`,
      '',
      'We validate contributions against the [contribution guidance](https://github.com/pnp/sp-dev-fx-webparts/blob/main/CONTRIBUTING.md).',
      '',
      'Validation|Status',
      '---|---',
      ...results.map(result => `[${result.folder ? `${result.folder}: ` : ''}${result.rule}](${result.href})|${result.success ? 'Succeeded' : 'Warning'}`)
    ];
    if (metadataErrors.length) {
      lines.push('', '### Sample metadata errors', ...metadataErrors.map(error =>
        `- ${error.replace(/[<>&`@|]/g, character => `&#${character.charCodeAt(0)};`).replace(/\r?\n/g, ' ')}`));
    }
    // Re-check the head immediately before writing feedback for the inspected revision.
    const { data: latest } = await github.rest.pulls.get({ ...context.repo, pull_number: pr.number });
    if (latest.head.sha !== pr.head.sha || latest.state !== 'open') continue;
    await updateComment(github, context.repo, pr.number, feedbackMarker, lines.join('\n'));
    const wanted = `Sample validation: ${hasIssues ? 'Warning' : 'Success'}`;
    const unwanted = `Sample validation: ${hasIssues ? 'Success' : 'Warning'}`;
    await github.rest.issues.addLabels({ ...context.repo, issue_number: pr.number, labels: [wanted] });
    if (latest.labels.some(label => label.name === unwanted)) {
      await github.rest.issues.removeLabel({ ...context.repo, issue_number: pr.number, name: unwanted });
    }
  }
}

function configuredLabelAction(event, issue, config) {
  if (event.number !== issue.number ||
      !['labeled', 'unlabeled'].includes(event.action) || typeof event.label !== 'string') {
    throw new Error('Invalid or stale label event.');
  }
  const present = issue.labels.some(label => label.name === event.label);
  if (present !== (event.action === 'labeled')) return undefined;
  const key = event.action === 'unlabeled' ? `-${event.label}` : event.label;
  return Object.hasOwn(config, key) ? config[key] : undefined;
}

export function labelAction(event, pr, config) {
  if (event.headSha !== pr.head.sha) throw new Error('Invalid or stale PR label event.');
  return configuredLabelAction(event, pr, config);
}

export async function reportIssueLabel({ github, context, core }) {
  if (context.eventName !== 'issues' || context.payload.issue.pull_request) {
    throw new Error('Expected an issue label event, not a pull request.');
  }
  const event = {
    number: context.issue.number, action: context.payload.action, label: context.payload.label.name
  };
  const { data: issue } = await github.rest.issues.get({ ...context.repo, issue_number: event.number });
  if (issue.pull_request) throw new Error('Refusing to process a PR through the issue-label path.');
  const config = parse(readFileSync(join(repositoryRoot, '.github', 'label-actions.yml'), 'utf8'));
  const action = configuredLabelAction(event, issue, config);
  if (!action) {
    core.info('No current configured action for this issue label event.');
    return;
  }
  if (action.comment) {
    const marker = `<!-- pnp-label-action:${context.runId} -->`;
    await updateComment(github, context.repo, issue.number, marker, `${marker}\n${action.comment}`);
  }
  if (action.close === true) {
    const { data: latest } = await github.rest.issues.get({ ...context.repo, issue_number: issue.number });
    if (latest.state === 'open' && configuredLabelAction(event, latest, config)?.close === true) {
      await github.rest.issues.update({ ...context.repo, issue_number: issue.number, state: 'closed' });
    }
  }
}

export async function reportLabel({ github, context, core }, eventPath) {
  const { data: run } = await github.rest.actions.getWorkflowRun({
    ...context.repo, run_id: context.payload.workflow_run.id
  });
  const prs = await currentPullRequests(github, context.repo, run, '.github/workflows/label-actions.yml');
  const eventFile = lstatSync(eventPath);
  if (!eventFile.isFile() || eventFile.size > 4096) throw new Error('Invalid PR label event file.');
  const event = JSON.parse(readFileSync(eventPath, 'utf8'));
  const config = parse(readFileSync(join(repositoryRoot, '.github', 'label-actions.yml'), 'utf8'));
  const pr = prs.find(pr => pr.number === event.number);
  if (!pr) {
    core.info('Ignoring label event for a closed or superseded PR revision.');
    return;
  }
  const action = labelAction(event, pr, config);
  if (!action) return;
  if (action.comment) {
    const marker = `<!-- pnp-label-action:${run.id} -->`;
    await updateComment(github, context.repo, pr.number, marker, `${marker}\n${action.comment}`);
  }
  if (action.close === true) {
    const { data: latest } = await github.rest.pulls.get({ ...context.repo, pull_number: pr.number });
    if (latest.state === 'open' && latest.head.sha === event.headSha &&
        labelAction(event, latest, config)?.close === true) {
      await github.rest.pulls.update({ ...context.repo, pull_number: pr.number, state: 'closed' });
    }
  }
}
