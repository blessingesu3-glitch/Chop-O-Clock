import {describe,it,expect} from 'vitest';
import {dueNow,localFields} from '../lib/notifications/due';
const base = {timezone:'Africa/Lagos',workdays:[1,2,3,4,5],local_time:'17:00',last_notified_date:null,last_decision_date:null};
describe('backend reminder scheduler',()=>{
  it('sends when Lagos workday reaches 17:00',()=>{ expect(dueNow(base,new Date('2026-10-30T16:02:00Z'))).toBe(true); });
  it('does not send before close or on weekends',()=>{expect(dueNow(base,new Date('2026-10-30T15:59:00Z'))).toBe(false);expect(dueNow(base,new Date('2026-10-31T16:00:00Z'))).toBe(false);});
  it('suppresses todays chosen dinner and duplicates',()=>{expect(dueNow({...base,last_decision_date:'2026-10-30'},new Date('2026-10-30T16:01:00Z'))).toBe(false); expect(dueNow({...base,last_notified_date:'2026-10-30'},new Date('2026-10-30T16:01:00Z'))).toBe(false);});
  it('handles time zone offsets correctly',()=>{expect(localFields(new Date('2026-10-30T16:00:00Z'),'Africa/Lagos').minute).toBe(17*60);});
});
