const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.events = {}; this.ownerDocument = {createElement: tag => new El(tag)}; this.classList = {add(){}}; this.attributes = {}; }
  appendChild(el) { this.children.push(el); }
  replaceChildren() { this.children = []; }
  setAttribute(key, value) { this.attributes[key] = value; }
  focus() {}
}
class TFile {}
class Child {
  constructor(el) {this.containerEl = el;}
  registerDomEvent(el, event, fn) {el.events[event] = fn;}
}
let processor;
class Plugin { registerMarkdownCodeBlockProcessor(name, callback) {assert.equal(name,'gym-log');processor = callback;} }
const notices = [];
const sandbox = {module:{exports:{}},require(name){assert.equal(name,'obsidian');return {Plugin,MarkdownRenderChild:Child,Notice:class{constructor(message){notices.push(message);}},TFile};},Date,Math,console};
vm.runInNewContext(fs.readFileSync(__dirname+'/main.js','utf8'),sandbox);
const plugin = new sandbox.module.exports();
let text = fs.readFileSync(__dirname+'/Example workout.md','utf8');
const file = new TFile();
plugin.app = {vault:{getAbstractFileByPath(){return file;},async process(f, fn){assert.equal(f,file);text = fn(text);}}};
plugin.onload();
const root = new El('div');
let view;
const original = text;
const source = text.match(/```gym-log\n([\s\S]*?)\n```/)[1];
processor(source,root,{sourcePath:'Health/GYM/Example workout.md',addChild(child){view=child;child.onload();}});
function all(el=root) {return [el,...el.children.flatMap(all)];}
function byLabel(label) {const el=all().find(e=>e.attributes['aria-label']===label);assert.ok(el, label);return el;}
function data(){return JSON.parse(text.match(/```gym-log\n([\s\S]*?)\n```/)[1]);}
async function change(label,value) {const el=byLabel(label);el.value=value;el.events.change();await view.queue;}
(async()=>{
  await byLabel('Add set to Bench Press').events.click();
  assert.equal(data().exercises[0].sets.length,4);
  console.log('PASS + Add set appends a blank row to the dated note');
  await change('Set 1 weight','72.5');await change('Set 1 reps','8');await change('Set 1 RPE','8.5');
  assert.deepEqual(data().exercises[0].sets[0],{id:'set-1',weight:72.5,reps:8,rpe:8.5});
  console.log('PASS weight, reps and RPE persist accurately');
  await change('Muscles trained','Legs and Back');
  assert.equal(data().muscles,'Legs and Back');
  await byLabel('+ Add exercise').events.click();
  assert.equal(data().exercises.length,2);assert.equal(data().exercises[1].sets.length,3);
  console.log('PASS muscle dropdown and + Add exercise persist');
  text=text.replace('"plan": ""','"plan": "Changed on another device"');
  await change('Set 1 reps','9');
  assert.equal(data().plan,'Changed on another device');
  console.log('PASS field updates preserve independent newer edits');
  await change('Set 1 reps','-1');assert.equal(data().exercises[0].sets[0].reps,9);assert.ok(notices.length);
  console.log('PASS invalid reps rejected');
  const outside=t=>t.replace(/```gym-log\n[\s\S]*?\n```/,'<workout>');
  assert.equal(outside(text),outside(original));
  assert.equal(view.status.textContent,'Saved');
  assert.ok(!fs.readFileSync(__dirname+'/main.js','utf8').match(/require\(['"](?:fs|node:|electron)|fetch\(/));
  console.log('PASS surrounding note unchanged; no filesystem, Electron or network dependency');
})().catch(error=>{console.error(error);process.exitCode=1;});
