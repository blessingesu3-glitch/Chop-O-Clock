/* Dependency-free syntax and core-logic smoke tests (uses globally available TypeScript). */
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const Module = require('module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const loaded = new Map();
function load(src) {
  const file = path.resolve(src);
  if (loaded.has(file)) return loaded.get(file).exports;
  const raw=fs.readFileSync(file,'utf8');
  const transpiled=ts.transpileModule(raw,{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
  const errors=(transpiled.diagnostics||[]).filter((x)=>x.category===ts.DiagnosticCategory.Error);
  if(errors.length) throw new Error(`${file}: ${errors.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')).join('; ')}`);
  const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));loaded.set(file,m);
  const nativeRequire=m.require.bind(m);
  m.require=(id)=>id.startsWith('@/')?load(path.join(root,id.slice(2)+(id.endsWith('.ts')?'':'.ts'))):nativeRequire(id);
  m._compile(transpiled.outputText,file);
  return m.exports;
}
function visit(dir){for(const name of fs.readdirSync(dir)){const file=path.join(dir,name);const stats=fs.statSync(file);if(stats.isDirectory()){if(!['node_modules','.next'].includes(name))visit(file);}else if(/\.tsx?$/.test(name)&&name!=='next-env.d.ts'){const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}});const errors=(result.diagnostics||[]).filter((d)=>d.category===ts.DiagnosticCategory.Error);assert.equal(errors.length,0,`${file}: ${errors.map((d)=>d.messageText).join(', ')}`);}}}
visit(root);
const {MEALS}=load(path.join(root,'lib/meals/catalogue.ts'));
const {scoreMeals,pickRecommendations,isMealAllowed}=load(path.join(root,'lib/recommendation/engine.ts'));
const {defaultPreferences}=load(path.join(root,'lib/types.ts'));
const {dueNow}=load(path.join(root,'lib/notifications/due.ts'));
assert.ok(MEALS.length>=35,`meal count ${MEALS.length}`);
const bread=MEALS.find(x=>x.id==='bread-egg');
assert.equal(isMealAllowed(bread,['eggs']),false);
assert.equal(isMealAllowed(bread,['vegan']),false);
const input={energy:'low',location:'home',ingredients:['Bread','Eggs','Oil']};
const ranked=scoreMeals(input,defaultPreferences,[]);
// Selected ingredients should not unlock dozens of recipes requiring other foods.
assert.ok(ranked.length >= 3);
assert.ok(ranked.some(({ meal }) => meal.id === 'bread-egg'));
assert.ok(ranked.every(({ meal }) => meal.category === 'buy' || meal.ingredients.every((ingredient) => ['Bread', 'Eggs', 'Oil', 'Water'].includes(ingredient))));
const garriPotatoes = scoreMeals({ energy: 'low', location: 'home', ingredients: ['Garri', 'Potatoes'] }, defaultPreferences, []);
assert.ok(garriPotatoes.some(({ meal }) => meal.id === 'plain-soaked-garri'));
assert.ok(garriPotatoes.some(({ meal }) => meal.id === 'plain-boiled-potatoes'));
assert.ok(!garriPotatoes.some(({ meal }) => meal.id === 'eba-egusi'));
assert.ok(!garriPotatoes.some(({ meal }) => meal.id === 'eba-okra'));
assert.equal(pickRecommendations(ranked).length,3);
assert.equal(new Set(pickRecommendations(ranked).map(x=>x.meal.id)).size,3);
assert.ok(['buy','quick'].includes(scoreMeals({...input,ingredients:[]},defaultPreferences,[])[0].meal.category));
assert.ok(dueNow({timezone:'Africa/Lagos',workdays:[1,2,3,4,5],local_time:'17:00',last_notified_date:null,last_decision_date:null},new Date('2026-10-30T16:02:00Z')));
assert.ok(!dueNow({timezone:'Africa/Lagos',workdays:[1,2,3,4,5],local_time:'17:00',last_notified_date:'2026-10-30',last_decision_date:null},new Date('2026-10-30T16:02:00Z')));
console.log(`PASS: Transpiled all .ts/.tsx files; verified ${MEALS.length} meals; dietary filters, suggestions, low energy and reminders.`);
