import { Link2, Smartphone, CalendarClock, Banknote, TrendingDown, ArrowUpRight, LayoutDashboard, Building2, UserCog, Users, ShieldCheck, BadgeCheck, Settings, Bell, ScrollText, DatabaseBackup, Lock, BookOpen, Clock, CalendarDays, GraduationCap, UserRound, Contact, ClipboardCheck, NotebookPen, FolderOpen, ListChecks, FileText, Calculator, Award, UserPlus, FilePlus2, Wallet, Receipt, CreditCard, FileSpreadsheet, AlertCircle, BarChart3, User, Megaphone, Star, ClipboardList, HelpCircle, DoorOpen, CalendarCheck, Search, Landmark, Shield, ScanSearch, UsersRound, ScanLine, QrCode } from 'lucide-react'
import { can } from './perms'

export const roleMeta = {
  super: { sub: 'School System', logo: Shield, dark: false, search: 'Search schools, administrators…' },
  admin: { sub: 'Admin • Principal', logo: GraduationCap, search: 'Search students, faculty…' },
  accountant: { sub: 'Accountant & Bursar', logo: Landmark, search: 'Search Student, GRN, Voucher #…' },
  teacher: { sub: 'Teacher Portal', logo: GraduationCap, dark: true },
  student: { sub: 'Student Portal', logo: GraduationCap },
  frontdesk: { sub: 'Front Desk Portal', logo: GraduationCap, search: 'Quick search (Student, ID, Visitor)…' },
}

const I = (to, label, icon, badge) => ({ to, label, icon, badge })
const withAnn = (groups) => { const g = groups.map((x) => ({ ...x, items: x.items.filter((i) => i && i.to !== 'announcements') })); const last = g[g.length - 1]; last.items = [...last.items.filter(Boolean), I('announcements', 'Announcements', Megaphone)]; return g }
export const navFor = (role, user) => withAnn(
  ({
    super: [
      { title: 'Platform Governance', items: [I('', 'Dashboard', LayoutDashboard), I('reports', 'Reports', BarChart3), I('campuses', 'Schools / Campuses', Building2), I('admins', 'Admin Accounts', UserCog), I('users', 'User Management', Users), I('attendance', 'Attendance', ClipboardCheck), I('scan-attendance', 'Scan Attendance', ScanLine), I('staff-attendance', 'Staff Attendance', QrCode), I('my-attendance', 'My Attendance', ClipboardCheck), I('admissions', 'Admission Requests', UserPlus), I('classes', 'Classes & Sections', BookOpen), I('appointments', 'Appointments', CalendarClock), I('promotion', 'Promote Students', ArrowUpRight), I('marks', 'Marks Management', NotebookPen), I('award-lists', 'Award Lists', ListChecks), I('master-sheet', 'Master Sheet', FileSpreadsheet), I('top-positions', 'Top Positions', Star), I('certificates', 'Certificates', BadgeCheck), I('results', 'Results & Report Cards', Award), I('students', 'Students', GraduationCap), I('idcards', 'ID Cards', Contact), I('staff', 'Teachers & Staff', UserRound), I('online-payments', 'Online Payments', Smartphone), I('payroll', 'Staff Salaries', Banknote), I('expenses', 'Expenses', TrendingDown), I('roles', 'Roles & Permissions', ShieldCheck), I('academic-config', 'Academic Configuration', GraduationCap)] },
      { title: 'Operations & Security', items: [I('settings', 'System Settings', Settings), I('audit', 'Audit Logs', ScrollText), I('access-links', 'Access Links', Link2), I('backup', 'Backup & Recovery', DatabaseBackup), I('security', 'Profile & Security', Lock)] },
    ],
    admin: [
      { title: 'Overview', items: [I('', 'Dashboard', LayoutDashboard), I('reports', 'Reports', BarChart3)] },
      { title: 'Academics', items: [I('classes', 'Classes & Sections', BookOpen), I('appointments', 'Appointments', CalendarClock), I('promotion', 'Promote Students', ArrowUpRight), I('subjects', 'Subjects', FileText), I('timetable', 'Timetable', Clock), I('calendar', 'Academic Calendar', CalendarDays)] },
      { title: 'People', items: [I('students', 'Students', Users), I('idcards', 'ID Cards', Contact), I('staff', 'Teachers & Staff', UserRound), I('users', 'User Accounts', UserCog), I('parents', 'Parents', Contact)] },
      { title: 'Learning', items: [I('attendance', 'Attendance', ClipboardCheck), I('scan-attendance', 'Scan Attendance', ScanLine), I('staff-attendance', 'Staff Attendance', QrCode), I('my-attendance', 'My Attendance', ClipboardCheck), I('homework', 'Homework & Assignments', NotebookPen), I('materials', 'Study Materials', FolderOpen), I('lessons', 'Lesson Planning', ListChecks)] },
      { title: 'Assessment', items: [I('exams', 'Exams & Tests', FileText), I('marks', 'Marks Management', Calculator), I('award-lists', 'Award Lists', ListChecks), I('master-sheet', 'Master Sheet', FileSpreadsheet), I('top-positions', 'Top Positions', Star), I('certificates', 'Certificates', BadgeCheck), I('results', 'Results & Report Cards', Award)] },
      { title: 'School Operations', items: [I('admissions', 'Admissions', UserPlus), I('fees', 'Fee Management', Wallet), I('online-payments', 'Online Payments', Smartphone), I('generate', 'Generate Vouchers', FilePlus2), I('payroll', 'Staff Salaries', Banknote), I('expenses', 'Expenses', TrendingDown)] },
    ],
    accountant: [
      { items: [I('', 'Dashboard', LayoutDashboard), I('my-attendance', 'My Attendance', ClipboardCheck), I('student-fees', 'Student Fees', GraduationCap), I('fee-collection', 'Fee Collection', Wallet), I('class-fees', 'Class Fee Status', UsersRound), I('generate', 'Generate Vouchers', FilePlus2), I('vouchers', 'Fee Vouchers', FileSpreadsheet), I('receipts', 'Payment Receipts', Receipt), I('online-payments', 'Online Payments', Smartphone), I('dues', 'Outstanding Dues', AlertCircle), I('payroll', 'Staff Salaries', Banknote), I('expenses', 'Expenses', TrendingDown), I('reports', 'Reports', BarChart3), I('profile', 'My Profile', User)] },
    ],
    teacher: [{ items: [I('', 'Dashboard', LayoutDashboard), (can(user, 'attendance') && user?.classTeacherOf?.length > 0) && I('attendance', 'Attendance', ClipboardCheck), (can(user, 'attendance') && user?.classTeacherOf?.length > 0) && I('scan-attendance', 'Scan Attendance', ScanLine), I('my-attendance', 'My Attendance', ClipboardCheck), can(user, 'marks') && I('marks', 'Marks Entry', NotebookPen, 'Open'), can(user, 'homework') && I('homework', 'Homework', FileText), can(user, 'students') && I('students', 'My Students', Users), I('profile', 'My Profile', User)].filter(Boolean) }],
    student: [{ title: 'Student Navigation', items: [I('', 'Dashboard', LayoutDashboard), I('attendance', 'Attendance', ClipboardCheck), I('timetable', 'Timetable', Clock), I('homework', 'Homework', NotebookPen), I('fees', 'My Fees', Wallet), I('exams', 'Exams', FileText), I('results', 'Results', Star), I('announcements', 'Announcements', Megaphone), I('profile', 'My Profile', User)] }],
    frontdesk: [{ items: [I('', 'Dashboard', LayoutDashboard), I('my-attendance', 'My Attendance', ClipboardCheck), I('enquiries', 'Admission Enquiries', HelpCircle), I('new-admission', 'New Admission', UserPlus), I('visitors', 'Visitors', DoorOpen), I('appointments', 'Appointments', CalendarCheck), I('student-search', 'Student Search', ScanSearch), I('profile', 'My Profile', User)] }],
  })[role])
