import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Seeded random - same as mockData.ts
let seed = 42;
function seededRand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
function rand(min: number, max: number) { return Math.floor(seededRand() * (max - min + 1)) + min; }
function pick<T>(arr: T[]): T { return arr[Math.floor(seededRand() * arr.length)]; }

const blockList = ['Ooty', 'Coonoor', 'Gudalur', 'Pandalur', 'Kotagiri', 'Kundah'];

const schoolsByTaluk: Record<string, { name: string; type: string }[]> = {
  Ooty: [
    { name: 'Govt. Model HSS, Thoraihatty', type: 'GHSS' },
    { name: 'Govt. HSS, Ooty', type: 'GHSS' },
    { name: 'Govt. Girls HSS, Ooty', type: 'GHSS' },
    { name: 'Govt. HSS, Lovedale', type: 'GHSS' },
    { name: 'Govt. HS, Ketti', type: 'GHS' },
    { name: 'Govt. HS, Fingerpost', type: 'GHS' },
    { name: 'Govt. Tribal RS, Sholur', type: 'Tribal' },
    { name: 'Govt. HS, Ebbanad', type: 'GHS' },
    { name: 'Govt. HS, Nanjanad', type: 'GHS' },
    { name: 'Panchayat Union MS, Muthorai Palada', type: 'Panchayat' },
  ],
  Coonoor: [
    { name: 'Arignar Anna GHSS, Coonoor', type: 'GHSS' },
    { name: 'Govt. HSS, Upper Coonoor', type: 'GHSS' },
    { name: 'Govt. Girls HSS, Coonoor', type: 'GHSS' },
    { name: 'Govt. HS, Wellington', type: 'GHS' },
    { name: 'Govt. HS, Burliar', type: 'GHS' },
    { name: 'Govt. HS, Bandishola', type: 'GHS' },
    { name: 'Govt. HS, Aravenu', type: 'GHS' },
    { name: 'Govt. Tribal RS, Hubbathalai', type: 'Tribal' },
    { name: 'Govt. HS, Yellanahalli', type: 'GHS' },
    { name: 'Panchayat Union MS, Pakkasuran', type: 'Panchayat' },
  ],
  Gudalur: [
    { name: 'Govt. HSS, Gudalur', type: 'GHSS' },
    { name: 'Govt. Girls HSS, Gudalur', type: 'GHSS' },
    { name: 'Govt. HS, Erumad', type: 'GHS' },
    { name: 'Govt. HS, Devala', type: 'GHS' },
    { name: 'Govt. Tribal RS, Cherambadi', type: 'Tribal' },
    { name: 'Govt. Tribal RS, Nelliyalam', type: 'Tribal' },
    { name: 'Govt. HS, Ayyankolli', type: 'GHS' },
    { name: 'Govt. HS, Masinagudi', type: 'GHS' },
    { name: 'Govt. HS, Devarshola', type: 'GHS' },
    { name: 'Panchayat Union MS, Vazhaithottam', type: 'Panchayat' },
  ],
  Pandalur: [
    { name: 'Govt. HSS, Pandalur', type: 'GHSS' },
    { name: 'Govt. Girls HSS, Pandalur', type: 'GHSS' },
    { name: 'Govt. HS, Mannathivayal', type: 'GHS' },
    { name: 'Govt. HS, Cherangode', type: 'GHS' },
    { name: 'Govt. Tribal RS, Padanthorai', type: 'Tribal' },
    { name: 'Govt. Tribal RS, Naickenmoola', type: 'Tribal' },
    { name: 'Govt. HS, Srimadurai', type: 'GHS' },
    { name: 'Govt. HS, Tholumadai', type: 'GHS' },
    { name: 'Govt. HS, Elada', type: 'GHS' },
    { name: 'Panchayat Union MS, Nedugula', type: 'Panchayat' },
  ],
  Kotagiri: [
    { name: 'Govt. HSS, Kotagiri', type: 'GHSS' },
    { name: 'Govt. Girls HSS, Kotagiri', type: 'GHSS' },
    { name: 'Govt. HS, Kil Kotagiri', type: 'GHS' },
    { name: 'Govt. HS, Kodanad', type: 'GHS' },
    { name: 'Govt. Tribal RS, Solur Kottai', type: 'Tribal' },
    { name: 'Govt. HS, Billimallai', type: 'GHS' },
    { name: 'Govt. HS, Ithalar', type: 'GHS' },
    { name: 'Govt. HS, Aravenu', type: 'GHS' },
    { name: 'Govt. Tribal RS, Kokkal', type: 'Tribal' },
    { name: 'Panchayat Union MS, Nelliyathur', type: 'Panchayat' },
  ],
  Kundah: [
    { name: 'Govt. HSS, Kundah', type: 'GHSS' },
    { name: 'Govt. Girls HSS, Kundah', type: 'GHSS' },
    { name: 'Govt. HS, Pykara', type: 'GHS' },
    { name: 'Govt. HS, Emerald', type: 'GHS' },
    { name: 'Govt. Tribal RS, Pillur', type: 'Tribal' },
    { name: 'Govt. Tribal RS, Kilkundah', type: 'Tribal' },
    { name: 'Govt. HS, Glenmorgan', type: 'GHS' },
    { name: 'Govt. HS, Bikkapathy', type: 'GHS' },
    { name: 'Govt. HS, Kinnakorai', type: 'GHS' },
    { name: 'Panchayat Union MS, Kundah Town', type: 'Panchayat' },
  ],
};

const firstNames = {
  Male: ['Arun','Bala','Dinesh','Gopal','Hari','Karthik','Manoj','Naveen','Prakash','Rajan','Senthil','Vijay','Suresh','Ganesh','Mohan','Kumar','Sathish','Velu','Mani','Ravi','Saravanan','Murugan','Dhanush','Praveen','Arjun','Sundar','Ramesh','Karthi','Surya','Vasanth'],
  Female: ['Anitha','Bharathi','Chitra','Deepa','Geetha','Indira','Kavitha','Lakshmi','Meena','Nirmala','Priya','Radha','Saroja','Uma','Vasanthi','Selvi','Mala','Devi','Ponni','Thangam','Sangeetha','Revathi','Kalpana','Suganya','Divya','Nandhini','Sathya','Janani','Keerthana','Abinaya'],
};
const lastNames = ['M','S','K','R','P','T','V','N','G','B','D','L','A','C','E','J','H','I'];
const parentOccupations = ['Tea Estate Worker','Daily Wage Labor','Farmer','Small Business','Government Employee','Auto Driver','Domestic Worker','Carpenter','Mason','Cook','Plantation Worker','Forest Guard','Coolie','NREGA Worker'];
const dropoutReasons = ['Early Marriage','Financial Hardship','Child Labor','Seasonal Migration','Transportation Issues','Family Pressure','Health Issues','Lack of Interest'];
const streetNames = ['Main Road','Colony Street','Hill View','Estate Road','Cross Street','Temple Street','Bazaar Road','Church Road','School Road','Bus Stand Road'];

const villagesByBlock: Record<string, string[]> = {
  Ooty: ['Thoraihatty','Ketti','Lovedale','Fingerpost','Sholur','Ebbanad','Nanjanad','Muthorai Palada','Fern Hill','Havelock'],
  Coonoor: ['Upper Coonoor','Wellington','Burliar','Bandishola','Aravenu','Hubbathalai','Yellanahalli','Pakkasuran','Sim Park','Tigers Hill'],
  Gudalur: ['Erumad','Devala','Cherambadi','Nelliyalam','Ayyankolli','Masinagudi','Devarshola','Vazhaithottam','Pazhoor','Karumbalakotta'],
  Pandalur: ['Mannathivayal','Cherangode','Padanthorai','Naickenmoola','Srimadurai','Tholumadai','Elada','Nedugula','Bitherkad','Theppakadu'],
  Kotagiri: ['Kil Kotagiri','Kodanad','Solur Kottai','Billimallai','Ithalar','Aravenu','Kokkal','Nelliyathur','Rangaswamy Peak','Thengumarahada'],
  Kundah: ['Pykara','Emerald','Pillur','Kilkundah','Glenmorgan','Bikkapathy','Kinnakorai','Kundah Town','Avalanche','Upper Bhavani'],
};

const mockUsersList = [
  { id: '1', name: 'Dr. K. Ramesh', role: 'deo', email: 'deo.nilgiris@tn.gov.in', block: null, school: null },
  { id: '2', name: 'S. Lakshmi', role: 'beo', email: 'beo.ooty@tn.gov.in', block: 'Ooty', school: null },
  { id: '3', name: 'M. Selvakumar', role: 'headmaster', email: 'hm.thoraihatty@tn.gov.in', block: null, school: 'SCH001' },
  { id: '4', name: 'R. Priya', role: 'teacher', email: 'priya.teacher@tn.gov.in', block: null, school: 'SCH002' },
  { id: '5', name: 'K. Murugan', role: 'data_entry', email: 'data.nilgiris@tn.gov.in', block: null, school: null },
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Reset seed
    seed = 42;

    // 1. Insert users
    const { error: usersErr } = await supabase.from('users').upsert(mockUsersList);
    if (usersErr) throw new Error(`Users: ${usersErr.message}`);

    // 2. Generate and insert schools
    let schoolCounter = 0;
    const schools: any[] = [];
    for (const block of blockList) {
      for (const s of schoolsByTaluk[block]) {
        schoolCounter++;
        const id = `SCH${String(schoolCounter).padStart(3, '0')}`;
        const isTribal = s.type === 'Tribal';
        const isUrban = ['Ooty', 'Coonoor', 'Kotagiri'].includes(block);
        schools.push({
          id,
          name: s.name,
          block,
          type: s.type,
          total_students: rand(160, 240),
          total_teachers: rand(10, 35),
          transport_availability: isUrban ? seededRand() > 0.3 : seededRand() > 0.6,
          infrastructure_score: isTribal ? rand(35, 60) : isUrban ? rand(65, 92) : rand(45, 75),
        });
      }
    }

    const { error: schoolsErr } = await supabase.from('schools').upsert(schools);
    if (schoolsErr) throw new Error(`Schools: ${schoolsErr.message}`);

    // 3. Generate and insert students in batches
    let studentCounter = 0;
    const allInterventions: any[] = [];
    
    for (const school of schools) {
      const batch: any[] = [];
      for (let j = 0; j < 150; j++) {
        studentCounter++;
        const gender = seededRand() > 0.48 ? 'Female' : 'Male';
        const tribalStatus = school.type === 'Tribal' ? seededRand() > 0.2 : seededRand() > 0.7;
        const community = tribalStatus ? 'ST' : pick(['SC', 'BC', 'MBC', 'OC'] as const);
        const age = rand(14, 19);
        const cls = age <= 15 ? 10 : age <= 17 ? 11 : 12;
        const income = tribalStatus ? pick(['BPL', 'BPL', 'LIG'] as const) : pick(['BPL', 'LIG', 'MIG', 'HIG'] as const);
        const isRemote = ['Gudalur', 'Pandalur', 'Kundah'].includes(school.block);
        const distance = isRemote ? rand(3, 25) : rand(1, 15);
        const transport = school.transport_availability && seededRand() > 0.4;
        const attendance = rand(35, 98);
        const marks = rand(20, 95);
        const failedSubjects = marks < 40 ? rand(1, 5) : marks < 55 ? rand(0, 2) : 0;
        const singleParent = seededRand() > 0.82;

        let riskScore = 0;
        if (attendance < 60) riskScore += 25; else if (attendance < 75) riskScore += 15;
        if (marks < 40) riskScore += 20; else if (marks < 55) riskScore += 10;
        if (income === 'BPL') riskScore += 15; else if (income === 'LIG') riskScore += 8;
        if (tribalStatus) riskScore += 10;
        if (distance > 10) riskScore += 10;
        if (!transport && distance > 5) riskScore += 8;
        if (singleParent) riskScore += 5;
        if (gender === 'Female' && age >= 15 && age <= 17 && income === 'BPL') riskScore += 12;
        if (['Gudalur', 'Pandalur'].includes(school.block)) riskScore += 5;
        riskScore = Math.min(100, riskScore + rand(-5, 10));
        riskScore = Math.max(0, riskScore);

        const riskCategory = riskScore >= 65 ? 'High' : riskScore >= 35 ? 'Medium' : 'Low';
        const dropoutFlag = riskScore >= 70 && seededRand() > 0.5;

        const riskFactors: string[] = [];
        if (attendance < 65) riskFactors.push('Low Attendance');
        if (marks < 45) riskFactors.push('Poor Academic Performance');
        if (income === 'BPL') riskFactors.push('Below Poverty Line');
        if (tribalStatus) riskFactors.push('Tribal Community');
        if (distance > 10) riskFactors.push('Remote Location');
        if (!transport && distance > 5) riskFactors.push('No Transport');
        if (gender === 'Female' && age >= 15 && age <= 17 && income === 'BPL') riskFactors.push('Early Marriage Risk');
        if (['Gudalur', 'Pandalur'].includes(school.block)) riskFactors.push('Migration Prone Area');

        const firstName = pick(firstNames[gender as 'Male' | 'Female']);
        const lastName = pick(lastNames);
        const villages = villagesByBlock[school.block] || ['Village'];
        const presentDays = Math.round(220 * attendance / 100);

        batch.push({
          id: `STU${String(studentCounter).padStart(5, '0')}`,
          emis_id: `TN31${String(rand(100000, 999999))}`,
          name: `${firstName} ${lastName}`,
          gender,
          dob: `${2008 + (18 - age)}-${String(rand(1, 12)).padStart(2, '0')}-${String(rand(1, 28)).padStart(2, '0')}`,
          age,
          community,
          tribal_status: tribalStatus,
          address: `${rand(1, 200)}, ${pick(streetNames)}, ${pick(villages)}, ${school.block}, Nilgiris - 643 ${rand(100, 299)}`,
          parent_name: `${pick(firstNames.Male)} ${lastName}`,
          mobile: `9${rand(100000000, 999999999)}`,
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${rand(1, 99)}@email.com`,
          class: cls,
          section: pick(['A', 'B', 'C']),
          previous_year_result: marks > 35 ? 'Pass' : 'Fail',
          current_marks_percentage: marks,
          failed_subjects_count: failedSubjects,
          school_id: school.id,
          school_name: school.name,
          block: school.block,
          total_working_days: 220,
          present_days: presentDays,
          attendance_percentage: attendance,
          parent_occupation: pick(parentOccupations),
          parent_income_category: income,
          single_parent: singleParent,
          siblings: rand(0, 5),
          distance_from_school: distance,
          transport_facility: transport,
          dropout_flag: dropoutFlag,
          dropout_reason: dropoutFlag ? pick(dropoutReasons) : null,
          continuation_status: dropoutFlag ? 'Discontinued' : seededRand() > 0.9 ? 'Unknown' : 'Continuing',
          continuation_probability: Math.max(0, Math.min(100, 100 - riskScore + rand(-5, 5))),
          risk_score: riskScore,
          risk_category: riskCategory,
          risk_factors: riskFactors,
        });
      }

      // Insert students in batches of 150 (per school)
      const { error: studErr } = await supabase.from('students').upsert(batch);
      if (studErr) throw new Error(`Students batch ${school.id}: ${studErr.message}`);
    }

    // 4. Generate interventions from high-risk students
    const { data: highRiskStudents } = await supabase
      .from('students')
      .select('id, name, emis_id, school_name, block, risk_score')
      .eq('risk_category', 'High')
      .limit(30);

    if (highRiskStudents) {
      const interventionTypes = ['Counseling', 'Home Visit', 'Scheme Enrollment', 'Transport Assistance', 'Alert'];
      const interventionNotes = [
        'Student counseled about importance of education.',
        'Home visit conducted. Parents informed about government schemes.',
        'Enrolled in free transport scheme.',
        'Alert sent to BEO regarding attendance decline.',
        'Financial aid application submitted.',
        'Referred to child welfare committee.',
        'Scholarship application processed.',
      ];
      const interventionStatuses = ['Pending', 'In Progress', 'Completed'];
      const userNames = mockUsersList.map(u => u.name);

      const interventions = highRiskStudents.map((s, i) => ({
        id: `INT${String(i + 1).padStart(3, '0')}`,
        student_id: s.id,
        date: `2026-0${rand(1, 3)}-${String(rand(1, 28)).padStart(2, '0')}`,
        type: pick(interventionTypes),
        notes: pick(interventionNotes),
        officer: pick(userNames),
        status: pick(interventionStatuses),
      }));

      const { error: intErr } = await supabase.from('interventions').upsert(interventions);
      if (intErr) throw new Error(`Interventions: ${intErr.message}`);
    }

    // 5. Generate notifications for high-risk students
    if (highRiskStudents && highRiskStudents.length > 0) {
      const notifications: any[] = [];
      for (const s of highRiskStudents) {
        // DEO notification (all taluks)
        notifications.push({
          type: 'high_risk',
          title: 'High Risk Student Detected',
          message: `${s.name} (EMIS: ${s.emis_id}) from ${s.school_name}, ${s.block} has been identified as HIGH RISK with a prediction score of ${s.risk_score}%.`,
          student_id: s.id,
          student_name: s.name,
          emis_id: s.emis_id,
          school_name: s.school_name,
          taluk: s.block,
          risk_level: 'HIGH RISK',
          risk_score: s.risk_score,
          target_role: 'deo',
          target_taluk: null,
          is_read: false,
          link_url: `/students/${s.id}`,
        });
        // BEO notification (taluk-specific)
        notifications.push({
          type: 'high_risk',
          title: 'High Risk Student Detected',
          message: `${s.name} (EMIS: ${s.emis_id}) from ${s.school_name} has been identified as HIGH RISK with a prediction score of ${s.risk_score}%.`,
          student_id: s.id,
          student_name: s.name,
          emis_id: s.emis_id,
          school_name: s.school_name,
          taluk: s.block,
          risk_level: 'HIGH RISK',
          risk_score: s.risk_score,
          target_role: 'beo',
          target_taluk: s.block,
          is_read: false,
          link_url: `/students/${s.id}`,
        });
      }
      // Insert in chunks
      for (let i = 0; i < notifications.length; i += 50) {
        const chunk = notifications.slice(i, i + 50);
        const { error: notifErr } = await supabase.from('notifications').insert(chunk);
        if (notifErr) throw new Error(`Notifications: ${notifErr.message}`);
      }
    }

    // 6. Insert risk prediction model stats
    const { error: predErr } = await supabase.from('risk_predictions').upsert({
      id: '00000000-0000-0000-0000-000000000001',
      student_id: null,
      dropout_probability: 0,
      risk_category: 'Low',
      risk_explanation: '',
      feature_importance: [
        { feature: 'Attendance %', importance: 0.28 },
        { feature: 'Academic Score', importance: 0.22 },
        { feature: 'Parent Income', importance: 0.16 },
        { feature: 'Distance to School', importance: 0.12 },
        { feature: 'Tribal Status', importance: 0.08 },
        { feature: 'Gender', importance: 0.06 },
        { feature: 'Migration Zone', importance: 0.05 },
        { feature: 'Single Parent', importance: 0.03 },
      ],
      model_accuracy: 87.3,
      precision_val: 84.1,
      recall: 89.6,
    });
    if (predErr) throw new Error(`Predictions: ${predErr.message}`);

    return new Response(JSON.stringify({ 
      success: true, 
      message: `Seeded: 5 users, ${schools.length} schools, ${studentCounter} students, ${highRiskStudents?.length || 0} interventions, 1 prediction model` 
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), { 
      status: 500, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    });
  }
});
