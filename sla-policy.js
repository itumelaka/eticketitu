/* eTicket ICT — pure, dependency-free KPKM/ITU SLA rules. No access or mutation. */
'use strict';
var SlaPolicy = (() => {
  const MIN = 60000, DAY = 86400000, MYT = 8 * 60 * MIN;
  const RESPONSE_BASELINE = 120;
  const TARGETS = Object.freeze({P1: Object.freeze([30,240]), P2: Object.freeze([60,540]), P3: Object.freeze([120,1620]), P4: Object.freeze([120,2700])});
  const finite = n => typeof n === 'number' && Number.isFinite(n) && n > 0;
  function dayKey(ms) { return new Date(ms + MYT).toISOString().slice(0,10); }
  function dayStart(ms) { return Math.floor((ms + MYT) / DAY) * DAY - MYT; }
  function validDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const n = Date.parse(s+'T00:00:00Z');
    return Number.isFinite(n) && new Date(n).toISOString().slice(0,10) === s;
  }
  function calendar(holidays) {
    if (!Array.isArray(holidays) || !holidays.every(validDate)) throw new TypeError('Invalid holiday calendar');
    return new Set(holidays);
  }
  function slot(day, holidays) {
    const weekday = new Date(day + MYT).getUTCDay();
    return weekday > 0 && weekday < 6 && !holidays.has(dayKey(day)) ? [day+8*60*MIN, day+17*60*MIN] : null;
  }
  function checkRange(start,end) {
    if (!finite(start) || !finite(end) || end < start || end-start > DAY*3660) throw new RangeError('Invalid SLA time range');
  }
  function businessMinutes(start,end,days) {
    checkRange(start,end);
    const holidays = calendar(days);
    let elapsed = 0;
    for (let day=dayStart(start); day <= end; day+=DAY) {
      const s=slot(day,holidays);
      if (s) elapsed+=Math.max(0,Math.min(end,s[1])-Math.max(start,s[0]));
    }
    return elapsed/MIN;
  }
  function deadline(start,minutes,days) {
    if (!finite(start) || !Number.isFinite(minutes) || minutes<0 || minutes>540*3660) throw new RangeError('Invalid SLA target');
    const holidays=calendar(days);
    if (minutes===0) return start;
    let remaining=minutes*MIN;
    for (let day=dayStart(start),i=0; i<3660; day+=DAY,i++) {
      const s=slot(day,holidays);
      if (!s) continue;
      const begin=Math.max(start,s[0]), available=Math.max(0,s[1]-begin);
      if (available===0) continue;
      if (remaining<=available) return begin+remaining;
      remaining-=available;
    }
    throw new RangeError('SLA target outside supported calendar');
  }
  // Resolution needs explicit server-authorised classification, not inference from category or free text.
  function kpkmResolutionMinutes(parts) {
    if (parts === 'WITHOUT_PARTS') return 7*540;
    if (parts === 'WITH_PARTS') return 30*540;
    return null;
  }
  function targetFor(priority) { return Object.hasOwn(TARGETS,priority) ? TARGETS[priority] : null; }
  function outcome(ticket, dueKey, completedKey, now) {
    const due=ticket[dueKey], completed=ticket[completedKey];
    if (!finite(due)) return 'unknown';
    if (['DIBATALKAN','DUPLICATE'].includes(ticket.status)) return 'excluded';
    if (completed != null && completed !== '' && completed !== 0) {
      if (!finite(completed) || completed > now) return 'unknown';
      return completed<=due ? 'met':'late';
    }
    if (['SELESAI','DITUTUP'].includes(ticket.status)) return 'unknown';
    return now>due ? 'late':'pending';
  }
  // Cohort: server-supplied deadline in MYT, not ticket creation date.
  function summary(rows,{dueKey='slaDueAt',completedKey='firstResponseAt',from='',to='',now=Date.now()}={}) {
    if (!finite(now) || (from&&!validDate(from)) || (to&&!validDate(to)) || (from&&to&&from>to)) throw new RangeError('Invalid report date');
    const result={met:0,late:0,pending:0,unknown:0,excluded:0,notInPeriod:0,openOverdue:0};
    for (const t of rows) {
      const due=t[dueKey];
      if (finite(due) && ((from&&dayKey(due)<from)||(to&&dayKey(due)>to))) {result.notInPeriod++;continue;}
      const state=outcome(t,dueKey,completedKey,now);
      result[state]++;
      if(state==='late' && !t[completedKey]) result.openOverdue++;
    }
    result.eligible=result.met+result.late;
    result.percent=result.eligible?100*result.met/result.eligible:null;
    return result;
  }
  function escalation(elapsed,target,complete=false) {
    if (complete) return null;
    if (!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(target)||target<=0) throw new RangeError('Invalid escalation input');
    return elapsed>target?'BREACH':elapsed>=target*.8?'WARNING_80':elapsed>=target*.5?'REMINDER_50':null;
  }
  return Object.freeze({RESPONSE_BASELINE,TARGETS,dayKey,validDate,businessMinutes,deadline,kpkmResolutionMinutes,targetFor,outcome,summary,escalation});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SlaPolicy;
