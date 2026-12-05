const { Plugin, MarkdownRenderChild, Notice, TFile } = require('obsidian');

const MUSCLES = ['Legs and Back', 'Chest and Biceps', 'Back and Biceps', 'Chest and Triceps', 'Shoulders and Arms', 'Legs', 'Upper body', 'Lower body', 'Full body'];
const EXERCISES = ['Bench Press', 'Incline Dumbbell Press', 'Chest Fly', 'Push-up', 'Squat', 'Leg Press', 'Leg Extension', 'Leg Curl', 'Romanian Deadlift', 'Deadlift', 'Lat Pulldown', 'Pull-up', 'Seated Cable Row', 'Barbell Row', 'Overhead Press', 'Lateral Raise', 'Biceps Curl', 'Hammer Curl', 'Triceps Pushdown', 'Calf Raise'];
const BLOCK = /(^```gym-log[ \t]*\r?\n)([\s\S]*?)(\r?\n```[ \t]*(?=\r?\n|$))/gm;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const emptySet = () => ({ id: uid(), weight: '', reps: '', rpe: '' });
const emptyExercise = () => ({ id: uid(), name: '', sets: [emptySet(), emptySet(), emptySet()] });

function node(parent, tag, text, cls) {
  const el = parent.ownerDocument.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  parent.appendChild(el);
  return el;
}

class GymView extends MarkdownRenderChild {
  constructor(el, plugin, ctx, data) {
    super(el);
    this.plugin = plugin;
    this.ctx = ctx;
    this.data = data;
    this.queue = Promise.resolve();
  }
  onload() { this.draw(); }
  bind(el, event, fn) { this.registerDomEvent(el, event, fn); }
  button(parent, text, fn, label = text) {
    const b = node(parent, 'button', text);
    b.type = 'button'; b.setAttribute('aria-label', label);
    this.bind(b, 'click', fn);
    return b;
  }
  select(parent, options, value, label, fn) {
    const s = node(parent, 'select');
    s.setAttribute('aria-label', label);
    for (const [v, text] of options) { const o = node(s, 'option', text); o.value = v; }
    s.value = value;
    this.bind(s, 'change', () => fn(s.value));
    return s;
  }
  input(parent, value, label, fn, numeric) {
    const i = node(parent, 'input');
    i.setAttribute('aria-label', label);
    i.value = value ?? '';
    if (numeric) {
      i.type = 'number'; i.min = '0'; i.step = numeric === 'reps' ? '1' : '0.5';
      i.inputMode = numeric === 'reps' ? 'numeric' : 'decimal';
    } else { i.type = 'text'; }
    i.placeholder = numeric ? '—' : 'Enter a name';
    this.bind(i, 'change', () => {
      if (numeric && i.value !== '' && (!Number.isFinite(Number(i.value)) || Number(i.value) < 0 || (numeric === 'reps' && !Number.isInteger(Number(i.value))))) {
        new Notice(numeric === 'reps' ? 'Reps must be a whole number, zero or greater.' : 'Enter a weight of zero or greater.');
        i.value = value ?? ''; return;
      }
      fn(i.value === '' ? '' : numeric ? Number(i.value) : i.value);
    });
    return i;
  }
  save(mutate) {
    this.status.textContent = 'Saving…';
    this.queue = this.queue.then(async () => {
      const file = this.plugin.app.vault.getAbstractFileByPath(this.ctx.sourcePath);
      if (!(file instanceof TFile)) throw new Error('Workout note is no longer available.');
      let updated;
      await this.plugin.app.vault.process(file, text => {
        BLOCK.lastIndex = 0;
        let found = false;
        const next = text.replace(BLOCK, (whole, start, body, end) => {
          const current = JSON.parse(body);
          if (current.id !== this.data.id) return whole;
          if (found) throw new Error('Duplicate workout ID in this note.');
          found = true;
          mutate(current);
          updated = current;
          return start + JSON.stringify(current, null, 2) + end;
        });
        if (!found) throw new Error('Workout block changed. Reopen this note before editing.');
        return next;
      });
      this.data = updated;
      this.status.textContent = 'Saved';
      return true;
    }).catch(error => {
      this.status.textContent = 'Not saved — reopen the note';
      new Notice('Gym log: ' + error.message);
      return false;
    });
    return this.queue;
  }
  exerciseUpdate(id, fn) {
    return this.save(data => {
      const ex = data.exercises.find(e => e.id === id);
      if (!ex) throw new Error('Exercise changed on another device. Reopen this note.');
      fn(ex);
    });
  }
  draw() {
    const root = this.containerEl;
    root.replaceChildren(); root.classList.add('personal-gym-log');
    const bar = node(root, 'div', undefined, 'gym-heading');
    node(bar, 'strong', 'GYM PLAN');
    this.status = node(bar, 'span', 'Saved', 'gym-status');
    const fields = node(root, 'div', undefined, 'gym-fields');
    const muscleLabel = node(fields, 'label', 'Muscles trained');
    const custom = this.data.muscles && !MUSCLES.includes(this.data.muscles);
    this.select(muscleLabel, [['', 'Choose muscle groups…'], ...MUSCLES.map(x => [x, x]), ['custom', 'Custom…']], custom ? 'custom' : this.data.muscles, 'Muscles trained', v => {
      if (v === 'custom') { customWrap.hidden = false; customInput.focus(); }
      else { customWrap.hidden = true; this.save(d => { d.muscles = v; }); }
    });
    const customWrap = node(fields, 'label', 'Custom muscle groups'); customWrap.hidden = !custom;
    const customInput = this.input(customWrap, custom ? this.data.muscles : '', 'Custom muscle groups', v => this.save(d => {d.muscles = v;}));
    const unitLabel = node(fields, 'label', 'Weight unit');
    this.select(unitLabel, [['kg', 'kg'], ['lb', 'lb']], this.data.unit || 'kg', 'Weight unit', unit => this.save(d => {d.unit = unit;}));
    const planLabel = node(root, 'label', 'Session plan / targets');
    const plan = node(planLabel, 'textarea');
    plan.rows = 3; plan.value = this.data.plan || '';
    plan.placeholder = 'Enter your plan, target reps, rest times or reminders…';
    plan.setAttribute('aria-label', 'Session plan / targets');
    this.bind(plan, 'change', () => this.save(d => {d.plan = plan.value;}));
    node(root, 'p', 'Tap an exercise to expand it. Changes save when you leave a field.', 'gym-hint');
    for (const ex of this.data.exercises) this.drawExercise(root, ex);
    this.button(root, '+ Add exercise', async () => {
      const ex = emptyExercise();
      if (await this.save(d => {d.exercises.push(ex);})) this.draw();
    });
  }
  drawExercise(root, ex) {
    const key = this.ctx.sourcePath + ':' + ex.id;
    const card = node(root, 'details', undefined, 'gym-exercise');
    card.open = this.plugin.openCards.get(key) ?? true;
    this.bind(card, 'toggle', () => this.plugin.openCards.set(key, card.open));
    const summary = node(card, 'summary', ex.name || 'Choose an exercise');
    const inner = node(card, 'div', undefined, 'gym-exercise-body');
    const label = node(inner, 'label', 'Exercise');
    const isCustom = ex.name && !EXERCISES.includes(ex.name);
    this.select(label, [['', 'Choose an exercise…'], ...EXERCISES.map(x => [x, x]), ['custom', 'Custom exercise…']], isCustom ? 'custom' : ex.name, 'Exercise name', v => {
      if (v === 'custom') { customWrap.hidden = false; customInput.focus(); }
      else { customWrap.hidden = true; summary.textContent = v || 'Choose an exercise'; this.exerciseUpdate(ex.id, e => {e.name = v;}); }
    });
    const customWrap = node(inner, 'label', 'Custom exercise name'); customWrap.hidden = !isCustom;
    const customInput = this.input(customWrap, isCustom ? ex.name : '', 'Custom exercise name', v => this.exerciseUpdate(ex.id, e => {e.name = v;}));
    const table = node(inner, 'table', undefined, 'gym-sets');
    const head = node(node(table, 'thead'), 'tr');
    for (const text of ['Set', `Weight (${this.data.unit || 'kg'})`, 'Reps', 'RPE']) node(head, 'th', text);
    const body = node(table, 'tbody');
    ex.sets.forEach((set, index) => {
      const row = node(body, 'tr');
      node(row, 'td', String(index + 1));
      const update = (field, value) => this.exerciseUpdate(ex.id, e => {
        const s = e.sets.find(s => s.id === set.id);
        if (!s) throw new Error('Set changed on another device. Reopen this note.');
        s[field] = value;
      });
      this.input(node(row, 'td'), set.weight, `Set ${index + 1} weight`, v => update('weight', v), 'weight');
      this.input(node(row, 'td'), set.reps, `Set ${index + 1} reps`, v => update('reps', v), 'reps');
      this.select(node(row, 'td'), [['', '—'], ...Array.from({length:19}, (_, i) => {const v = String(1 + i * 0.5); return [v, v];})], String(set.rpe ?? ''), `Set ${index + 1} RPE`, v => update('rpe', v === '' ? '' : Number(v)));
    });
    this.button(inner, '+ Add set', async () => {
      const set = emptySet();
      if (await this.exerciseUpdate(ex.id, e => {e.sets.push(set);})) this.draw();
    }, `Add set to ${ex.name || 'exercise'}`);
  }
}

module.exports = class PersonalGymLog extends Plugin {
  onload() {
    this.openCards = new Map();
    this.registerMarkdownCodeBlockProcessor('gym-log', (source, el, ctx) => {
      try {
        const data = JSON.parse(source);
        if (!data.id || !Array.isArray(data.exercises)) throw new Error('Missing workout ID or exercises.');
        ctx.addChild(new GymView(el, this, ctx, data));
      } catch (error) { node(el, 'p', 'Gym log could not load: ' + error.message); }
    });
  }
};
