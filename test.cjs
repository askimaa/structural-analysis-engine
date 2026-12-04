const assert = require('node:assert/strict');
const { analyzeBasivis } = require('./dist/basivisRules.js');
const empty = {direction:'',tragline:'',elements:'',constraints:''};
assert.equal(analyzeBasivis(empty).score,40);
const input = {...empty,direction:'global enterprise fast perfect big',constraints:'no time solo no budget'};
assert.equal(analyzeBasivis(input).tension.length,4);
assert.deepEqual(analyzeBasivis(input),analyzeBasivis(input));
assert.equal(analyzeBasivis({...empty,direction:'build '.repeat(60)}).balance.honestyGap,true);
console.log('4 smoke checks passed');
