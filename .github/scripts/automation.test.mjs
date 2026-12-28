import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { parse } from 'yaml';
import { createMetadataValidator, repositoryRoot } from './validate-samples.mjs';
import { validateSamplePr } from './validate-pr.mjs';
import { checkPullRequest, currentPullRequests, inspectPullRequest, labelAction, reportIssueLabel, reportLabel, reportValidation } from './pr-automation.mjs';

const json = path => JSON.parse(readFileSync(join(repositoryRoot, path), 'utf8'));
const schema = json('templates/metadata-schema.json');
const validManifest = json('templates/sample-template.json');
const rules = json('.github/validate-sample-pr-rules.json');
const validateMetadata = createMetadataValidator(schema);
const repo = { owner: 'pnp', repo: 'sp-dev-fx-webparts' };
const fullName = `${repo.owner}/${repo.repo}`;
const validSample = () => ({
  files: ['README.md', '.nvmrc', 'assets/screenshot.png', 'assets/sample.json', 'src/index.ts'],
  readme: '<img src="https://m365-visitor-stats.azurewebsites.net/sp-dev-fx-webparts/samples/react-example" />'
});
const change = (filename, status = 'modified') => ({ filename, status, sha: filename });
const pr = () => ({
  number: 42, state: 'open', changed_files: 1, labels: [],
  base: { ref: 'main', repo: { full_name: fullName } },
  head: { sha: 'current-sha', ref: 'feature', repo: { full_name: 'contributor/fork' } },
  user: { login: 'contributor' }
});
const run = () => ({
  id: 123, event: 'pull_request', path: '.github/workflows/validate-sample-pr.yml',
  head_sha: 'current-sha', head_branch: 'feature',
  head_repository: { full_name: 'contributor/fork', owner: { login: 'contributor' } },
  pull_requests: [{ number: 42 }]
});

function apiFixture(files = [change('samples/react-example/assets/sample.json')]) {
  const sample = validSample();
  const current = { ...pr(), changed_files: files.length };
  const writes = [];
  const github = {
    paginate: async (method, options) => {
      assert.equal(options.per_page, 100);
      return method(options);
    },
    rest: {
      pulls: {
        get: async () => ({ data: current }),
        listFiles: async () => files,
        list: async options => {
          assert.equal(options.head, 'contributor:feature');
          return [{ number: 42 }];
        }
      },
      git: {
        getBlob: async ({ file_sha }) => ({
          data: { encoding: 'base64', content: Buffer.from(file_sha === 'readme' ?
            sample.readme : JSON.stringify(validManifest)).toString('base64') }
        }),
        getTree: async () => ({
          data: { truncated: false, tree: sample.files.map(path => ({
            path: `samples/react-example/${path}`, type: 'blob', mode: '100644',
            sha: path === 'README.md' ? 'readme' : path
          })) }
        })
      },
      actions: { getWorkflowRun: async () => ({ data: run() }) },
      issues: {
        listComments: async () => [],
        createComment: async options => writes.push(['comment', options]),
        updateComment: async options => writes.push(['update-comment', options]),
        addLabels: async options => writes.push(['add-labels', options]),
        removeLabel: async options => writes.push(['remove-label', options])
      }
    }
  };
  return { github, current, sample, writes };
}

test('metadata accepts a valid manifest and rejects malformed JSON, empty arrays and missing fields', () => {
  assert.deepEqual(validateMetadata(JSON.stringify(validManifest)), []);
  assert.match(validateMetadata('{')[0], /Invalid JSON/);
  assert.match(validateMetadata('[]')[0], /at least one/);
  const missing = structuredClone(validManifest);
  delete missing[0].title;
  assert.ok(validateMetadata(JSON.stringify(missing)).some(error => error.includes('title')));
});

test('metadata validates calendar dates and every author, thumbnail and reference', () => {
  for (const [field, value] of [
    ['creationDateTime', '2026-02-30'],
    ['authors', [...validManifest[0].authors, {}]],
    ['thumbnails', [...validManifest[0].thumbnails, {}]],
    ['references', [...validManifest[0].references, {}]]
  ]) {
    const invalid = structuredClone(validManifest);
    invalid[0][field] = value;
    assert.ok(validateMetadata(JSON.stringify(invalid)).length, field);
  }
});

test('the metadata CLI exits nonzero for invalid input and succeeds after correction', () => {
  const root = mkdtempSync(join(tmpdir(), 'pnp-metadata-'));
  try {
    mkdirSync(join(root, 'templates'));
    mkdirSync(join(root, 'samples', 'react-test', 'assets'), { recursive: true });
    writeFileSync(join(root, 'templates', 'metadata-schema.json'), JSON.stringify(schema));
    const manifest = join(root, 'samples', 'react-test', 'assets', 'sample.json');
    writeFileSync(manifest, '{');
    const script = join(repositoryRoot, '.github', 'scripts', 'validate-samples.mjs');
    const invalid = spawnSync(process.execPath, [script, root], { encoding: 'utf8' });
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /Invalid JSON/);
    writeFileSync(manifest, JSON.stringify(validManifest));
    assert.equal(spawnSync(process.execPath, [script, root]).status, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('contribution rules accept an existing complete sample and ignore non-sample maintenance PRs', () => {
  const files = [change('samples/react-example/src/index.ts')];
  const result = validateSamplePr(files, new Map([['react-example', validSample()]]), rules);
  assert.equal(result.length, 10);
  assert.ok(result.every(result => result.success));
  assert.deepEqual(validateSamplePr([change('CONTRIBUTING.md')], new Map(), rules), []);
});

test('each required file and the HTML visitor image are independently enforced', () => {
  for (const filename of ['README.md', '.nvmrc', 'assets/screenshot.png']) {
    const sample = validSample();
    sample.files = sample.files.filter(file => file !== filename);
    if (filename === 'README.md') sample.readme = '';
    assert.ok(validateSamplePr([change('samples/react-example/src/index.ts')],
      new Map([['react-example', sample]]), rules).some(rule => !rule.success), filename);
  }
  const sample = validSample();
  sample.readme = '![Visitor](https://m365-visitor-stats.azurewebsites.net/test)';
  assert.ok(validateSamplePr([change('samples/react-example/README.md')],
    new Map([['react-example', sample]]), rules)
    .some(rule => rule.rule === rules.requireVisitorStats.rule && !rule.success));
});

test('forbidden files are rejected, including a nested application package', () => {
  for (const filename of ['app.sppkg', 'sharepoint/solution/app.sppkg',
    'node_modules/package/index.js', 'lib/index.js', 'upgrade-report.md']) {
    const sample = validSample();
    sample.files.push(filename);
    assert.ok(validateSamplePr([change(`samples/react-example/${filename}`, 'added')],
      new Map([['react-example', sample]]), rules).some(rule => !rule.success), filename);
  }
});

test('all affected samples, invalid folder names and changes outside samples are checked', () => {
  const samples = new Map([['react-example', validSample()], ['bad-name', { files: ['src/index.ts'], readme: '' }]]);
  const results = validateSamplePr([
    change('samples/react-example/src/index.ts'), change('samples/bad-name/src/index.ts'), change('README.md')
  ], samples, rules);
  assert.equal(results.find(rule => rule.rule === rules.limitToSingleFolder.rule).success, false);
  assert.ok(results.some(rule => rule.folder === 'bad-name' && !rule.success));
});

test('renamed and removed samples do not reintroduce deleted files or skip a new empty sample', () => {
  const files = [{
    ...change('samples/react-new/src/index.ts', 'renamed'),
    previous_filename: 'samples/react-old/src/index.ts'
  }];
  const results = validateSamplePr(files, new Map([
    ['react-old', { files: [], readme: '' }], ['react-new', { files: [], readme: '' }]
  ]), rules);
  assert.ok(results.some(rule => rule.folder === 'react-new' && !rule.success));
  assert.ok(!results.some(rule => rule.folder === 'react-old'));
  assert.equal(validateSamplePr([change('samples/react-old/src/index.ts', 'removed')],
    new Map([['react-old', { files: [], readme: '' }]]), rules).length, 1);
});

test('API validation uses complete head-tree data for fork PRs, without invoking any write endpoint', async () => {
  const fixture = apiFixture();
  const result = await inspectPullRequest(fixture.github, repo, fixture.current);
  assert.deepEqual(result.metadataErrors, []);
  assert.ok(result.results.every(result => result.success));
  assert.deepEqual(fixture.writes, []);
});

test('metadata errors fail the check but contribution-guidance issues remain warning annotations', async () => {
  const fixture = apiFixture();
  const failures = [];
  const warnings = [];
  const summary = { addHeading() { return this; }, addRaw() { return this; }, async write() {} };
  const core = { summary, error() {}, warning: message => warnings.push(message),
    setFailed: message => failures.push(message) };
  fixture.sample.readme = '';
  await checkPullRequest({ github: fixture.github, context: { repo, issue: { number: 42 } }, core }, 'sample');
  assert.ok(warnings.length);
  assert.deepEqual(failures, []);
  fixture.github.rest.git.getBlob = async () => ({ data: { encoding: 'base64', content: 'ew==' } });
  await checkPullRequest({ github: fixture.github, context: { repo, issue: { number: 42 } }, core }, 'metadata');
  assert.deepEqual(failures, ['Invalid sample metadata.']);
});

test('partial changed-file lists and truncated trees fail instead of returning success', async () => {
  const fixture = apiFixture();
  fixture.current.changed_files = 3001;
  await assert.rejects(inspectPullRequest(fixture.github, repo, fixture.current), /refusing partial/);
  fixture.current.changed_files = 1;
  fixture.github.rest.git.getTree = async () => ({ data: { truncated: true, tree: [] } });
  await assert.rejects(inspectPullRequest(fixture.github, repo, fixture.current), /truncated/);
});

test('removed manifests are not fetched and skip-validation does not suppress metadata checks', async () => {
  const fixture = apiFixture([change('samples/react-example/assets/sample.json', 'removed')]);
  fixture.github.rest.git.getBlob = async () => { throw new Error('Must not fetch removed data'); };
  fixture.current.labels = [{ name: 'skip-validation' }];
  const result = await inspectPullRequest(fixture.github, repo, fixture.current);
  assert.deepEqual(result.metadataErrors, []);
  assert.deepEqual(result.results, []);
  const invalid = apiFixture();
  invalid.current.labels = [{ name: 'skip-validation' }];
  invalid.github.rest.git.getBlob = async () => ({ data: { encoding: 'base64', content: 'ew==' } });
  assert.ok((await inspectPullRequest(invalid.github, repo, invalid.current)).metadataErrors.length);
});

test('symlinked README and screenshots cannot satisfy contribution requirements', async () => {
  const fixture = apiFixture();
  const getTree = fixture.github.rest.git.getTree;
  fixture.github.rest.git.getTree = async () => {
    const response = await getTree();
    for (const entry of response.data.tree) entry.mode = '120000';
    return response;
  };
  const result = await inspectPullRequest(fixture.github, repo, fixture.current, 'sample');
  assert.ok(result.results.some(rule => !rule.success));
});

test('trusted feedback binds runs to their workflow path, current SHA, base repository and open PR', async () => {
  const fixture = apiFixture();
  assert.equal((await currentPullRequests(fixture.github, repo, run(), run().path)).length, 1);
  for (const update of [
    { state: 'closed' }, { head: { sha: 'newer-sha' } },
    { base: { ref: 'main', repo: { full_name: 'attacker/fork' } } },
    { base: { ref: 'other', repo: { full_name: fullName } } }
  ]) {
    const original = { ...fixture.current };
    Object.assign(fixture.current, update);
    assert.deepEqual(await currentPullRequests(fixture.github, repo, run(), run().path), []);
    Object.assign(fixture.current, original);
  }
  await assert.rejects(currentPullRequests(fixture.github, repo,
    { ...run(), event: 'push' }, run().path), /Unexpected/);
  await assert.rejects(currentPullRequests(fixture.github, repo, run(), 'another.yml'), /Unexpected/);
});

test('fork runs with no embedded PR list are resolved by head owner and branch, never artifact PR numbers', async () => {
  const fixture = apiFixture();
  assert.equal((await currentPullRequests(fixture.github, repo,
    { ...run(), pull_requests: [] }, run().path)).length, 1);
});

test('feedback posts recomputed results and swaps only validation labels', async () => {
  const fixture = apiFixture();
  fixture.current.labels = [{ name: 'Sample validation: Warning' }, { name: 'keep-this' }];
  const context = { repo, payload: { workflow_run: { id: 123 } } };
  await reportValidation({ github: fixture.github, context, core: { info() {} } });
  assert.deepEqual(fixture.writes.map(([method]) => method), ['comment', 'add-labels', 'remove-label']);
  assert.match(fixture.writes[0][1].body, /Validation status: success/);
  assert.deepEqual(fixture.writes[1][1].labels, ['Sample validation: Success']);
  assert.equal(fixture.writes[2][1].name, 'Sample validation: Warning');
});

test('feedback updates its existing bot comment instead of posting another one', async () => {
  const fixture = apiFixture();
  fixture.github.rest.issues.listComments = async () => [
    { id: 1, user: { login: 'contributor' }, body: '<!-- pnp-sample-validation -->' },
    { id: 2, user: { login: 'github-actions[bot]' }, body: '<!-- pnp-sample-validation --> old results' }
  ];
  await reportValidation({
    github: fixture.github, context: { repo, payload: { workflow_run: { id: 123 } } }, core: { info() {} }
  });
  assert.equal(fixture.writes[0][0], 'update-comment');
  assert.equal(fixture.writes[0][1].comment_id, 2);
  assert.ok(!fixture.writes.some(([method]) => method === 'comment'));
});

test('metadata errors produce warning feedback even when contribution guidance passes', async () => {
  const fixture = apiFixture();
  const getBlob = fixture.github.rest.git.getBlob;
  fixture.github.rest.git.getBlob = options => options.file_sha === 'readme' ? getBlob(options) :
    Promise.resolve({ data: { encoding: 'base64', content: 'ew==' } });
  await reportValidation({
    github: fixture.github, context: { repo, payload: { workflow_run: { id: 123 } } }, core: { info() {} }
  });
  assert.match(fixture.writes[0][1].body, /Sample metadata errors/);
  assert.deepEqual(fixture.writes[1][1].labels, ['Sample validation: Warning']);
});

test('label events are data only and cannot request arbitrary actions or target another revision', () => {
  const current = { ...pr(), labels: [{ name: 'status:invalid-issue' }] };
  const config = parse(readFileSync(join(repositoryRoot, '.github', 'label-actions.yml'), 'utf8'));
  const event = { number: 42, headSha: current.head.sha, action: 'labeled', label: 'status:invalid-issue' };
  assert.equal(labelAction(event, current, config).close, true);
  assert.equal(labelAction({ ...event, label: 'not-configured' }, current, config), undefined);
  assert.equal(labelAction({ ...event, action: 'unlabeled' }, current, config), undefined);
  for (const update of [{ number: 43 }, { headSha: 'old' }, { action: 'close' }]) {
    assert.throws(() => labelAction({ ...event, ...update }, current, config), /Invalid or stale/);
  }
});

test('verified label events execute only the trusted configured comment and close action', async () => {
  const root = mkdtempSync(join(tmpdir(), 'pnp-label-'));
  try {
    const fixture = apiFixture();
    fixture.current.labels = [{ name: 'status:invalid-issue' }];
    fixture.github.rest.actions.getWorkflowRun = async () =>
      ({ data: { ...run(), path: '.github/workflows/label-actions.yml' } });
    fixture.github.rest.pulls.update = async options => fixture.writes.push(['close', options]);
    const eventPath = join(root, 'event.json');
    writeFileSync(eventPath, JSON.stringify({
      number: 42, headSha: fixture.current.head.sha, action: 'labeled', label: 'status:invalid-issue',
      comment: 'UNTRUSTED COMMENT MUST NOT BE USED'
    }));
    await reportLabel({
      github: fixture.github, context: { repo, payload: { workflow_run: { id: 123 } } }, core: { info() {} }
    }, eventPath);
    assert.deepEqual(fixture.writes.map(([method]) => method), ['comment', 'close']);
    assert.match(fixture.writes[0][1].body, /Thank you for your submission/);
    assert.ok(!fixture.writes[0][1].body.includes('UNTRUSTED'));
    assert.equal(fixture.writes[1][1].pull_number, 42);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('issue label actions post trusted configured comments and close only after checking current labels', async () => {
  const fixture = apiFixture();
  fixture.current.labels = [{ name: 'status:invalid-issue' }];
  fixture.github.rest.issues.get = async () => ({ data: fixture.current });
  fixture.github.rest.issues.update = async options => fixture.writes.push(['close-issue', options]);
  const context = {
    repo, issue: { number: 42 }, eventName: 'issues', runId: 456,
    payload: { issue: { number: 42 }, action: 'labeled', label: { name: 'status:invalid-issue' } }
  };
  await reportIssueLabel({ github: fixture.github, context, core: { info() {} } });
  assert.deepEqual(fixture.writes.map(([method]) => method), ['comment', 'close-issue']);
  assert.match(fixture.writes[0][1].body, /Thank you for your submission/);
  assert.equal(fixture.writes[1][1].issue_number, 42);
  fixture.writes.length = 0;
  fixture.current.labels = [];
  await reportIssueLabel({ github: fixture.github, context, core: { info() {} } });
  assert.deepEqual(fixture.writes, []);
});

test('issue label actions reject PR events and do not close for comment-only labels', async () => {
  const fixture = apiFixture();
  fixture.current.labels = [{ name: 'status:wrong-author' }];
  fixture.github.rest.issues.get = async () => ({ data: fixture.current });
  fixture.github.rest.issues.update = async () => { throw new Error('Must not close'); };
  const context = {
    repo, issue: { number: 42 }, eventName: 'issues', runId: 456,
    payload: { issue: { number: 42 }, action: 'labeled', label: { name: 'status:wrong-author' } }
  };
  await reportIssueLabel({ github: fixture.github, context, core: { info() {} } });
  assert.deepEqual(fixture.writes.map(([method]) => method), ['comment']);
  await assert.rejects(reportIssueLabel({
    github: fixture.github, context: { ...context, eventName: 'pull_request' }, core: { info() {} }
  }), /Expected an issue label event/);
  fixture.current.pull_request = {};
  await assert.rejects(reportIssueLabel({ github: fixture.github, context, core: { info() {} } }),
    /Refusing to process a PR/);
});

test('workflow boundaries keep fork checks read-only, issue actions writable and feedback on default-branch code', () => {
  const workflow = name => parse(readFileSync(join(repositoryRoot, '.github', 'workflows', name), 'utf8'));
  for (const filename of ['validate-sample.yml', 'validate-sample-pr.yml']) {
    const config = workflow(filename);
    assert.ok(config.on.pull_request);
    assert.ok(!config.on.pull_request_target);
    assert.ok(Object.values(config.permissions).every(permission => permission === 'read'));
  }
  const labels = workflow('label-actions.yml');
  assert.deepEqual(labels.on.issues.types, ['labeled', 'unlabeled']);
  assert.deepEqual(labels.on.pull_request.types, ['labeled', 'unlabeled']);
  assert.equal(labels.jobs.reaction.if, "github.event_name == 'issues'");
  assert.equal(labels.jobs.reaction.permissions.issues, 'write');
  assert.equal(labels.jobs.reaction.steps[0].with.ref, '${{ github.event.repository.default_branch }}');
  assert.ok(!labels.jobs.reaction.steps.some(step => step.uses?.startsWith('dessant/label-actions@')));
  assert.ok(!labels.jobs['pr-label-event'].permissions);
  const feedback = workflow('pr-feedback.yml');
  assert.equal(feedback.jobs.feedback.steps[0].with.ref, '${{ github.event.repository.default_branch }}');
  assert.equal(feedback.jobs.feedback.steps[0].with['persist-credentials'], false);
  const dependabot = workflow('merge-dependabot.yml');
  assert.equal(dependabot.permissions['pull-requests'], 'read');
  assert.ok(!dependabot.jobs['auto-merge'].steps.some(step => step.uses?.startsWith('actions/checkout@')));
  const approval = dependabot.jobs['auto-merge'].steps[2];
  assert.match(approval.if, /version-update:semver-patch/);
  assert.match(approval.with.script, /commit_id: expected.head.sha/);
  assert.equal(approval.with['github-token'], '${{ secrets.mytoken }}');
  assert.match(dependabot.jobs['auto-merge'].steps[1].with.script, /Dependabot secret MYTOKEN/);
});

test('metadata publication has one automatic trigger and serializes current-default-branch writers', () => {
  const config = parse(readFileSync(join(repositoryRoot, '.github', 'workflows', 'combine-samples.yaml'), 'utf8'));
  assert.deepEqual(Object.keys(config.on).sort(), ['push', 'workflow_dispatch']);
  assert.deepEqual(config.on.push.branches, ['main']);
  assert.equal(config.concurrency['cancel-in-progress'], false);
  assert.ok(config.concurrency.group);
  assert.equal(config.jobs.process_samples.steps[0].with.ref, '${{ github.event.repository.default_branch }}');
});

test('metadata publication reports sample counts and errors through the actual shell steps', () => {
  const config = parse(readFileSync(join(repositoryRoot, '.github', 'workflows', 'combine-samples.yaml'), 'utf8'));
  const steps = config.jobs.process_samples.steps;
  const errorScript = steps.find(step => step.name.trim() === 'Check for sample errors').run;
  const summaryScript = steps.find(step => step.name.trim() === 'Summary').run
    .replace(/\$\{\{\s*steps\.\s*check_changes\.outputs\.changes\s*\}\}/g, 'false');
  const directory = mkdtempSync(join(tmpdir(), 'sample-publication-report-'));
  const execute = script => {
    const result = spawnSync('bash', ['--noprofile', '--norc', '-e', '-c', script], {
      cwd: directory, encoding: 'utf8', timeout: 10_000,
      env: { ...process.env, GITHUB_STEP_SUMMARY: 'summary.md' }
    });
    assert.equal(result.status, 0, result.error?.message || result.stderr);
    assert.equal(result.stderr, '');
    return result.stdout;
  };
  try {
    mkdirSync(join(directory, '.metadata'));
    writeFileSync(join(directory, '.metadata', 'samples.json'), JSON.stringify([{}, {}]));
    for (const hasErrors of [false, true]) {
      writeFileSync(join(directory, 'summary.md'), '');
      if (hasErrors) {
        writeFileSync(join(directory, '.metadata', 'errors.json'), JSON.stringify({
          errors: [{ file: 'samples/example/assets/sample.json', error: 'Malformed JSON fixture' }]
        }));
      }
      const annotations = execute(errorScript);
      execute(summaryScript);
      const summary = readFileSync(join(directory, 'summary.md'), 'utf8');
      assert.match(summary, /\*\*Valid Samples:\*\* 2/);
      assert.match(summary, /No changes detected/);
      if (hasErrors) {
        assert.match(annotations, /::warning file=samples\/example\/assets\/sample\.json::Malformed JSON fixture/);
        assert.match(summary, /\*\*Errors Found:\*\* 1/);
        assert.match(summary, /Malformed JSON fixture/);
        assert.doesNotMatch(summary, /\*\*No Errors\*\*/);
      } else {
        assert.equal(annotations, '');
        assert.match(summary, /\*\*No Errors\*\*/);
      }
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('Dependabot approval pins the inspected head and refuses later changes without writing', async () => {
  const config = parse(readFileSync(join(repositoryRoot, '.github', 'workflows', 'merge-dependabot.yml'), 'utf8'));
  const script = config.jobs['auto-merge'].steps[2].with.script;
  const execute = new (async function () {}).constructor('github', 'context', 'core', script);
  const fixture = apiFixture();
  fixture.current.user.login = 'dependabot[bot]';
  fixture.current.head.repo.full_name = fullName;
  fixture.github.rest.pulls.createReview = async options => fixture.writes.push(['review', options]);
  const context = {
    repo, payload: { pull_request: structuredClone(fixture.current), repository: { full_name: fullName } }
  };
  await execute(fixture.github, context, { info() {} });
  assert.equal(fixture.writes[0][1].commit_id, context.payload.pull_request.head.sha);
  assert.equal(fixture.writes[0][1].body, '@dependabot merge');
  fixture.writes.length = 0;
  fixture.current.head.sha = 'later-change';
  await execute(fixture.github, context, { info() {} });
  assert.deepEqual(fixture.writes, []);
});

test('a missing Dependabot credential fails with provisioning guidance before approval', async () => {
  const config = parse(readFileSync(join(repositoryRoot, '.github', 'workflows', 'merge-dependabot.yml'), 'utf8'));
  const script = config.jobs['auto-merge'].steps[1].with.script;
  const execute = new (async function () {}).constructor('core', script);
  const original = process.env.AUTOMERGE_TOKEN;
  const errors = [];
  try {
    delete process.env.AUTOMERGE_TOKEN;
    await execute({ setFailed: error => errors.push(error) });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /Dependabot secret MYTOKEN/);
    assert.match(errors[0], /GITHUB_TOKEN cannot authorize/);
  } finally {
    if (original === undefined) delete process.env.AUTOMERGE_TOKEN;
    else process.env.AUTOMERGE_TOKEN = original;
  }
});
