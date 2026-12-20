import assert from 'node:assert/strict'
import {journal} from './journal.js'
let t=0
const log=journal(2,false,()=>t)
const e={id:'private',location:{ayah:7,word:3},timeMs:1150,
  errorClass:'omitted_word',expected:['private'],state:'suspected'}
t=1520
log.change(e)
log.change(e)
log.change({...e,state:'confirmed'})
t=5000
log.alert(e,true)
log.change({...e,state:'resolved'})
assert.equal(log.records.length,4)
assert.match(log.records[0],/1.52s · #1 Possible issue · Ayah 7, word 3 · omitted word · Audio clock 1.15s/)
assert.match(log.records[2],/5.00s · #1 Shown in final review/)
assert.match(log.records[3],/#1 Cleared/)
assert.doesNotMatch(log.text(),/private|Live alert/)
