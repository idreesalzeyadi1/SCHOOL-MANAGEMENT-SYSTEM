import { school } from '../config'
import { fmtDate } from './utils'

export const pron = (g) => (String(g || '').toLowerCase().startsWith('f') ? { he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her', son: 'daughter', so: 'D/o' } : { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His', son: 'son', so: 'S/o' })
const D = (v) => (v ? fmtDate(v) : '____________')
const V = (v, d = '____________') => (v && String(v).trim() ? v : d)

// style 'award' = decorative landscape certificate; 'formal' = portrait letter-style certificate.
// body(c, x) returns the paragraph; heading(c, x) the bold line (award only); details(c, x) a table (formal only).
export const CERT_TYPES = [
  { id: 'achievement', group: 'Student', label: 'Achievement', style: 'award', sub: 'OF ACHIEVEMENT', ribbon: 'This Award is Presented to',
    fields: [{ k: 'what', label: 'Achievement for', ph: 'outstanding performance in the Science Fair' }],
    heading: () => 'In Recognition of Outstanding Achievement',
    body: (c, x) => `This certificate is proudly awarded for ${V(x.what, 'outstanding achievement')}. ${c.p.He} has shown remarkable dedication, discipline and hard work, and is a source of pride for ${school.name}. We wish ${c.p.him} continued success.` },
  { id: 'position', group: 'Student', label: 'Position / Merit', style: 'award', sub: 'OF MERIT', ribbon: 'Proudly Presented to',
    fields: [{ k: 'position', label: 'Position', type: 'select', opts: ['1st', '2nd', '3rd', '4th', '5th'], def: '1st' }, { k: 'exam', label: 'Exam', ph: school.exam }, { k: 'pct', label: 'Percentage (optional)', ph: '85.5' }],
    badge: (c, x) => V(x.position, '1st'),
    heading: (c, x) => `For Securing ${V(x.position, '1st')} Position in Class ${c.cls || ''}`,
    body: (c, x) => `This certificate is awarded for securing ${V(x.position, '1st')} position in Class ${V(c.cls, '____')} in the ${V(x.exam, school.exam)}${x.pct ? ` with ${x.pct}% marks` : ''}, session ${school.session}. Your hard work and academic excellence are highly appreciated.` },
  { id: 'participation', group: 'Student', label: 'Participation', style: 'award', sub: 'OF PARTICIPATION', ribbon: 'This Certificate is Given to',
    fields: [{ k: 'event', label: 'Event / competition', ph: 'Annual Quiz Competition' }, { k: 'when', label: 'Event date', type: 'date' }],
    heading: (c, x) => `For Active Participation in ${V(x.event, 'the Event')}`,
    body: (c, x) => `This certificate is presented in appreciation of ${c.p.his} active participation in ${V(x.event, 'the event')}${x.when ? ` held on ${D(x.when)}` : ''} at ${school.name}. Such enthusiasm and team spirit are truly commendable.` },
  { id: 'sports', group: 'Student', label: 'Sports', style: 'award', sub: 'OF SPORTS EXCELLENCE', ribbon: 'This Trophy of Honour is Given to',
    fields: [{ k: 'sport', label: 'Sport / event', ph: 'Inter-House Cricket Tournament' }, { k: 'result', label: 'Result', ph: 'Winner / Runner-up / Best Player' }],
    heading: (c, x) => `${V(x.result, 'Outstanding Performance')} — ${V(x.sport, 'Sports Event')}`,
    body: (c, x) => `This certificate is awarded for ${V(x.result, 'outstanding performance')} in the ${V(x.sport, 'sports event')}. ${c.p.His} fitness, sportsmanship and team spirit have brought honour to ${school.name}.` },
  { id: 'attendance', group: 'Student', label: 'Perfect Attendance', style: 'award', sub: 'OF PERFECT ATTENDANCE', ribbon: 'Awarded with Pride to',
    fields: [{ k: 'session', label: 'Session', ph: school.session }, { k: 'pct', label: 'Attendance %', ph: '100' }],
    badge: (c, x) => (V(x.pct, '100') + '%'),
    heading: () => 'For Regularity and Punctuality',
    body: (c, x) => `This certificate is awarded for maintaining ${V(x.pct, '100')}% attendance throughout the session ${V(x.session, school.session)}. Regularity and punctuality are the keys to success — keep it up!` },
  { id: 'appreciation', group: 'Student', label: 'Appreciation', style: 'award', sub: 'OF APPRECIATION', ribbon: 'In Appreciation of',
    fields: [{ k: 'why', label: 'Appreciated for', ph: 'helpful behaviour and school discipline' }],
    heading: () => 'With Sincere Appreciation',
    body: (c, x) => `${school.name} proudly appreciates ${c.name || 'the student'} for ${V(x.why, 'excellent conduct and contribution to the school')}. Keep shining and inspiring others.` },
  { id: 'completion', group: 'Student', label: 'Course Completion', style: 'award', sub: 'OF COMPLETION', ribbon: 'This Certificate is Presented to',
    fields: [{ k: 'course', label: 'Course / programme', ph: 'Computer Basics Course' }, { k: 'duration', label: 'Duration', ph: '3 months' }],
    heading: (c, x) => `For Successfully Completing ${V(x.course, 'the Course')}`,
    body: (c, x) => `${c.name || 'The student'} has successfully completed ${V(x.course, 'the course')}${x.duration ? ` of ${x.duration}` : ''} at ${school.name}. ${c.p.His} dedication, perseverance and active participation are highly commendable.` },

  { id: 'training', group: 'Staff', label: 'Training / Workshop', style: 'award', sub: 'OF TRAINING', ribbon: 'This Certificate is Presented to',
    fields: [{ k: 'program', label: 'Training / workshop', ph: 'Modern Teaching Methods Workshop' }, { k: 'duration', label: 'Duration', ph: '3 days' }, { k: 'when', label: 'Held on', type: 'date' }, { k: 'by', label: 'Organized by', ph: school.name }],
    heading: (c, x) => `For Successfully Completing ${V(x.program, 'the Training')}`,
    body: (c, x) => `This is to certify that ${c.name || '____'}${c.role ? ` (${c.role})` : ''} has successfully attended and completed the ${V(x.program, 'training programme')}${x.duration ? ` of ${x.duration}` : ''}${x.when ? ` held on ${D(x.when)}` : ''}, organized by ${V(x.by, school.name)}. We appreciate ${c.p.his} commitment to professional growth.` },
  { id: 'service', group: 'Staff', label: 'Service / Appreciation', style: 'award', sub: 'OF APPRECIATION', ribbon: 'Proudly Presented to',
    fields: [{ k: 'why', label: 'Appreciated for', ph: 'dedicated service and outstanding results' }],
    heading: () => 'In Recognition of Dedicated Service',
    body: (c, x) => `${school.name} sincerely appreciates ${c.name || '____'} for ${V(x.why, 'dedicated service and valuable contribution to the school')}. Your hard work and commitment inspire the whole team.` },

  { id: 'slc', group: 'Student', label: 'School Leaving (SLC)', style: 'formal', title: 'SCHOOL LEAVING CERTIFICATE',
    fields: [{ k: 'adm', label: 'Date of admission', type: 'date' }, { k: 'leave', label: 'Date of leaving', type: 'date' }, { k: 'last', label: 'Last class attended', ph: 'Class 9' }, { k: 'conduct', label: 'Conduct', type: 'select', opts: ['Excellent', 'Very Good', 'Good', 'Satisfactory'], def: 'Good' }, { k: 'reason', label: 'Reason for leaving', ph: 'Parents’ request / Transfer' }, { k: 'remarks', label: 'Remarks', ph: 'Fees cleared up to date' }],
    body: (c, x) => `This is to certify that ${c.name || '____'}, ${c.p.so} ${V(c.father)}, was a bonafide student of this school. ${c.p.His} date of birth as per our record is ${D(c.dob)}. All dues have been cleared and ${c.p.he} is hereby permitted to leave the school. We wish ${c.p.him} every success in life.`,
    details: (c, x) => [['Student name', c.name], [c.p.son === 'daughter' ? 'Daughter of' : 'Son of', c.father], ['GRN / Admission no.', c.grn], ['Date of birth', D(c.dob)], ['Last class attended', V(x.last, c.cls)], ['Date of admission', D(x.adm)], ['Date of leaving', D(x.leave)], ['Conduct', V(x.conduct, 'Good')], ['Reason for leaving', V(x.reason, '—')], ['Remarks', V(x.remarks, '—')]] },
  { id: 'bonafide', group: 'Student', label: 'Bonafide Certificate', style: 'formal', title: 'BONAFIDE CERTIFICATE',
    fields: [{ k: 'session', label: 'Session', ph: school.session }, { k: 'purpose', label: 'Purpose', ph: 'Passport / bank / scholarship' }],
    body: (c, x) => `This is to certify that ${c.name || '____'}, ${c.p.so} ${V(c.father)}, GRN ${V(c.grn, '____')}, is a bonafide student of this school and is currently enrolled in Class ${V(c.cls, '____')} for the session ${V(x.session, school.session)}. ${c.p.His} date of birth as per school record is ${D(c.dob)}.\n\nThis certificate is issued on ${c.p.his} request${x.purpose ? ` for the purpose of ${x.purpose}` : ''}.` },
  { id: 'character', group: 'Student', label: 'Character Certificate', style: 'formal', title: 'CHARACTER CERTIFICATE',
    fields: [{ k: 'since', label: 'Studying since', type: 'date' }, { k: 'conduct', label: 'Character', type: 'select', opts: ['Excellent', 'Very Good', 'Good', 'Satisfactory'], def: 'Very Good' }],
    body: (c, x) => `This is to certify that ${c.name || '____'}, ${c.p.so} ${V(c.father)}, has been a student of Class ${V(c.cls, '____')} in this school${x.since ? ` since ${D(x.since)}` : ''}. During this period ${c.p.his} character and conduct have been ${String(V(x.conduct, 'Very Good')).toLowerCase()}. ${c.p.He} bears a good moral character and, to the best of our knowledge, was not involved in any activity against school discipline.\n\nWe wish ${c.p.him} all the best for the future.` },
  { id: 'experience', group: 'Staff', label: 'Experience Certificate', style: 'formal', title: 'EXPERIENCE CERTIFICATE',
    fields: [{ k: 'desig', label: 'Designation', ph: 'Teacher' }, { k: 'from', label: 'Joined on', type: 'date' }, { k: 'to', label: 'Left on', type: 'date' }, { k: 'conduct', label: 'Performance / conduct', type: 'select', opts: ['Excellent', 'Very Good', 'Good', 'Satisfactory'], def: 'Very Good' }],
    body: (c, x) => `This is to certify that ${c.name || '____'} worked at ${school.name} as ${V(x.desig || c.role, 'Teacher')}${c.subject ? ` (${c.subject})` : ''} from ${D(x.from || c.joined)} to ${D(x.to)}.\n\nDuring ${c.p.his} service ${c.p.his} performance and conduct were ${String(V(x.conduct, 'Very Good')).toLowerCase()}. ${c.p.He} was sincere, punctual and hardworking. We wish ${c.p.him} every success in future endeavours.` },
]
export const certType = (id) => CERT_TYPES.find((t) => t.id === id) || CERT_TYPES[0]
