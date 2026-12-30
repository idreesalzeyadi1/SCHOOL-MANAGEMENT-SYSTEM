import { useEffect, useMemo, useRef, useState } from 'react'
import { Eraser, FileDown, FileUp, Printer, Sparkles } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Field, PageHeader, Section, useToast } from '../components/ui'
import { blankPaper, paperHtml, paperTotals, parseLines, parseMcqs, printPaper } from '../lib/paper'

const KEY = 'paper:draft'
const load = () => { try { return { ...blankPaper(), ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return blankPaper() } }
const SAMPLE = {
  blanks: '____________ are moral principles that guide human behavior.\nProtecting personal information online is called ____________.\nUsing the internet to harass or bully others is called ____________.',
  mcqs: 'What is entrepreneurship? | Type of sport | Form of government | A business activity | A type of food\nWho is an entrepreneur? | A scientist | A doctor | A business owner | A teacher\nAny "original literary, dramatic, musical, or artistic production" is protected by: | Government | Police | Antivirus | Copyright',
  bQs: 'How can we use the internet for entertainment purposes?\nWhat are five key concepts of copyright?\nDefine virus, hacking and vandalism.\nDefine ethics.',
  cQs: 'Explain the concept of social entrepreneurship with an example of a social entrepreneurship venture.\nExplain basic uses of the internet.\nDraw the block diagram of a computer system.',
}

export default function PaperMaker() {
  const { db } = useData(); const toast = useToast()
  const [p, setP] = useState(load); const set = (k, v) => setP((x) => ({ ...x, [k]: v }))
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* ignore */ } }, [p])
  const T = paperTotals(p); const html = useMemo(() => paperHtml(p), [p])
  const mcqN = parseMcqs(p.mcqs).length; const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))], [db.students])
  const subjects = useMemo(() => [...new Set((db.subjects || []).map((s) => s.name).filter(Boolean))], [db.subjects])
  const fr = useRef(null); const [h, setH] = useState(1200)
  const fit = () => { try { const d = fr.current?.contentDocument; if (d) setH(d.documentElement.scrollHeight + 8) } catch { /* ignore */ } }
  const file = useRef(null)
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' })); a.download = `paper ${p.cls || ''} ${p.subject || ''}.json`.replace(/[^\w. -]/g, ''); a.click() }
  const open = (f) => { const r = new FileReader(); r.onload = () => { try { setP({ ...blankPaper(), ...JSON.parse(r.result) }); toast('Paper loaded') } catch { toast('Not a valid paper file') } }; r.readAsText(f) }
  const clear = () => confirm('Clear the whole paper?') && setP(blankPaper())
  const sec = (on, k, title) => <label className="mb-3 flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={p[on]} onChange={(e) => set(on, e.target.checked)} />{title}</label>
  const ta = 'input min-h-[110px] font-mono text-xs leading-relaxed'
  return (
    <>
      <PageHeader serif={false} eyebrow="Assessment" title="Paper Maker" subtitle="Type or paste the questions — the question paper is laid out automatically, ready to print."
        actions={<><input ref={file} type="file" accept=".json" hidden onChange={(e) => e.target.files[0] && open(e.target.files[0])} /><button className="btn-soft" onClick={() => file.current.click()}><FileUp size={15} />Open</button><button className="btn-soft" onClick={save}><FileDown size={15} />Save file</button><button className="btn-soft" onClick={() => setP((x) => ({ ...x, ...SAMPLE }))}><Sparkles size={15} />Sample</button><button className="btn-soft" onClick={clear}><Eraser size={15} />Clear</button><button className="btn-primary" onClick={() => printPaper(p) || toast('Allow pop-ups to print')}><Printer size={15} />Print paper</button></>} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,540px)_1fr]">
        <div className="space-y-4">
          <Section title="Paper details"><div className="grid grid-cols-2 gap-3">
            <Field label="Class"><input className="input" list="pc" value={p.cls} onChange={(e) => set('cls', e.target.value)} /><datalist id="pc">{classes.map((c) => <option key={c} value={c} />)}</datalist></Field>
            <Field label="Subject / Paper"><input className="input" list="ps" value={p.subject} onChange={(e) => set('subject', e.target.value)} /><datalist id="ps">{subjects.map((c) => <option key={c} value={c} />)}</datalist></Field>
            <Field label="Exam"><input className="input" value={p.exam} onChange={(e) => set('exam', e.target.value)} /></Field>
            <Field label="Session"><input className="input" value={p.session} onChange={(e) => set('session', e.target.value)} /></Field>
            <Field label="Date"><input type="date" className="input" value={p.date} onChange={(e) => set('date', e.target.value)} /></Field>
            <Field label="Time allowed"><input className="input" value={p.time} onChange={(e) => set('time', e.target.value)} /></Field>
            <Field label="Section A time"><input className="input" value={p.timeA} onChange={(e) => set('timeA', e.target.value)} /></Field>
            <Field label="Section B & C time"><input className="input" value={p.timeBC} onChange={(e) => set('timeBC', e.target.value)} /></Field>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.showSchool} onChange={(e) => set('showSchool', e.target.checked)} />School name on top</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.breakB} onChange={(e) => set('breakB', e.target.checked)} />Section B on a new page</label>
            <label className="col-span-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.rtl} onChange={(e) => set('rtl', e.target.checked)} />Urdu paper (right-to-left questions)</label></div>
            <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">Total marks: {T.a} (A) + {T.b} (B) + {T.c} (C) = {T.total}</div></Section>
          <Section title="Section A">
            {sec('blanksOn', 'blanks', 'Q.1 Fill in the blanks')}
            {p.blanksOn && <div className="mb-4 space-y-2"><div className="grid grid-cols-[1fr_90px] gap-2"><input className="input" value={p.blanksTitle} onChange={(e) => set('blanksTitle', e.target.value)} /><input type="number" className="input" value={p.blanksMarks} onChange={(e) => set('blanksMarks', e.target.value)} title="Marks" /></div>
              <textarea className={ta} placeholder={'One statement per line. Use ____ for the blank.\n____ are moral principles that guide human behavior.'} value={p.blanks} onChange={(e) => set('blanks', e.target.value)} /><div className="text-xs text-slate-400">{parseLines(p.blanks).length} statements</div></div>}
            {sec('mcqOn', 'mcq', 'Q.2 Multiple choice')}
            {p.mcqOn && <div className="space-y-2"><div className="grid grid-cols-[1fr_90px] gap-2"><input className="input" value={p.mcqTitle} onChange={(e) => set('mcqTitle', e.target.value)} /><input type="number" className="input" value={p.mcqMarks} onChange={(e) => set('mcqMarks', e.target.value)} title="Marks" /></div>
              <textarea className={ta + ' !min-h-[170px]'} placeholder={'One MCQ per line:  question | option | option | option | option\n\nor paste JSON:\n[{"q":"Who is an entrepreneur?","options":["A scientist","A doctor","A business owner","A teacher"]}]'} value={p.mcqs} onChange={(e) => set('mcqs', e.target.value)} /><div className="text-xs text-slate-400">{mcqN} MCQs found. Also accepted: question line followed by A) B) C) D) lines.</div></div>}
          </Section>
          {[['b', 'B', 'Short questions'], ['c', 'C', 'Long questions']].map(([k, L, nm]) => <Section key={k} title={`Section ${L}`}>
            {sec(k + 'On', k, nm)}
            {p[k + 'On'] && <div className="space-y-2"><div className="grid grid-cols-3 gap-2"><Field label="Attempt any"><input type="number" className="input" value={p[k + 'Attempt']} onChange={(e) => set(k + 'Attempt', e.target.value)} /></Field><Field label="Marks each"><input type="number" className="input" value={p[k + 'Each']} onChange={(e) => set(k + 'Each', e.target.value)} /></Field><Field label="Called"><input className="input" value={p[k + 'Title']} onChange={(e) => set(k + 'Title', e.target.value)} /></Field></div>
              <textarea className={ta + ' !min-h-[150px]'} placeholder="One question per line (numbers like 3. or Q.3 are removed automatically)" value={p[k + 'Qs']} onChange={(e) => set(k + 'Qs', e.target.value)} /><div className="text-xs text-slate-400">{parseLines(p[k + 'Qs']).length} questions typed — students attempt {p[k + 'Attempt']}</div></div>}</Section>)}
        </div>
        <div className="xl:sticky xl:top-4 xl:self-start"><div className="card overflow-hidden p-0"><div className="border-b border-slate-100 px-4 py-2 text-xs font-bold uppercase text-slate-400">Live preview (A4)</div>
          <div className="max-h-[85vh] overflow-auto bg-slate-200 p-3"><div style={{ width: 794 * 0.72, height: h * 0.72 }} className="mx-auto"><iframe ref={fr} title="paper" srcDoc={html} onLoad={fit} style={{ width: 794, height: h, border: 0, background: '#fff', transform: 'scale(.72)', transformOrigin: 'top left' }} /></div></div></div></div>
      </div>
    </>
  )
}
