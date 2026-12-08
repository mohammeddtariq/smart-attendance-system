const MINUTE = 60_000
const HOUR = 60 * MINUTE

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function randomCode() {
  let out = ''
  for (let i = 0; i < 6; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  }
  return out
}

export function createSeed() {
  const now = Date.now()

  const users = [
    {
      id: 'usr_lec_1',
      name: 'Dr. Nadine Kamel',
      email: 'lecturer@ecu.edu.eg',
      password: 'lecturer2026',
      role: 'lecturer',
      department: 'Computer Science',
    },
    {
      id: 'usr_std_1',
      name: 'Mohammed Tariq',
      email: 'mohammed.tariq@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200244',
    },
    {
      id: 'usr_std_2',
      name: 'Mazen Abdallah',
      email: 'mazen.abdallah@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200149',
    },
    {
      id: 'usr_std_3',
      name: 'Adham Sameh',
      email: 'adham.sameh@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200161',
    },
    {
      id: 'usr_std_4',
      name: 'Karim Nour',
      email: 'karim.nour@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200307',
    },
    {
      id: 'usr_std_5',
      name: 'Sara El-Hady',
      email: 'sara.elhady@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200318',
    },
    {
      id: 'usr_std_6',
      name: 'Omar Zaki',
      email: 'omar.zaki@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200326',
    },
    {
      id: 'usr_std_7',
      name: 'Habiba Amin',
      email: 'habiba.amin@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200335',
    },
    {
      id: 'usr_std_8',
      name: 'Yousef Rami',
      email: 'yousef.rami@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200352',
    },
    {
      id: 'usr_std_9',
      name: 'Nada Sherif',
      email: 'nada.sherif@student.ecu.edu.eg',
      password: 'student2026',
      role: 'student',
      universityId: '192200368',
    },
  ]

  const startedAt = now - 2 * 24 * HOUR - 3 * HOUR

  const sessions = [
    {
      id: 'ses_cloud_07',
      lecturerId: 'usr_lec_1',
      lecturerName: 'Dr. Nadine Kamel',
      courseCode: 'SET 472',
      courseTitle: 'Cloud Computing',
      room: 'A Building · Room 204',
      latitude: 30.0289,
      longitude: 31.4937,
      radiusMeters: 150,
      code: 'K7M4QP',
      startedAt: new Date(startedAt).toISOString(),
      endsAt: new Date(startedAt + 50 * MINUTE).toISOString(),
      status: 'closed',
    },
  ]

  const attendance = [
    {
      id: 'att_1',
      sessionId: 'ses_cloud_07',
      studentId: 'usr_std_1',
      studentName: 'Mohammed Tariq',
      universityId: '192200244',
      checkedInAt: new Date(startedAt + 4 * MINUTE).toISOString(),
      distanceMeters: 18,
      accuracyMeters: 9,
      status: 'present',
    },
    {
      id: 'att_2',
      sessionId: 'ses_cloud_07',
      studentId: 'usr_std_3',
      studentName: 'Adham Sameh',
      universityId: '192200161',
      checkedInAt: new Date(startedAt + 6 * MINUTE).toISOString(),
      distanceMeters: 41,
      accuracyMeters: 14,
      status: 'present',
    },
    {
      id: 'att_3',
      sessionId: 'ses_cloud_07',
      studentId: 'usr_std_4',
      studentName: 'Karim Nour',
      universityId: '192200307',
      checkedInAt: new Date(startedAt + 8 * MINUTE).toISOString(),
      distanceMeters: 63,
      accuracyMeters: 17,
      status: 'present',
    },
    {
      id: 'att_4',
      sessionId: 'ses_cloud_07',
      studentId: 'usr_std_2',
      studentName: 'Mazen Abdallah',
      universityId: '192200149',
      checkedInAt: new Date(startedAt + 11 * MINUTE).toISOString(),
      distanceMeters: 96,
      accuracyMeters: 22,
      status: 'present',
    },
    {
      id: 'att_5',
      sessionId: 'ses_cloud_07',
      studentId: 'usr_std_5',
      studentName: 'Sara El-Hady',
      universityId: '192200318',
      checkedInAt: new Date(startedAt + 15 * MINUTE).toISOString(),
      distanceMeters: 128,
      accuracyMeters: 26,
      status: 'present',
    },
  ]

  return { users, sessions, attendance, tokens: {} }
}
