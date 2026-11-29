const $ = (id) => document.getElementById(id);
const flagName = 'ci_recovery_checklist';
const metric = 'ci_first_fix_correct';
const variants = ['control', 'checklist'];
const challenge = $('challenge');
let variant = 'control';
let live;
let busy = false;

function render(next) {
  variant = next;
  challenge.reset();
  challenge.querySelector('fieldset').disabled = false;
  $('submit').disabled = false;
  $('feedback').textContent = '';
  $('checklist').hidden = next !== 'checklist';
  $('practice').querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.variant === next));
  });
}

function result(correct) {
  challenge.querySelector('fieldset').disabled = true;
  $('submit').disabled = true;
  $('feedback').textContent = correct
    ? 'Correct. Commit the regenerated lockfile so npm ci can reproduce the install.'
    : 'The manifest and lockfile disagree. Regenerate and commit the lockfile, then rerun CI.';
}

async function initialize(key, identity) {
  if (!globalThis.flagsmith) throw new Error('Flagsmith SDK failed to load.');
  await flagsmith.init({ environmentID: key, enableEvents: true, identity });
}

function assignment() {
  const flag = flagsmith.getExperimentFlag(flagName);
  if (!flag?.enabled || !variants.includes(flag.value)) {
    throw new Error('Enable the experiment flag with control or checklist as its value.');
  }
  return flag.value;
}

$('practice').addEventListener('click', (event) => {
  if (!live && event.target.dataset.variant) render(event.target.dataset.variant);
});
$('settings').onclick = () => $('connect').showModal();
$('cancel').onclick = () => $('connect').close();

$('connection').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy || live) return;
  busy = true;
  $('connect-submit').disabled = true;
  $('connect-status').textContent = 'Connecting…';
  try {
    const key = $('key').value.trim();
    const idKey = 'first-fix:identity:' + key;
    const identity = localStorage.getItem(idKey) || 'visitor-' + crypto.randomUUID();
    localStorage.setItem(idKey, identity);
    const answerKey = 'first-fix:answer:' + key;
    const previous = localStorage.getItem(answerKey);
    await initialize(key, identity);
    const next = assignment();
    await flagsmith.flushEvents();
    live = { key, answerKey };
    render(next);
    if (previous !== null) result(previous === 'correct');
    $('practice').hidden = true;
    $('send').hidden = true;
    $('settings').hidden = true;
    $('mode').textContent = 'Flagsmith experiment · ' + (next === 'control' ? 'A' : 'B');
    $('key').value = '';
    $('connect').close();
  } catch (error) {
    $('connect-status').textContent = error.message;
  } finally {
    busy = false;
    $('connect-submit').disabled = false;
  }
});

challenge.addEventListener('submit', async (event) => {
  event.preventDefault();
  if ($('submit').disabled) return;
  const correct = new FormData(challenge).get('fix') === 'lock';
  result(correct);
  if (!live) return;
  localStorage.setItem(live.answerKey, correct ? 'correct' : 'incorrect');
  if (!correct) return;
  try {
    flagsmith.trackEvent(metric, { source: 'human' });
    await flagsmith.flushEvents();
  } catch {
    $('feedback').textContent += ' Event delivery could not be verified.';
  }
});

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function summarize(totals) {
  return variants.map((name) => {
    const { correct, exposed } = totals[name];
    return name + ' ' + correct + '/' + exposed + (exposed ? ' (' + (100 * correct / exposed).toFixed(1) + '%)' : '');
  }).join(' · ');
}

async function simulate(send) {
  if (busy || (send && live)) return;
  const count = $('count').valueAsNumber;
  if (!Number.isInteger(count) || count < 20 || count > 400) {
    $('sim-status').textContent = 'Enter an integer from 20 to 400.';
    return;
  }
  const key = send ? $('synthetic-key').value.trim() : '';
  if (send && !key) {
    $('sim-status').textContent = 'Enter the client-side SDK key for the dedicated synthetic environment.';
    $('synthetic-key').focus();
    return;
  }
  busy = true;
  $('simulate').disabled = $('send').disabled = true;
  const random = randomSequence(281126);
  const run = send ? 'synthetic-' + crypto.randomUUID() : '';
  const totals = { control: { exposed: 0, correct: 0 }, checklist: { exposed: 0, correct: 0 } };
  try {
    if (send) await initialize(key, run + '-0');
    for (let index = 0; index < count; index += 1) {
      const previewVariant = random() < 0.5 ? 'control' : 'checklist';
      let next = previewVariant;
      if (send) {
        if (index) await flagsmith.identify(run + '-' + index);
        next = assignment();
      }
      totals[next].exposed += 1;
      if (random() < (next === 'checklist' ? 0.72 : 0.56)) {
        totals[next].correct += 1;
        if (send) flagsmith.trackEvent(metric, { source: 'synthetic', run });
      }
      if (send && (index + 1) % 10 === 0) {
        $('sim-status').textContent = 'Evaluated ' + (index + 1) + ' of ' + count + ' synthetic identities…';
        await flagsmith.flushEvents();
      }
    }
    if (send) await flagsmith.flushEvents();
    $('sim-status').textContent = (send ? 'Synthetic run completed. Verify ingestion in Flagsmith. ' : 'Preview only. Assumed rates 56% and 72%. ') + summarize(totals);
  } catch (error) {
    $('sim-status').textContent = 'Run stopped. Check Flagsmith for partial events before retrying. ' + error.message;
  } finally {
    busy = false;
    $('simulate').disabled = $('send').disabled = false;
  }
}

$('simulate').onclick = () => simulate(false);
$('send').onclick = () => simulate(true);
$('send').hidden = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && live) flagsmith.flushEvents().catch(() => {});
});
render(variant);
