'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const sla=require('../sla-policy.js');
const t=s=>Date.parse(s+'+08:00');
const friday=t('2026-12-18T16:30:00'), monday=t('2026-12-21T09:30:00'), now=t('2026-12-22T12:00:00');
test('Friday rollover and holiday',()=>{
 assert.equal(sla.deadline(friday,120,[]),monday);
 assert.equal(sla.deadline(friday,120,['2026-12-21']),t('2026-12-22T09:30:00'));
 assert.equal(sla.businessMinutes(friday,monday,[]),120);
});
test('after hours and weekend',()=>{
 assert.equal(sla.deadline(t('2026-12-18T17:01:00'),120,[]),t('2026-12-21T10:00:00'));
 assert.equal(sla.deadline(t('2026-12-19T09:00:00'),120,[]),t('2026-12-21T10:00:00'));
});
test('whole day and exact boundary',()=>{
 const start=t('2026-12-21T08:00:00'), due=t('2026-12-21T17:00:00');
 assert.equal(sla.deadline(start,540,[]),due);
 assert.equal(sla.outcome({status:'SELESAI',slaDueAt:due,firstResponseAt:due},'slaDueAt','firstResponseAt',now),'met');
 assert.equal(sla.outcome({status:'SELESAI',slaDueAt:due,firstResponseAt:due+1000},'slaDueAt','firstResponseAt',now),'late');
});
test('KPKM parts targets and internal priorities',()=>{
 assert.equal(sla.kpkmResolutionMinutes('WITHOUT_PARTS'),3780);
 assert.equal(sla.kpkmResolutionMinutes('WITH_PARTS'),16200);
 assert.equal(sla.kpkmResolutionMinutes('unknown'),null);
 assert.deepEqual(sla.targetFor('P1'),[30,240]);
 assert.equal(sla.targetFor('constructor'),null);
 assert.equal(sla.deadline(t('2026-12-21T08:00:00'),3780,[]),t('2026-12-29T17:00:00'));
});
test('KPI includes unanswered overdue; no fabricated historical timestamps',()=>{
 const rows=[
  {status:'SELESAI',slaDueAt:monday,firstResponseAt:monday},
  {status:'DALAM TINDAKAN',slaDueAt:monday,firstResponseAt:monday+1},
  {status:'BAHARU',slaDueAt:monday},
  {status:'BAHARU',slaDueAt:now+1},
  {status:'SELESAI',slaDueAt:monday},
  {status:'DIBATALKAN',slaDueAt:monday},
  {status:'BAHARU'},
 ];
 const s=sla.summary(rows,{now});
 assert.deepEqual([s.met,s.late,s.pending,s.unknown,s.excluded,s.openOverdue,s.eligible],[1,2,1,2,1,1,3]);
 assert.ok(Math.abs(s.percent-100/3)<1e-10);
 assert.equal(sla.summary([],{now}).percent,null);
});
test('cohort is deadline day in MYT not creation date',()=>{
 const s=sla.summary([{status:'BAHARU',slaDueAt:monday,day:'2026-12-18'}],{from:'2026-12-21',to:'2026-12-21',now});
 assert.equal(s.late,1);
 assert.equal(sla.summary([{status:'BAHARU',slaDueAt:monday}],{from:'2026-12-22',now}).notInPeriod,1);
});
test('invalid data and invalid holiday rejected',()=>{
 assert.throws(()=>sla.deadline(friday,120,['2026-02-30']));
 assert.throws(()=>sla.deadline(friday,-1,[]));
 assert.throws(()=>sla.summary([],{now,from:'bad'}));
 assert.equal(sla.outcome({slaDueAt:monday,firstResponseAt:'not a date'},'slaDueAt','firstResponseAt',now),'unknown');
});
test('escalation thresholds',()=>{
 assert.equal(sla.escalation(59,120),null);
 assert.equal(sla.escalation(60,120),'REMINDER_50');
 assert.equal(sla.escalation(96,120),'WARNING_80');
 assert.equal(sla.escalation(120,120),'WARNING_80');
 assert.equal(sla.escalation(121,120),'BREACH');
 assert.equal(sla.escalation(121,120,true),null);
});
